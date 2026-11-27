import { getServerConfig, verifyHmacState } from './_lib/config.js';
import { verifyRepoWriteAccess } from './_lib/github.js';
import {
  OAUTH_PKCE_COOKIE,
  OAUTH_STATE_COOKIE,
  buildHostSessionCookie,
  clearOAuthTempCookie,
  encryptSessionPayload,
  jsonResponse,
  parseCookies,
  verifyOrigin,
} from './_lib/session.js';

export async function handler(event, context, { fetchImpl = fetch, env = process.env } = {}) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  try {
    const config = getServerConfig(env);
    if (!config.clientId || !config.clientSecret || !config.callbackUrl) {
      return jsonResponse(500, { error: 'GitHub App credentials are not configured.' });
    }

    if (!verifyOrigin(event.headers || {}, config.allowedOrigin)) {
      return jsonResponse(403, { error: 'Origin verification failed.' });
    }

    const body = JSON.parse(event.body || '{}');
    const { code, state } = body;
    if (!code || !state) {
      return jsonResponse(400, { error: 'Missing authorization code or state.' });
    }

    const cookies = parseCookies(event.headers?.cookie || event.headers?.Cookie || '');
    const signedStateCookie = cookies[OAUTH_STATE_COOKIE];
    const codeVerifier = cookies[OAUTH_PKCE_COOKIE];

    if (!verifyHmacState(config.sessionKey, signedStateCookie, state)) {
      return jsonResponse(403, { error: 'OAuth state verification failed.' });
    }

    if (!codeVerifier) {
      return jsonResponse(403, { error: 'Missing PKCE code verifier.' });
    }

    const tokenResponse = await fetchImpl('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        code_verifier: codeVerifier,
        redirect_uri: config.callbackUrl,
      }).toString(),
    });

    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.access_token) {
      return jsonResponse(401, {
        error: tokenData.error_description || 'Failed to exchange authorization code.',
      });
    }

    const accessToken = tokenData.access_token;
    const expiresIn = Number(tokenData.expires_in) > 0 ? Number(tokenData.expires_in) : 28800;

    // Verify authenticated GitHub account
    const userRes = await fetchImpl('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'JEEVAN-Creator-Link-Hub',
      },
    });
    const userData = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !userData.login) {
      return jsonResponse(401, { error: 'Unable to verify authenticated GitHub user.' });
    }

    if (userData.login !== config.allowedLogin) {
      return jsonResponse(403, { error: 'Unauthorized GitHub account.' });
    }

    // Verify target repository access and push permission
    const repoCheck = await verifyRepoWriteAccess(
      accessToken,
      config.repoOwner,
      config.repoName,
      fetchImpl
    );
    if (!repoCheck.ok) {
      return jsonResponse(repoCheck.status || 403, { error: repoCheck.error });
    }

    const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
    const encryptedSession = encryptSessionPayload(config.sessionKey, {
      token: accessToken,
      login: userData.login,
      exp: expiresAt,
    });

    return jsonResponse(
      200,
      {
        success: true,
        login: userData.login,
        expiresAt,
      },
      {
        'Set-Cookie': [
          buildHostSessionCookie(encryptedSession, expiresIn),
          clearOAuthTempCookie(OAUTH_STATE_COOKIE),
          clearOAuthTempCookie(OAUTH_PKCE_COOKIE),
        ],
      }
    );
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Authentication callback failed.' });
  }
}

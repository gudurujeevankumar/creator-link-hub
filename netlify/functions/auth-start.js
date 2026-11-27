import crypto from 'node:crypto';
import { getServerConfig, signHmacState } from './_lib/config.js';
import {
  OAUTH_PKCE_COOKIE,
  OAUTH_STATE_COOKIE,
  buildOAuthTempCookie,
  jsonResponse,
} from './_lib/session.js';

export async function handler() {
  try {
    const config = getServerConfig();
    if (!config.clientId || !config.callbackUrl) {
      return jsonResponse(500, { error: 'GitHub App OAuth is not configured on the server.' });
    }

    const rawState = crypto.randomBytes(32).toString('hex');
    const signedState = signHmacState(config.sessionKey, rawState);
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
    authorizeUrl.searchParams.set('client_id', config.clientId);
    authorizeUrl.searchParams.set('redirect_uri', config.callbackUrl);
    authorizeUrl.searchParams.set('state', rawState);
    authorizeUrl.searchParams.set('code_challenge', codeChallenge);
    authorizeUrl.searchParams.set('code_challenge_method', 'S256');

    return {
      statusCode: 302,
      headers: {
        Location: authorizeUrl.toString(),
        'Cache-Control': 'no-store',
      },
      multiValueHeaders: {
        'Set-Cookie': [
          buildOAuthTempCookie(OAUTH_STATE_COOKIE, signedState, 300),
          buildOAuthTempCookie(OAUTH_PKCE_COOKIE, codeVerifier, 300),
        ],
      },
      body: '',
    };
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Unable to start GitHub authorization.' });
  }
}

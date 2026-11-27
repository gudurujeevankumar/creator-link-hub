import { getServerConfig } from './_lib/config.js';
import {
  publishAtomicBatch,
  readCommittedRepoContent,
  verifyRepoWriteAccess,
} from './_lib/github.js';
import {
  SESSION_COOKIE_NAME,
  decryptSessionPayload,
  jsonResponse,
  parseCookies,
  verifyOrigin,
} from './_lib/session.js';
import {
  validateAndBuildImageAsset,
  validateSectionDataset,
  validateSettingsDataset,
} from './_lib/validation.js';

export async function handler(event, context, { fetchImpl = fetch, env = process.env } = {}) {
  try {
    const config = getServerConfig(env);
    const headers = event.headers || {};

    if (!verifyOrigin(headers, config.allowedOrigin, event.httpMethod)) {
      return jsonResponse(403, { error: 'Origin verification failed.' });
    }

    const cookies = parseCookies(headers.cookie || headers.Cookie || '');
    const sessionCookie = cookies[SESSION_COOKIE_NAME];

    let session;
    try {
      session = decryptSessionPayload(config.sessionKey, sessionCookie);
    } catch (err) {
      return jsonResponse(401, { error: err.message || 'Unauthorized session.' });
    }

    if (session.login !== config.allowedLogin) {
      return jsonResponse(403, { error: 'Unauthorized GitHub account.' });
    }

    const repoConfig = {
      owner: config.repoOwner,
      repo: config.repoName,
      branch: config.branch,
    };

    if (event.httpMethod === 'GET') {
      const action = event.queryStringParameters?.action;

      if (action === 'session') {
        return jsonResponse(200, {
          authenticated: true,
          login: session.login,
          expiresAt: session.exp,
        });
      }

      if (action === 'read-all') {
        const repoCheck = await verifyRepoWriteAccess(
          session.token,
          repoConfig.owner,
          repoConfig.repo,
          fetchImpl
        );
        if (!repoCheck.ok) {
          return jsonResponse(repoCheck.status || 403, { error: repoCheck.error });
        }

        const committed = await readCommittedRepoContent(session.token, repoConfig, fetchImpl);
        return jsonResponse(200, committed);
      }

      return jsonResponse(400, { error: 'Unsupported GET action.' });
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      if (body.action !== 'publish-batch') {
        return jsonResponse(400, { error: 'Unsupported POST action.' });
      }

      // 1. Server-side validation of all datasets and images BEFORE any GitHub write
      let validatedImages = [];
      try {
        if (body.education !== undefined) {
          validateSectionDataset(body.education, 'education');
        }
        if (body.shopping !== undefined) {
          validateSectionDataset(body.shopping, 'shopping');
        }
        if (body.settings !== undefined) {
          validateSettingsDataset(body.settings);
        }
        if (Array.isArray(body.images)) {
          validatedImages = body.images.map((img) => validateAndBuildImageAsset(img));
        }
      } catch (validationErr) {
        return jsonResponse(400, { error: validationErr.message });
      }

      // 2. Verify repo access
      const repoCheck = await verifyRepoWriteAccess(
        session.token,
        repoConfig.owner,
        repoConfig.repo,
        fetchImpl
      );
      if (!repoCheck.ok) {
        return jsonResponse(repoCheck.status || 403, { error: repoCheck.error });
      }

      // 3. Atomic publish via Git Trees API
      const result = await publishAtomicBatch(
        session.token,
        repoConfig,
        {
          education: body.education,
          shopping: body.shopping,
          settings: body.settings,
          validatedImages,
        },
        fetchImpl
      );

      return jsonResponse(200, result);
    }

    return jsonResponse(405, { error: 'Method not allowed.' });
  } catch (err) {
    const status = err.status || 500;
    return jsonResponse(status, { error: err.message || 'Server error.' });
  }
}

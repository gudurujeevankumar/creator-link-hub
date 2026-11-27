import { getServerConfig } from './_lib/config.js';
import {
  clearHostSessionCookie,
  jsonResponse,
  verifyOrigin,
} from './_lib/session.js';

export async function handler(event, context, { env = process.env } = {}) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  try {
    const config = getServerConfig(env);
    if (!verifyOrigin(event.headers || {}, config.allowedOrigin)) {
      return jsonResponse(403, { error: 'Origin verification failed.' });
    }

    return jsonResponse(
      200,
      { success: true },
      { 'Set-Cookie': [clearHostSessionCookie()] }
    );
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Logout failed.' });
  }
}

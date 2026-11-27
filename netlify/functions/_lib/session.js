import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = '__Host-session';
export const OAUTH_STATE_COOKIE = 'oauth_state';
export const OAUTH_PKCE_COOKIE = 'oauth_pkce';
export const SESSION_FORMAT_VERSION = 1;

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

export function encryptSessionPayload(sessionKey, payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', sessionKey, iv);
  const plaintext = JSON.stringify({
    v: SESSION_FORMAT_VERSION,
    ...payload,
  });
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${authTag.toString('hex')}.${encrypted.toString('hex')}`;
}

export function decryptSessionPayload(sessionKey, cookieValue) {
  if (!cookieValue || typeof cookieValue !== 'string') {
    throw new Error('Missing session cookie');
  }
  const parts = cookieValue.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed session cookie');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(dataHex, 'hex');

  if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) {
    throw new Error('Invalid session cipher parameters');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', sessionKey, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const payload = JSON.parse(decrypted);

  if (payload.v !== SESSION_FORMAT_VERSION) {
    throw new Error('Unsupported session format version');
  }
  const now = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= now) {
    throw new Error('Session expired');
  }
  if (!payload.token || !payload.login) {
    throw new Error('Incomplete session payload');
  }
  return payload;
}

export function buildHostSessionCookie(encryptedValue, maxAgeSeconds) {
  const safeMaxAge = Math.max(0, Math.floor(Number(maxAgeSeconds) || 0));
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(encryptedValue)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${safeMaxAge}`;
}

export function clearHostSessionCookie() {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export function buildOAuthTempCookie(name, value, maxAgeSeconds = 300) {
  return `${name}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

export function clearOAuthTempCookie(name) {
  return `${name}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function verifyOrigin(headers, allowedOrigin, method = 'POST') {
  if (!allowedOrigin) return false;
  let expectedOrigin;
  try {
    expectedOrigin = new URL(allowedOrigin).origin;
  } catch {
    return false;
  }

  const origin = headers.origin || headers.Origin;
  if (origin) {
    try {
      return new URL(origin).origin === expectedOrigin;
    } catch {
      return false;
    }
  }

  // Browsers omit Origin on same-origin GET requests; allow only if Referer or Sec-Fetch-Site confirms same-origin
  if (String(method).toUpperCase() === 'GET') {
    const referer = headers.referer || headers.Referer;
    if (referer) {
      try {
        return new URL(referer).origin === expectedOrigin;
      } catch {
        return false;
      }
    }
    const fetchSite = headers['sec-fetch-site'] || headers['Sec-Fetch-Site'];
    return fetchSite === 'same-origin';
  }

  return false;
}

export function jsonResponse(statusCode, body, multiValueHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    ...(Object.keys(multiValueHeaders).length > 0 ? { multiValueHeaders } : {}),
    body: JSON.stringify(body),
  };
}

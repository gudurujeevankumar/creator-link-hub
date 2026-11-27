import crypto from 'node:crypto';

export function getServerConfig(env = process.env) {
  const clientId = env.GITHUB_APP_CLIENT_ID;
  const clientSecret = env.GITHUB_APP_CLIENT_SECRET;
  const sessionSecretHex = env.SESSION_SECRET;
  const callbackUrl = env.GITHUB_CALLBACK_URL;
  const allowedOrigin = env.ALLOWED_ORIGIN;
  const repoOwner = env.GITHUB_REPO_OWNER || 'gudurujeevankumar';
  const repoName = env.GITHUB_REPO_NAME || 'creator-link-hub';
  const branch = env.GITHUB_BRANCH || 'main';
  const allowedLogin = env.ALLOWED_GITHUB_LOGIN || 'gudurujeevankumar';

  if (!sessionSecretHex || !/^[0-9a-fA-F]{64}$/.test(sessionSecretHex)) {
    throw new Error('SESSION_SECRET must be a 64-character hex string (32 bytes).');
  }

  const sessionKey = Buffer.from(sessionSecretHex, 'hex');
  if (sessionKey.length !== 32) {
    throw new Error('Decoded SESSION_SECRET must be exactly 32 bytes.');
  }

  return {
    clientId,
    clientSecret,
    sessionKey,
    callbackUrl,
    allowedOrigin,
    repoOwner,
    repoName,
    branch,
    allowedLogin,
  };
}

export function signHmacState(sessionKey, rawState) {
  const mac = crypto.createHmac('sha256', sessionKey).update(rawState).digest('hex');
  return `${rawState}.${mac}`;
}

export function verifyHmacState(sessionKey, signedCookie, rawState) {
  if (!signedCookie || !rawState) return false;
  const dotIdx = signedCookie.indexOf('.');
  if (dotIdx <= 0) return false;
  const cookieState = signedCookie.slice(0, dotIdx);
  const cookieMac = signedCookie.slice(dotIdx + 1);
  if (cookieState !== rawState) return false;

  const expectedMac = crypto.createHmac('sha256', sessionKey).update(rawState).digest('hex');
  const bufA = Buffer.from(cookieMac, 'hex');
  const bufB = Buffer.from(expectedMac, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

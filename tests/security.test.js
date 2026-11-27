import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  getServerConfig,
  signHmacState,
  verifyHmacState,
} from '../netlify/functions/_lib/config.js';
import {
  buildHostSessionCookie,
  decryptSessionPayload,
  encryptSessionPayload,
} from '../netlify/functions/_lib/session.js';
import {
  validateAndBuildImageAsset,
  validateResourceRecord,
} from '../netlify/functions/_lib/validation.js';

const TEST_SECRET_HEX = crypto.randomBytes(32).toString('hex');
const TEST_KEY = Buffer.from(TEST_SECRET_HEX, 'hex');

// Minimal valid 1x1 PNG bytes
const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Security, session encryption, and server-side validation', () => {
  it('enforces exact 32-byte SESSION_SECRET', () => {
    assert.throws(() => getServerConfig({ SESSION_SECRET: 'too-short' }));
    const cfg = getServerConfig({ SESSION_SECRET: TEST_SECRET_HEX });
    assert.equal(cfg.sessionKey.length, 32);
  });

  it('encrypts, decrypts, and rejects expired or tampered session cookies', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const encrypted = encryptSessionPayload(TEST_KEY, {
      token: 'ghu_secret_token',
      login: 'gudurujeevankumar',
      exp: futureExp,
    });
    const decrypted = decryptSessionPayload(TEST_KEY, encrypted);
    assert.equal(decrypted.token, 'ghu_secret_token');
    assert.equal(decrypted.v, 1);

    const expired = encryptSessionPayload(TEST_KEY, {
      token: 'ghu_secret_token',
      login: 'gudurujeevankumar',
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    assert.throws(() => decryptSessionPayload(TEST_KEY, expired), /expired/i);

    assert.throws(() => decryptSessionPayload(TEST_KEY, `${encrypted}ff`));
  });

  it('builds __Host-session cookie with required security attributes and no Domain', () => {
    const cookie = buildHostSessionCookie('abc', 3600);
    assert.ok(cookie.startsWith('__Host-session='));
    assert.ok(cookie.includes('HttpOnly'));
    assert.ok(cookie.includes('Secure'));
    assert.ok(cookie.includes('SameSite=Strict'));
    assert.ok(cookie.includes('Path=/'));
    assert.equal(cookie.toLowerCase().includes('domain='), false);
  });

  it('verifies HMAC OAuth state', () => {
    const raw = 'state123';
    const signed = signHmacState(TEST_KEY, raw);
    assert.equal(verifyHmacState(TEST_KEY, signed, raw), true);
    assert.equal(verifyHmacState(TEST_KEY, signed, 'wrong'), false);
  });

  it('accepts valid PNG and rejects spoofed MIME, oversized images, and path traversal', () => {
    const valid = validateAndBuildImageAsset({
      targetPath: '/images/education/edu-001-test.png',
      filename: 'edu-001-test.png',
      mimeType: 'image/png',
      base64: VALID_PNG_BYTES.toString('base64'),
    });
    assert.equal(valid.repoPath, 'public/images/education/edu-001-test.png');

    // Spoofed MIME (JPEG header claimed as PNG)
    const spoofed = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.throws(
      () =>
        validateAndBuildImageAsset({
          targetPath: '/images/education/edu-001-test.png',
          filename: 'edu-001-test.png',
          mimeType: 'image/png',
          base64: spoofed.toString('base64'),
        }),
      /signature/i
    );

    // Path traversal
    assert.throws(() =>
      validateAndBuildImageAsset({
        targetPath: '/images/education/../../etc/passwd',
        filename: 'edu-001-test.png',
        mimeType: 'image/png',
        base64: VALID_PNG_BYTES.toString('base64'),
      })
    );

    // Oversized (> 2 MB)
    const big = Buffer.alloc(2 * 1024 * 1024 + 10);
    VALID_PNG_BYTES.copy(big);
    assert.throws(
      () =>
        validateAndBuildImageAsset({
          targetPath: '/images/education/edu-001-big.png',
          filename: 'edu-001-big.png',
          mimeType: 'image/png',
          base64: big.toString('base64'),
        }),
      /2 MB/i
    );
  });

  it('rejects unknown fields in resource JSON schema', () => {
    assert.throws(
      () =>
        validateResourceRecord(
          {
            id: 'edu-001',
            title: 'Test',
            description: 'Desc',
            category: 'DSA',
            image: '/images/placeholder.svg',
            url: 'https://example.com',
            publishedAt: '2026-11-27',
            featured: false,
            active: true,
            order: 1,
            extraMaliciousField: 'hack',
          },
          'education'
        ),
      /Unknown field/i
    );
  });
});

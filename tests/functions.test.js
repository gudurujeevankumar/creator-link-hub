import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { handler as authCallbackHandler } from '../netlify/functions/auth-callback.js';
import { handler as githubApiHandler } from '../netlify/functions/github-api.js';
import { signHmacState } from '../netlify/functions/_lib/config.js';
import {
  SESSION_COOKIE_NAME,
  encryptSessionPayload,
} from '../netlify/functions/_lib/session.js';

const SECRET_HEX = crypto.randomBytes(32).toString('hex');
const KEY = Buffer.from(SECRET_HEX, 'hex');

const ENV = {
  GITHUB_APP_CLIENT_ID: 'iv1.test',
  GITHUB_APP_CLIENT_SECRET: 'secret_test',
  SESSION_SECRET: SECRET_HEX,
  GITHUB_CALLBACK_URL: 'https://jeevan.netlify.app/admin/callback',
  ALLOWED_ORIGIN: 'https://jeevan.netlify.app',
  GITHUB_REPO_OWNER: 'gudurujeevankumar',
  GITHUB_REPO_NAME: 'creator-link-hub',
  GITHUB_BRANCH: 'main',
  ALLOWED_GITHUB_LOGIN: 'gudurujeevankumar',
};

describe('Netlify Functions integration (mocked GitHub API)', () => {
  it('auth-callback rejects unauthorized GitHub login and sets __Host-session for owner', async () => {
    const rawState = 'abc123state';
    const signedState = signHmacState(KEY, rawState);
    const cookieHeader = `oauth_state=${encodeURIComponent(signedState)}; oauth_pkce=verifier123`;

    const mockFetchUnauthorized = async (url) => {
      if (url.includes('/login/oauth/access_token')) {
        return new Response(JSON.stringify({ access_token: 'ghu_test', expires_in: 28800 }), { status: 200 });
      }
      if (url.endsWith('/user')) {
        return new Response(JSON.stringify({ login: 'stranger' }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    };

    const badRes = await authCallbackHandler(
      {
        httpMethod: 'POST',
        headers: { origin: 'https://jeevan.netlify.app', cookie: cookieHeader },
        body: JSON.stringify({ code: 'code1', state: rawState }),
      },
      {},
      { fetchImpl: mockFetchUnauthorized, env: ENV }
    );
    assert.equal(badRes.statusCode, 403);

    const mockFetchOwner = async (url) => {
      if (url.includes('/login/oauth/access_token')) {
        return new Response(JSON.stringify({ access_token: 'ghu_owner_secret', expires_in: 28800 }), { status: 200 });
      }
      if (url.endsWith('/user')) {
        return new Response(JSON.stringify({ login: 'gudurujeevankumar' }), { status: 200 });
      }
      if (url.includes('/repos/gudurujeevankumar/creator-link-hub')) {
        return new Response(JSON.stringify({ permissions: { push: true } }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    };

    const okRes = await authCallbackHandler(
      {
        httpMethod: 'POST',
        headers: { origin: 'https://jeevan.netlify.app', cookie: cookieHeader },
        body: JSON.stringify({ code: 'code1', state: rawState }),
      },
      {},
      { fetchImpl: mockFetchOwner, env: ENV }
    );

    assert.equal(okRes.statusCode, 200);
    const parsedBody = JSON.parse(okRes.body);
    assert.equal(parsedBody.login, 'gudurujeevankumar');
    assert.equal(parsedBody.access_token, undefined);
    assert.ok(okRes.multiValueHeaders['Set-Cookie'][0].startsWith('__Host-session='));
  });

  it('github-api allows same-origin GET with Referer/Sec-Fetch-Site and blocks POST without Origin', async () => {
    const encrypted = encryptSessionPayload(KEY, {
      token: 'ghu_owner',
      login: 'gudurujeevankumar',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(encrypted)}`;

    const getRes = await githubApiHandler(
      {
        httpMethod: 'GET',
        headers: {
          referer: 'https://jeevan.netlify.app/admin/dashboard',
          cookie,
        },
        queryStringParameters: { action: 'session' },
      },
      {},
      { env: ENV }
    );
    assert.equal(getRes.statusCode, 200);
    assert.equal(JSON.parse(getRes.body).authenticated, true);

    const postNoOrigin = await githubApiHandler(
      {
        httpMethod: 'POST',
        headers: { cookie },
        body: JSON.stringify({ action: 'publish-batch' }),
      },
      {},
      { env: ENV }
    );
    assert.equal(postNoOrigin.statusCode, 403);
  });

  it('github-api blocks unauthenticated requests', async () => {
    const res = await githubApiHandler(
      {
        httpMethod: 'GET',
        headers: { origin: 'https://jeevan.netlify.app' },
        queryStringParameters: { action: 'session' },
      },
      {},
      { env: ENV }
    );
    assert.equal(res.statusCode, 401);
  });

  it('github-api retries 409 conflict and never retries 422 validation error', async () => {
    const encrypted = encryptSessionPayload(KEY, {
      token: 'ghu_owner',
      login: 'gudurujeevankumar',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(encrypted)}`;

    const payload = {
      action: 'publish-batch',
      education: {
        lastUpdated: '2026-11-27',
        categories: ['DSA'],
        resources: [
          {
            id: 'edu-001',
            title: 'DSA Guide',
            description: 'Guide',
            category: 'DSA',
            image: '/images/placeholder.svg',
            url: 'https://example.com',
            publishedAt: '2026-11-27',
            featured: true,
            active: true,
            order: 1,
          },
        ],
      },
    };

    let patchAttempts = 0;
    let sawPinnedRef = false;

    const mockConflictThenSuccess = async (url, opts) => {
      if (url.endsWith('/repos/gudurujeevankumar/creator-link-hub')) {
        return new Response(JSON.stringify({ permissions: { push: true } }), { status: 200 });
      }
      if (url.endsWith('/git/ref/heads/main') && (!opts?.method || opts.method === 'GET')) {
        return new Response(JSON.stringify({ object: { sha: 'head_sha_1' } }), { status: 200 });
      }
      if (url.includes('/git/commits/head_sha_1')) {
        return new Response(JSON.stringify({ tree: { sha: 'base_tree_1' } }), { status: 200 });
      }
      if (url.includes('/contents/public/data/education.json?ref=head_sha_1')) {
        sawPinnedRef = true;
        return new Response(JSON.stringify({ content: Buffer.from('{}').toString('base64') }), { status: 200 });
      }
      if (url.endsWith('/git/blobs')) {
        return new Response(JSON.stringify({ sha: 'blob_1' }), { status: 201 });
      }
      if (url.endsWith('/git/trees')) {
        return new Response(JSON.stringify({ sha: 'tree_2' }), { status: 201 });
      }
      if (url.endsWith('/git/commits') && opts?.method === 'POST') {
        const body = JSON.parse(opts.body);
        assert.equal(body.author, undefined);
        assert.equal(body.committer, undefined);
        return new Response(
          JSON.stringify({
            sha: 'new_commit_sha',
            html_url: 'https://github.com/gudurujeevankumar/creator-link-hub/commit/new_commit_sha',
            author: { name: 'Jeevan Kumar Guduru' },
            committer: { name: 'Jeevan Kumar Guduru' },
          }),
          { status: 201 }
        );
      }
      if (url.endsWith('/git/refs/heads/main') && opts?.method === 'PATCH') {
        patchAttempts += 1;
        const body = JSON.parse(opts.body);
        assert.equal(body.force, false);
        if (patchAttempts === 1) {
          return new Response(JSON.stringify({ message: 'Conflict' }), { status: 409 });
        }
        return new Response(JSON.stringify({ object: { sha: 'new_commit_sha' } }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    };

    const res = await githubApiHandler(
      {
        httpMethod: 'POST',
        headers: { origin: 'https://jeevan.netlify.app', cookie },
        body: JSON.stringify(payload),
      },
      {},
      { fetchImpl: mockConflictThenSuccess, env: ENV }
    );

    assert.equal(res.statusCode, 200);
    assert.equal(patchAttempts, 2);
    assert.equal(sawPinnedRef, true);
    const body = JSON.parse(res.body);
    assert.equal(body.commitSha, 'new_commit_sha');
    assert.equal(body.authorName, 'Jeevan Kumar Guduru');

    // Now test 422 (must NOT retry)
    let patch422Count = 0;
    const mock422 = async (url, opts) => {
      if (url.endsWith('/git/refs/heads/main') && opts?.method === 'PATCH') {
        patch422Count += 1;
        return new Response(JSON.stringify({ message: 'Reference update failed validation' }), { status: 422 });
      }
      return mockConflictThenSuccess(url, opts);
    };

    const res422 = await githubApiHandler(
      {
        httpMethod: 'POST',
        headers: { origin: 'https://jeevan.netlify.app', cookie },
        body: JSON.stringify(payload),
      },
      {},
      { fetchImpl: mock422, env: ENV }
    );
    assert.equal(res422.statusCode, 422);
    assert.equal(patch422Count, 1);
  });
});

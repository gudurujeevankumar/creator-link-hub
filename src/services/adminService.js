const API_BASE = '/.netlify/functions';

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(payload.error || `Request failed with HTTP ${response.status}`);
    err.status = response.status;
    err.details = payload.details || null;
    throw err;
  }

  return payload;
}

export async function checkSession() {
  return requestJson(`${API_BASE}/github-api?action=session`, {
    method: 'GET',
  });
}

export async function exchangeOAuthCode(code, state) {
  return requestJson(`${API_BASE}/auth-callback`, {
    method: 'POST',
    body: JSON.stringify({ code, state }),
  });
}

export async function logoutSession() {
  return requestJson(`${API_BASE}/auth-logout`, {
    method: 'POST',
  });
}

export async function fetchCommittedAdminContent() {
  return requestJson(`${API_BASE}/github-api?action=read-all`, {
    method: 'GET',
  });
}

export async function publishBatchToGitHub(payload) {
  return requestJson(`${API_BASE}/github-api`, {
    method: 'POST',
    body: JSON.stringify({
      action: 'publish-batch',
      ...payload,
    }),
  });
}

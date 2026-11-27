const GITHUB_API_BASE = 'https://api.github.com';

async function ghRequest(token, path, options = {}, fetchImpl = fetch) {
  const response = await fetchImpl(`${GITHUB_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'JEEVAN-Creator-Link-Hub',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

export async function verifyRepoWriteAccess(token, owner, repo, fetchImpl = fetch) {
  const res = await ghRequest(token, `/repos/${owner}/${repo}`, {}, fetchImpl);
  if (res.status === 404) {
    return { ok: false, status: 403, error: 'GitHub App is not installed on the target repository.' };
  }
  if (!res.ok) {
    return { ok: false, status: res.status, error: res.data?.message || 'Unable to verify repository access.' };
  }
  if (!res.data?.permissions?.push) {
    return { ok: false, status: 403, error: 'Authenticated token lacks Contents write permission on this repository.' };
  }
  return { ok: true };
}

async function readJsonFileAtRef(token, owner, repo, filePath, ref, fetchImpl = fetch) {
  const res = await ghRequest(
    token,
    `/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(ref)}`,
    {},
    fetchImpl
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = new Error(res.data?.message || `Failed to read ${filePath}`);
    err.status = res.status;
    throw err;
  }
  const content = Buffer.from(res.data.content || '', 'base64').toString('utf8');
  return JSON.parse(content);
}

export async function readCommittedRepoContent(token, { owner, repo, branch }, fetchImpl = fetch) {
  const refRes = await ghRequest(token, `/repos/${owner}/${repo}/git/ref/heads/${branch}`, {}, fetchImpl);
  if (!refRes.ok) {
    const err = new Error(refRes.data?.message || 'Failed to read branch reference.');
    err.status = refRes.status;
    throw err;
  }
  const latestSha = refRes.data.object.sha;

  const [education, shopping, settings] = await Promise.all([
    readJsonFileAtRef(token, owner, repo, 'public/data/education.json', latestSha, fetchImpl),
    readJsonFileAtRef(token, owner, repo, 'public/data/shopping.json', latestSha, fetchImpl),
    readJsonFileAtRef(token, owner, repo, 'public/data/settings.json', latestSha, fetchImpl),
  ]);

  return { latestSha, education, shopping, settings };
}

export async function publishAtomicBatch(
  token,
  { owner, repo, branch },
  { education, shopping, settings, validatedImages = [] },
  fetchImpl = fetch
) {
  const MAX_CONFLICT_RETRIES = 2;

  for (let attempt = 0; attempt <= MAX_CONFLICT_RETRIES; attempt += 1) {
    // 1. Latest branch ref
    const refRes = await ghRequest(token, `/repos/${owner}/${repo}/git/ref/heads/${branch}`, {}, fetchImpl);
    if (!refRes.ok) {
      const err = new Error(refRes.data?.message || 'Failed to read latest branch reference.');
      err.status = refRes.status;
      throw err;
    }
    const latestCommitSha = refRes.data.object.sha;

    // 2. Base tree from latest commit
    const commitRes = await ghRequest(
      token,
      `/repos/${owner}/${repo}/git/commits/${latestCommitSha}`,
      {},
      fetchImpl
    );
    if (!commitRes.ok) {
      const err = new Error(commitRes.data?.message || 'Failed to read latest commit.');
      err.status = commitRes.status;
      throw err;
    }
    const baseTreeSha = commitRes.data.tree.sha;

    // 3. Pin JSON reads to latestCommitSha for state consistency
    const fileWrites = [];
    if (education) {
      await readJsonFileAtRef(token, owner, repo, 'public/data/education.json', latestCommitSha, fetchImpl);
      fileWrites.push({
        path: 'public/data/education.json',
        content: `${JSON.stringify(education, null, 2)}\n`,
        encoding: 'utf-8',
      });
    }
    if (shopping) {
      await readJsonFileAtRef(token, owner, repo, 'public/data/shopping.json', latestCommitSha, fetchImpl);
      fileWrites.push({
        path: 'public/data/shopping.json',
        content: `${JSON.stringify(shopping, null, 2)}\n`,
        encoding: 'utf-8',
      });
    }
    if (settings) {
      await readJsonFileAtRef(token, owner, repo, 'public/data/settings.json', latestCommitSha, fetchImpl);
      fileWrites.push({
        path: 'public/data/settings.json',
        content: `${JSON.stringify(settings, null, 2)}\n`,
        encoding: 'utf-8',
      });
    }

    for (const img of validatedImages) {
      fileWrites.push({
        path: img.repoPath,
        content: img.base64,
        encoding: 'base64',
      });
    }

    if (fileWrites.length === 0) {
      const err = new Error('No changes to publish.');
      err.status = 400;
      throw err;
    }

    // 4. Create blobs in parallel
    const treeEntries = await Promise.all(
      fileWrites.map(async (file) => {
        const blobRes = await ghRequest(
          token,
          `/repos/${owner}/${repo}/git/blobs`,
          {
            method: 'POST',
            body: JSON.stringify({ content: file.content, encoding: file.encoding }),
          },
          fetchImpl
        );
        if (!blobRes.ok) {
          const err = new Error(blobRes.data?.message || `Failed to create blob for ${file.path}`);
          err.status = blobRes.status;
          throw err;
        }
        return {
          path: file.path,
          mode: '100644',
          type: 'blob',
          sha: blobRes.data.sha,
        };
      })
    );

    // 5. Create new tree
    const treeRes = await ghRequest(
      token,
      `/repos/${owner}/${repo}/git/trees`,
      {
        method: 'POST',
        body: JSON.stringify({
          base_tree: baseTreeSha,
          tree: treeEntries,
        }),
      },
      fetchImpl
    );
    if (!treeRes.ok) {
      const err = new Error(treeRes.data?.message || 'Failed to create Git tree.');
      err.status = treeRes.status;
      throw err;
    }

    // 6. Create commit (omit author & committer so GitHub attributes to authenticated user)
    const changedLabels = [
      education ? 'education' : null,
      shopping ? 'shopping' : null,
      settings ? 'settings' : null,
      validatedImages.length > 0 ? `${validatedImages.length} image(s)` : null,
    ]
      .filter(Boolean)
      .join(', ');

    const newCommitRes = await ghRequest(
      token,
      `/repos/${owner}/${repo}/git/commits`,
      {
        method: 'POST',
        body: JSON.stringify({
          message: `Update content batch: ${changedLabels}`,
          tree: treeRes.data.sha,
          parents: [latestCommitSha],
        }),
      },
      fetchImpl
    );
    if (!newCommitRes.ok) {
      const err = new Error(newCommitRes.data?.message || 'Failed to create Git commit.');
      err.status = newCommitRes.status;
      throw err;
    }

    const newCommitSha = newCommitRes.data.sha;

    // 7. Update branch ref with force: false
    const updateRefRes = await ghRequest(
      token,
      `/repos/${owner}/${repo}/git/refs/heads/${branch}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          sha: newCommitSha,
          force: false,
        }),
      },
      fetchImpl
    );

    if (updateRefRes.ok && updateRefRes.data?.object?.sha === newCommitSha) {
      return {
        success: true,
        commitSha: newCommitSha,
        commitUrl: newCommitRes.data.html_url,
        authorName: newCommitRes.data.author?.name || null,
        committerName: newCommitRes.data.committer?.name || null,
      };
    }

    // HTTP 409 Conflict -> retry up to MAX_CONFLICT_RETRIES
    if (updateRefRes.status === 409) {
      if (attempt < MAX_CONFLICT_RETRIES) {
        continue;
      }
      const conflictErr = new Error('Concurrency conflict: main branch updated repeatedly. Please retry.');
      conflictErr.status = 409;
      throw conflictErr;
    }

    // HTTP 422 Validation Failed -> do NOT retry automatically
    if (updateRefRes.status === 422) {
      const validationErr = new Error(
        `GitHub validation failed (HTTP 422): ${updateRefRes.data?.message || 'Invalid reference update.'}`
      );
      validationErr.status = 422;
      throw validationErr;
    }

    const otherErr = new Error(updateRefRes.data?.message || 'Failed to update branch reference.');
    otherErr.status = updateRefRes.status;
    throw otherErr;
  }
}

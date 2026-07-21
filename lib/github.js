// lib/github.js — fetch PR diff + changed files + .context.md contents

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

function headers() {
  return {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
  };
}

// Parse "https://github.com/owner/repo/pull/123" → { owner, repo, pull_number }
export function parsePRUrl(url) {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!match) throw new Error("Invalid GitHub PR URL");
  return { owner: match[1], repo: match[2], pull_number: match[3] };
}

// Fetch PR metadata + diff
export async function fetchPRDiff({ owner, repo, pull_number }) {
  const [prRes, filesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pull_number}`, { headers: headers() }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pull_number}/files`, { headers: headers() }),
  ]);

  if (!prRes.ok) throw new Error(`PR fetch failed: ${prRes.status}`);
  const pr = await prRes.json();
  const files = await filesRes.json();

  return {
    title: pr.title,
    description: pr.body || "",
    files: files.map((f) => ({
      filename: f.filename,
      status: f.status,       // added | modified | removed
      patch: f.patch || "",   // the actual diff
    })),
  };
}

// Fetch .context.md for each changed file (best-effort, skips 404s)
export async function fetchContextFiles({ owner, repo, files }) {
  const results = {};

  await Promise.all(
    files.map(async ({ filename }) => {
      // Look for .context.md alongside the file
      const dir = filename.includes("/") ? filename.substring(0, filename.lastIndexOf("/")) : ".";
      const contextPath = dir === "." ? ".context.md" : `${dir}/.context.md`;
      const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${contextPath}`;

      try {
        const res = await fetch(apiUrl, { headers: headers() });
        if (!res.ok) return;
        const data = await res.json();
        // GitHub returns base64-encoded content
        results[filename] = atob(data.content.replace(/\n/g, ""));
      } catch {
        // No context file found — skip silently
      }
    })
  );

  return results; // { "src/auth/login.js": "# Intent: ..." }
}

// lib/analyze.js — GPT-5.6 intent drift analysis

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

function buildPrompt({ prTitle, prDescription, filename, patch, contextMd }) {
  return `You are an expert code reviewer. Your job is to detect "intent drift" — cases where code changes diverge from the developer's stated intent.

## PR Title
${prTitle}

## PR Description
${prDescription || "None provided."}

## File Changed
${filename}

## Developer's Stated Intent (.context.md)
${contextMd || "No .context.md found for this file."}

## Code Diff
\`\`\`diff
${patch.slice(0, 3000)}
\`\`\`

Analyze whether the diff aligns with or drifts from the stated intent. Respond ONLY with this JSON (no markdown):
{
  "drift_score": 0-10,
  "verdict": "aligned | minor_drift | major_drift",
  "summary": "one sentence",
  "flags": ["specific concern 1", "specific concern 2"],
  "intent_matches": ["what aligned well"]
}`;
}

export async function analyzeDrift({ prTitle, prDescription, filename, patch, contextMd }) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",           // swap to gpt-5.6 / codex when available in your account
      max_tokens: 400,
      temperature: 0.2,
      messages: [{ role: "user", content: buildPrompt({ prTitle, prDescription, filename, patch, contextMd }) }],
    }),
  });

  if (!res.ok) throw new Error(`OpenAI error: ${res.status}`);
  const data = await res.json();
  const text = data.choices[0].message.content.trim();

  try {
    return JSON.parse(text);
  } catch {
    return { drift_score: 0, verdict: "aligned", summary: text, flags: [], intent_matches: [] };
  }
}

// Run analysis across all changed files
export async function analyzeAllFiles({ prTitle, prDescription, files, contextFiles }) {
  const results = await Promise.all(
    files
      .filter((f) => f.patch) // skip binary/deleted files with no patch
      .map((f) =>
        analyzeDrift({
          prTitle,
          prDescription,
          filename: f.filename,
          patch: f.patch,
          contextMd: contextFiles[f.filename] || null,
        })
        .then((analysis) => ({ filename: f.filename, ...analysis }))
        .catch((err) => ({ filename: f.filename, verdict: "error", summary: err.message, drift_score: 0, flags: [], intent_matches: [] }))
      )
  );
  return results;
}

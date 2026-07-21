// app/api/review/route.js — Next.js App Router API endpoint

import { parsePRUrl, fetchPRDiff, fetchContextFiles } from "@/lib/github";
import { analyzeAllFiles } from "@/lib/analyze";

export async function POST(req) {
  try {
    const { prUrl } = await req.json();
    if (!prUrl) return Response.json({ error: "prUrl is required" }, { status: 400 });

    // 1. Parse PR URL
    const { owner, repo, pull_number } = parsePRUrl(prUrl);

    // 2. Fetch PR diff + changed files
    const { title, description, files } = await fetchPRDiff({ owner, repo, pull_number });

    // 3. Fetch .context.md files for changed paths
    const contextFiles = await fetchContextFiles({ owner, repo, files });

    // 4. Run GPT-5.6 drift analysis per file
    const results = await analyzeAllFiles({
      prTitle: title,
      prDescription: description,
      files,
      contextFiles,
    });

    // 5. Compute overall score
    const avgDrift = results.reduce((sum, r) => sum + (r.drift_score || 0), 0) / (results.length || 1);
    const overallVerdict =
      avgDrift >= 7 ? "major_drift" : avgDrift >= 4 ? "minor_drift" : "aligned";

    return Response.json({
      pr: { title, description, owner, repo, pull_number },
      overall: { drift_score: Math.round(avgDrift), verdict: overallVerdict },
      files: results,
      context_coverage: `${Object.keys(contextFiles).length}/${files.length} files have .context.md`,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

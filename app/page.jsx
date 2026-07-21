"use client";
import { useState } from "react";

const VERDICT_CONFIG = {
  aligned:      { color: "#22c55e", label: "Aligned",      bg: "#052e16" },
  minor_drift:  { color: "#facc15", label: "Minor Drift",  bg: "#1c1600" },
  major_drift:  { color: "#ef4444", label: "Major Drift",  bg: "#2d0000" },
  error:        { color: "#94a3b8", label: "Error",        bg: "#1e293b" },
};

function ScoreBadge({ score, verdict }) {
  const cfg = VERDICT_CONFIG[verdict] || VERDICT_CONFIG.aligned;
  return (
    <span style={{
      background: cfg.bg,
      border: `1px solid ${cfg.color}`,
      color: cfg.color,
      padding: "2px 10px",
      borderRadius: 4,
      fontSize: 13,
      fontWeight: 600,
      marginLeft: 8,
    }}>
      {cfg.label} · {score}/10
    </span>
  );
}

function FileCard({ result }) {
  const [open, setOpen] = useState(false);
  const cfg = VERDICT_CONFIG[result.verdict] || VERDICT_CONFIG.aligned;

  return (
    <div style={{ border: `1px solid #2d2d2d`, borderRadius: 8, marginBottom: 10, overflow: "hidden" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%", textAlign: "left", background: "#111", border: "none",
          padding: "12px 16px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center"
        }}
      >
        <span style={{ color: "#e2e8f0", fontFamily: "monospace", fontSize: 13 }}>{result.filename}</span>
        <ScoreBadge score={result.drift_score} verdict={result.verdict} />
      </button>

      {open && (
        <div style={{ background: "#0d0d0d", padding: "14px 16px", borderTop: "1px solid #2d2d2d" }}>
          <p style={{ color: "#94a3b8", fontSize: 13, margin: "0 0 10px" }}>{result.summary}</p>
          {result.flags?.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ color: "#ef4444", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>DRIFT FLAGS</div>
              {result.flags.map((f, i) => <div key={i} style={{ color: "#fca5a5", fontSize: 13, marginBottom: 3 }}>· {f}</div>)}
            </div>
          )}
          {result.intent_matches?.length > 0 && (
            <div>
              <div style={{ color: "#22c55e", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>ALIGNED WITH INTENT</div>
              {result.intent_matches.map((m, i) => <div key={i} style={{ color: "#86efac", fontSize: 13, marginBottom: 3 }}>· {m}</div>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [prUrl, setPrUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function handleReview() {
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const overallCfg = result ? VERDICT_CONFIG[result.overall?.verdict] : null;

  return (
    <main style={{ minHeight: "100vh", background: "#080808", color: "#e2e8f0", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "60px 24px" }}>

        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ fontSize: 12, color: "#64748b", letterSpacing: 2, marginBottom: 8 }}>BUILT WITH CONTEXTIFY-AI + GPT-5.6</div>
          <h1 style={{ fontSize: 36, fontWeight: 700, color: "#f8fafc", margin: "0 0 8px" }}>IntentGuard</h1>
          <p style={{ color: "#64748b", fontSize: 15, margin: 0 }}>
            Flags when PR code drifts from developer intent in <code style={{ color: "#94a3b8" }}>.context.md</code> files.
          </p>
        </div>

        {/* Input */}
        <div style={{ display: "flex", gap: 10, marginBottom: 32 }}>
          <input
            value={prUrl}
            onChange={e => setPrUrl(e.target.value)}
            placeholder="https://github.com/owner/repo/pull/123"
            style={{
              flex: 1, padding: "12px 14px", background: "#111", border: "1px solid #2d2d2d",
              borderRadius: 8, color: "#f1f5f9", fontSize: 14, outline: "none",
            }}
            onKeyDown={e => e.key === "Enter" && handleReview()}
          />
          <button
            onClick={handleReview}
            disabled={loading || !prUrl}
            style={{
              padding: "12px 22px", background: loading ? "#1e293b" : "#3b82f6",
              border: "none", borderRadius: 8, color: "#fff", fontWeight: 600,
              fontSize: 14, cursor: loading ? "not-allowed" : "pointer", whiteSpace: "nowrap",
            }}
          >
            {loading ? "Analyzing…" : "Review PR"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: "#2d0000", border: "1px solid #ef4444", borderRadius: 8, padding: 14, color: "#fca5a5", marginBottom: 24, fontSize: 14 }}>
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div>
            {/* Overall */}
            <div style={{
              background: overallCfg?.bg, border: `1px solid ${overallCfg?.color}`,
              borderRadius: 10, padding: "20px 24px", marginBottom: 24,
            }}>
              <div style={{ fontSize: 12, color: overallCfg?.color, fontWeight: 600, letterSpacing: 1, marginBottom: 6 }}>OVERALL VERDICT</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#f8fafc", marginBottom: 4 }}>
                {result.pr.title}
              </div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "#94a3b8" }}>
                <span>{result.pr.owner}/{result.pr.repo} #{result.pr.pull_number}</span>
                <span>{result.context_coverage}</span>
              </div>
              <ScoreBadge score={result.overall.drift_score} verdict={result.overall.verdict} />
            </div>

            {/* File breakdown */}
            <div style={{ fontSize: 12, color: "#475569", fontWeight: 600, letterSpacing: 1, marginBottom: 10 }}>
              FILE BREAKDOWN ({result.files.length} files)
            </div>
            {result.files.map((f, i) => <FileCard key={i} result={f} />)}
          </div>
        )}

        {/* Empty state */}
        {!result && !loading && !error && (
          <div style={{ textAlign: "center", color: "#334155", padding: "60px 0", fontSize: 14 }}>
            Paste a GitHub PR URL above to start the intent drift analysis.
          </div>
        )}

      </div>
    </main>
  );
}

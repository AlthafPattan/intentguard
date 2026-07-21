# IntentGuard

> A Codex-powered PR review agent that flags when code drifts from developer intent.

Built for the **OpenAI Build Week Hackathon 2026** — Developer Tools track.

---

## The Problem

Developers write `.context.md` files (via [contextify-ai](https://npmjs.com/package/contextify-ai)) to document *why* they built something a certain way — the intent behind the code. But when PRs come in, reviewers check *what* changed, not whether it still matches *why* it was built that way. Intent drift slips through.

## What IntentGuard Does

1. You paste a GitHub PR URL
2. IntentGuard fetches the diff and reads the `.context.md` files for every changed file
3. GPT-5.6 compares the code changes against the stated developer intent
4. You get a structured drift report — per file, with severity scores and specific flags

## How Codex Was Used

Codex generated the GitHub API integration layer (`lib/github.js`), the prompt engineering structure in `lib/analyze.js`, and the Next.js API route scaffolding. Codex session IDs are included in the submission notes.

## Stack

- Next.js 14 (App Router)
- GPT-5.6 via OpenAI API
- GitHub REST API
- contextify-ai (context file generation)

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Add your keys
cp .env.example .env.local
# Fill in GITHUB_TOKEN and OPENAI_API_KEY in .env.local

# 3. Run
npm run dev
# Open http://localhost:3000
```

### Getting your GitHub token
Go to github.com → Settings → Developer Settings → Personal Access Tokens → Tokens (classic) → New token with `repo` scope.

## Demo

See [intentguard-demo](https://github.com/AlthafPattan/intentguard-demo) for a sample repo with `.context.md` files and a PR that introduces intentional drift across auth and cart modules.

## Author

Althaf Khan Pattan — Independent Researcher, Exton, Pennsylvania
- [contextify-ai on npm](https://npmjs.com/package/contextify-ai)
- [GitHub](https://github.com/AlthafPattan)

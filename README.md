# EstateLens AI — local in-memory POC

Project management, PDF preview/text extraction, and document-review/reconciliation workflows for a synthetic real estate demonstration.

## Run

Requires Node 24 (22.13+ supported) and pnpm 12.29.0.

```sh
pnpm install
pnpm dev
```

Open http://127.0.0.1:3000. No database, cloud storage, account, API key or separate worker is needed.

**All runtime projects, PDFs, extracted text and review history stay in the local server process's RAM.** Page refreshes retain the workspace; restarting/stopping the app clears it. There is no disk, browser-storage or cloud persistence. Older files from the previous persistent implementation are not loaded, migrated or deleted.

Uploads go only to the local app. PDF parsing starts automatically after the upload response. A process-wide queue keeps processing sequential. The 20 MB/100-page per-file limits remain, with a 256 MB total in-memory upload limit. Deleting a document releases its PDF bytes immediately.

## Local processing and AI

PDF preview and page-preserving text extraction work locally. External AI is **off by default**, even if `OPENAI_API_KEY` is already present. No classification, financial fields, or AI answers are invented to replace it. The review screen explains when only local text is available.

The existing AI integration is retained for a future explicit opt-in: `ENABLE_EXTERNAL_AI=true` plus `OPENAI_API_KEY` sends extracted document text to OpenAI. Leave it disabled for local-only use. Cloud database/storage/Trigger environment variables are ignored by the runtime.

## Synthetic files

Settings & setup links to eleven synthetic PDFs. You can create a project and upload them locally, or, while the app is running:

```sh
pnpm seed
# Optional additional duplicate/missing-reference PDFs:
pnpm seed -- --edge-cases
```

The seed command talks to the local app so the data enters the same process's memory. It seeds source PDFs only, never fabricated extraction results. `LOCAL_APP_URL` can select another loopback port. `pnpm fixtures` regenerates the bundled sample PDFs and ground truth; these development assets are distinct from uploaded runtime files.

Without AI enabled, the source PDFs and text can be inspected, but automated financial extraction/reconciliation will not produce the expected Oakwood figures. The expected $35,000 discrepancy is tested with clearly labeled deterministic records in the test suite.

## Checks

- `pnpm typecheck` — regenerate route types and check strict TypeScript.
- `pnpm lint` — ESLint.
- `pnpm test` — domain, memory isolation and local workflow tests.
- `pnpm test:e2e` — Chromium workflow, including automatic local parsing and PDF viewing.
- `pnpm build` — production build; `pnpm start` serves it on loopback.
- `pnpm worker` — compatibility message only; processing is now built in.

Install the browser if needed with `pnpm exec playwright install chromium`.

## Boundaries

This is a single-process, single-organization POC without authentication, per SPEC §5. All local browser clients share the temporary workspace. Multiple server processes, serverless hosting and durable jobs are intentionally unsupported. The current user instruction supersedes the spec's persistence/cloud requirements. P1/P2 remain deferred.

[Implementation plan](docs/IMPLEMENTATION_PLAN.md) · [Architecture](docs/ARCHITECTURE.md) · [Demo guide](docs/DEMO_GUIDE.md) · [Evaluation](docs/AI_EVALUATION.md) · [Readiness](docs/PRODUCTION_READINESS.md)

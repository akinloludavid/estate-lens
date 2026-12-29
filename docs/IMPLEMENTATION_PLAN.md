# EstateLens implementation plan

## Current user override

Use local server memory only. No persistence and no cloud uploads for now. This intentionally supersedes the corresponding original SPEC requirements. Stop treating Neon/R2/Trigger deployment as current work.

## Implemented local workflow

- [x] Projects: create, list/search, edit, archive/restore and scoped validation.
- [x] Dashboard, project views, library, PDF viewer and extracted-text alternative.
- [x] In-memory projects, PDFs, fields, findings and audit history; no SQLite/file/cloud writes.
- [x] Atomic clone-on-write repository with organization isolation and rollback on mutation failure.
- [x] Local upload validation, create-only bytes, memory budget and immediate deletion cleanup.
- [x] Automatic same-process PDF parsing using Next.js after(); no separate worker.
- [x] External AI off by default, including when existing provider credentials are present; explicit opt-in required.
- [x] Deterministic reconciliation and field/line/finding review logic retained.
- [x] Clear UI notice: refresh retains data, app restart clears everything.
- [x] Seed command loads synthetic source PDFs into the running local app via loopback HTTP.
- [x] Updated local setup, architecture, demo and limitation documentation.

## Verification

Run unit/integration tests for memory isolation, no network requests with external AI disabled, no runtime files written, data loss on memory reset, real local PDF extraction, reviews/recalculation and deletion. Run the browser workflow, lint, strict types and production build. Record only actual final outcomes in `docs/AI_EVALUATION.md`.

## Deferred

Cloud hosting, durable storage/jobs, database normalization, Auth.js/memberships and cloud-service verification are deferred by the user's current direction. Complete document-specific typed extraction, comparable-basis overruns and broader security/accessibility evaluations also remain future work. P1 assistant/obligations/ROI and all P2 remain out of scope.

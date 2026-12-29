# Architecture

## Current scope: local memory only

The user's follow-up explicitly requests no cloud uploads or persistence. This supersedes the original spec's Neon/R2/Trigger and durable-state requirements for now. Next.js remains a modular monolith; UI, financial domain rules and review workflows remain separate from storage.

`infrastructure/memory/runtime.ts` owns a global server-process singleton with organization-scoped workspace objects, PDF byte arrays, and the processing queue. The singleton is shared across route bundles and development module reloads. It has no disk serialization. A process restart discards everything; browser refreshes do not. This is not per-browser-session storage.

`infrastructure/database/store.ts` keeps the existing repository API but implements copy-on-write in memory. Synchronous mutations commit only when their callback succeeds. Inputs, returned objects and committed state are cloned so retained references cannot bypass the repository. Organization IDs remain server-owned.

`infrastructure/storage` implements create-only in-memory PDF storage, copy-on-read, size checks, organization scoping and deletion. Runtime code never opens SQLite, connects to Neon, uploads to R2 or dispatches Trigger tasks. Old database schema/migration scaffolding is inactive. Existing local persistent data is left untouched and not loaded.

## Upload and processing

1. The existing `/api/uploads/presign` URL is retained for compatibility; it now allocates a temporary record and returns a **local upload URL**, not a signed cloud URL.
2. Browser PUT streams a PDF to the local app. Actual size/signature are validated; bytes are held in RAM. The total PDF buffer budget is 256 MB.
3. Completion verifies bytes and digest, then marks the document queued. Repeated completion is idempotent.
4. Next.js `after()` schedules a serialized, in-process queue after the HTTP response. No second process or durable worker is involved. This is explicitly best-effort: process shutdown loses data and work.
5. unpdf checks the page limit and extracts real page text locally. Insufficient text requires OCR (not implemented).
6. By default, processing stops after local text extraction. The document explains that external AI is disabled and leaves classification/financial fields unknown/empty. The retained OpenAI integration requires explicit `ENABLE_EXTERNAL_AI=true` and an API key.
7. Polling updates the UI. Corrected fields, source evidence, audit records, finding reviews and reconciliation live only in memory. Deleting a document immediately releases stored PDF bytes.

The source PDF viewer uses a locally served PDF.js worker. Neither the browser nor the server sends uploaded content to external services in the default configuration. Bundled sample PDFs, source code and build assets remain ordinary development files; user uploads do not become files on disk.

## Domain behavior retained

Financial rules use integer cents, supported/reviewed values, currency isolation, approval filtering, cumulative change-order billing and duplicate designation. Ambiguous contract/reference/approval scopes and incomparable tax/retainage bases require manual review. Original values and review history are preserved for the current process lifetime. No model responses or financial dashboard data are fabricated when AI is off.

## Operational limits

One local Node process is required. Multiple processes/serverless functions would have different memory stores. Authentication is intentionally absent for this synthetic POC; all loopback clients share the configured organization. Default startup binds to loopback and request guards reject remote hosts and cross-origin mutations. This is not production-ready software.

Reference consulted for the scheduling change: installed Next.js documentation at `node_modules/next/dist/docs/app/api-reference/functions/after.md` (same-process, best-effort work after the response).

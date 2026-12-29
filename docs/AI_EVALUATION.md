# Evaluation record

Date: 2026-12-29. Dataset: 11 generated, entirely synthetic PDFs with labeled source lines and ground truth in `fixtures/ground-truth.json`. Nine form the core reconciliation scenario; two add duplicate/missing-reference edge cases.

## Actual automated verification

- Strict TypeScript check: passed.
- ESLint: passed without warnings in application source. Generated third-party PDF worker is excluded.
- Vitest: 41 tests passed across three suites. Covers integer money, invalid amounts, approved-change filtering, $35,000 planted discrepancy from deterministic records, cumulative billing, ambiguous scope, currency isolation, duplicate detection, missing references, finding identities, evidence matching, PDF signatures, input validation and request guards.
- Local integration coverage: real SQLite persistence and separate organization namespaces; actual PDF upload/completion and unpdf parsing; missing-key error without fabricated fields; retry idempotency; original value preservation; correction-driven recalculation; line corrections; dismissal reasons; stale-review reopening; duplicate designation; deletion/cleanup queue.
- Chromium E2E: project creation, reload persistence, real PDF upload, queued status, PDF.js canvas rendering, edit/archive and 390px mobile overflow check passed. Screenshots were inspected.
- Production Next.js build: passed. Drizzle migration generation: passed. Migration execution against Neon: not run.

Initial checks exposed and led to fixes for incompatible dependency/tool types, generated-worker lint inclusion, local origin handling and test selectors. A sandbox-restricted build could not start its CSS subprocess; the build passed when run with the required local process permissions. These are engineering checks, not AI accuracy benchmarks.

## Live AI evaluation: NOT RUN

No live OpenAI calls were made. No extraction accuracy, classification accuracy, citation accuracy, latency, token costs or business savings are claimed. The configured default extraction model is `gpt-4.1-mini`, overridable through `AI_EXTRACTION_MODEL`; it was not evaluated in this session.

The integration test deliberately injects labeled fields for review tests after testing real PDF parsing and the missing-key path. Those fields are deterministic test fixtures, not model responses. The app and seed command do not inject extracted fields into the live workspace.

## Procedure for a credentialed run

1. Use a fresh, synthetic-only workspace and record model/version, date and parameters.
2. Upload the nine core PDFs via the app, or run the local source-PDF seed. Run the actual background worker with configured credentials.
3. Before human correction, compare document type, reference, amount, currency, approval status and dates to ground truth. Count null/missing values separately from wrong values.
4. Verify every critical quotation against its actual page, then assess whether it semantically supports the field (literal matching alone is insufficient).
5. Record processed/failed/unknown counts, exact-match denominators, unsupported evidence, actual duration and provider token usage. Preserve failures and disclose dataset size.
6. Confirm deterministic reconciliation after extracting all core files. Investigate deviations rather than substituting expected dashboard values.
7. Evaluate the two edge cases independently, then designate the duplicate and verify exclusion.

SPEC targets (classification/extraction/citations ≥95%) remain **targets**, not measured results. RAG retrieval/answer correctness and unsupported-answer tests are not applicable until P1 is implemented. The small synthetic set cannot establish production accuracy.

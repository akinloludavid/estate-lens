# EstateLens AI — Product and Engineering Specification

## 1. Purpose
Build a working AI-powered real estate document intelligence proof of concept for developers, construction companies and property managers. Convert unstructured documents into structured, actionable, auditable information. Prioritize cross-document financial reconciliation over generic PDF chat. Demonstrate reduced review effort, potential unsupported charges, contractual obligations and grounded answers. This is an independent synthetic demonstration, not a commissioned Gorman & Company solution.

## 2. Agent instructions
Inspect the repository, create `docs/IMPLEMENTATION_PLAN.md` and `docs/ARCHITECTURE.md`, identify dependencies and credentials, then implement rather than stopping at planning. Deliver independently verifiable vertical slices. Use strict TypeScript, validate inputs, protect secrets, implement real interactions and loading/error/empty states, test critical logic, and document assumptions. Do not fabricate AI responses, benchmarks or business results. Where credentials are missing, implement the integration and document setup; clearly label deterministic test fixtures. Consult current official documentation for compatible stable dependencies.

## 3. Stack
- Next.js App Router, TypeScript, pnpm, Tailwind CSS, shadcn/ui, Lucide React.
- TanStack Query for client server-state and polling; React Hook Form and Zod.
- Auth.js; Neon PostgreSQL, Drizzle ORM, pgvector.
- Private Cloudflare R2 storage; Trigger.dev background tasks.
- Vercel AI SDK and OpenAI; configurable extraction, chat and embedding models.
- unpdf (or maintained equivalent) for parsing; React-PDF for viewing; Recharts where useful.
- Vitest, Playwright; Vercel deployment.
Use a modular monolith. No separate Express/Fastify server, Redis, Kubernetes, LangChain or microservices.

## 4. Users and demonstration
Target project managers, finance officers, compliance officers and operations managers. Simplified authentication and membership, with mandatory organization/project isolation. Advanced RBAC is deferred.
Synthetic Oakwood Housing Development: original contract $2,450,000; three approved change orders totaling $150,000; revised contract $2,600,000; change-order-related invoices $185,000; planted unsupported charge $35,000. The application must derive this result from uploaded documents, not hardcoded dashboard data. Label all demo data synthetic.

## 5. Authentication and projects
No need for auth since it's just a POC.Create, list, edit and archive projects. Fields: name, description, property type, location, status (planning/active/completed/archived), currency, start and expected completion dates. Scope documents, findings, obligations and conversations to projects.

## 6. Documents and uploads
Support construction contracts, change orders and contractor invoices; allow unknown classification. Upload multiple digitally generated PDFs, search filenames, filter by type/status, preview, retry failures and delete with confirmation. Configurable limits: 20 MB and 100 pages. Reject unsupported files, validate PDF signature and actual size; mark image-only PDFs as requires OCR (full OCR deferred).
Upload flow: authenticated presign request → unique private R2 key → browser direct upload → completion endpoint verifies object and ownership → finalize record → Trigger.dev task. Use short-lived signed download URLs. Never expose storage credentials. Configure CORS and clean abandoned uploads.

## 7. Asynchronous pipeline
Download, validate, extract page-preserving text, classify, extract structured fields, validate evidence, persist normalized records, chunk and embed (P1), reconcile and update status. Statuses: uploading, queued, processing, extracting, indexing, ready for review, reviewed, requires OCR, failed. Persist job stages, errors, attempts, duration and AI usage. Idempotent retries must not duplicate records or findings. Poll status via TanStack Query. Use transactions and protect against concurrent processing or stale jobs. Do not bind long processing to HTTP requests.

## 8. AI classification and extraction
Use structured model outputs validated by Zod. Classification: construction_contract, change_order, contractor_invoice, unknown; explanation, evidence, review requirement. Allow manual type correction. Do not force uncertain classifications.

Contract fields: reference, project, contractor, owner, execution date, original amount, currency, commencement/completion dates, payment terms, retainage percentage, warranty period, change-order approval requirements, insurance requirements, obligations.

Change order fields: reference, related contract, project, contractor, description, amount, currency, approval status (approved/pending/rejected/unknown), approval date, approving party, schedule impact, contractual references. Existence does not imply approval.

Invoice fields: invoice number, contract reference, project, contractor, invoice/due dates, currency, subtotal, tax, retainage, total, line items, change order references, billing period, payment instructions. Line items include description, quantity, unit price, total, contract/change order reference and evidence where available.

Each critical field has value (nullable), evidence array (document ID, 1-based page number, excerpt), and review status (pending/approved/corrected/rejected). Return null for missing values. Verify excerpts against actual page text; flag unsupported evidence. Do not treat model confidence as calibrated probability. Store original AI value separately from reviewed value.

## 9. Deterministic financial reconciliation (flagship)
Use AI for extraction, TypeScript for calculations. Pure domain functions must be testable without Next.js, DB or AI. Use integer minor currency units or decimal arithmetic, never floating-point money. Never combine currencies without conversion (out of scope).
- Revised contract = original amount + approved change orders only.
- Flag change-order-related invoice lines with missing, pending, rejected or unknown approval, or cumulative billing exceeding approved amount. Distinguish original contract work from change-order work; ambiguous references require review.
- Detect cumulative contract overruns using comparable tax/retainage bases; insufficient information produces a manual-review finding.
- Detect exact and possible duplicate invoices by contractor, invoice number, date, amount and contract reference. Do not auto-delete; avoid double-counting confirmed duplicates.
- Detect conflicting payment terms and missing contract references where supported.
- Findings: type, title, description, severity (critical/high/medium/low/informational), potential financial impact, currency, related documents, evidence, rule ID, recommended next action, status (open/under review/confirmed/dismissed/resolved), timestamps. Potential issues are not accusations of fraud.
- Reconcile after processing, corrections, approvals, deletion and approval-status changes. Use stable deduplication keys, preserve review history, distinguish provisional from reviewed findings, and avoid double-counting overlapping financial exposure.

## 10. Human review
Desktop split view: PDF viewer left, extracted fields right. Click evidence to navigate to cited page; provide zoom/page controls. Approve, correct or reject fields and approve document after required review. Preserve original and corrected values, reviewer and timestamp; update normalized records transactionally and rerun reconciliation. Audit changes. Require dismissal reason for findings. No automatic invoice approval/payment.

## 11. Obligations (P1)
Extract insurance renewals, completion deadlines, warranties, progress reports, inspections and payment obligations. Store title, description, responsible party, explicit date or relative condition, document/page/excerpt, assignee and status (proposed/approved/in progress/completed/dismissed). Human approval before activation. Never invent dates for conditional obligations. No email/calendar integrations.

## 12. AI assistant (P1)
Project-scoped RAG using Vercel AI SDK streaming. Authorize request, embed question, retrieve project chunks via pgvector, retrieve relevant structured records, construct grounded prompt, stream cited answer and persist conversation. Chunk approximately 500–800 tokens with 100 overlap, preserving page/document metadata and configurable settings. Match embedding dimensions to model. Validate citations against retrieved evidence; clickable document/page links. Read-only scoped tools for financial summaries, approved change orders, findings, obligations and metadata. Use deterministic financial totals. No arbitrary SQL, cross-tenant retrieval or autonomous mutations. Treat documents as untrusted data; ignore embedded instructions. Abstain when evidence is insufficient, distinguish facts from interpretation, avoid unsupported legal conclusions.
Example questions: original/revised contract value, approved change orders, unsupported charges, outstanding obligations, payment terms, why INV-004 was flagged.

## 13. Routes
`/login`, `/dashboard`, `/projects`, `/projects/new`, `/projects/[projectId]`, `/projects/[projectId]/documents`, `/projects/[projectId]/documents/[documentId]`, `/projects/[projectId]/findings`, `/projects/[projectId]/obligations`, `/projects/[projectId]/assistant`, `/settings`.
API: `/api/uploads/presign`, `/api/uploads/complete`, `/api/chat`, `/api/documents/[documentId]/download`. Use Server Actions for appropriate internal mutations, Route Handlers for HTTP uploads/downloads and streaming. Authorize every action/handler.

## 14. UX and screens
Professional enterprise interface: neutral slate/gray, white surfaces, deep navy primary, restrained teal, green success, amber warning, red critical; Geist or Inter. Avoid gradients, glassmorphism, oversized headings and unnecessary animation. Collapsible sidebar, top navigation, breadcrumbs, project switcher, account menu. Desktop/tablet optimized, functional mobile. WCAG 2.2 AA principles: keyboard access, focus, labels, contrast, semantic HTML, status announcements, accessible dialogs; never rely on color alone.
- Organization dashboard: active projects, documents, awaiting review, open findings, potential exposure by currency, approved upcoming obligations, recent activity. Actual DB metrics only.
- Projects: searchable list/grid, name/location/status/document count/open findings/updated date, create action.
- Project overview: original/revised contract, approved changes, invoiced amount, unsupported charges, review queue, reconciliation summary, findings, obligations and processing activity.
- Library: drag/drop, progress, filename/type/status/date/review/actions, search/filter/retry/preview.
- Review workspace: PDF and evidence/fields side by side, correction and approval.
- Findings: filters by severity/type/status, search, financial impact, rule explanation, evidence and recommended action; confirm/dismiss/resolve.
- Obligations: title, party, due date/condition, source, status, assignee; proposed/upcoming/overdue/completed filters.
- Assistant: streaming, suggested questions, history, citations, insufficient-evidence and error states.

## 15. Database
Drizzle migrations; enable pgvector for P1. Foreign keys, indexes, unique constraints and deliberate deletion behavior. Suggested entities:
- organizations: id, name, timestamps; Auth.js users/accounts/sessions; memberships: organization_id, user_id, role.
- projects: organization_id, name, description, location, property_type, status, currency, dates, timestamps.
- documents: project_id, filename, storage_key, mime_type, file_size, content_hash, page_count, type, processing/review status, error, uploaded_by, timestamps.
- document_pages: document_id, page_number, extracted_text.
- document_chunks: document_id, page_number, chunk_index, content, embedding, embedding_model, metadata.
- extracted_fields: document_id, field_name, original_value, reviewed_value, evidence, review_status, reviewed_by/at, timestamps.
- contracts, change_orders, invoices, invoice_line_items: normalized fields from section 8, linked to source documents.
- findings: project_id, type, rule_identifier, deduplication_key, title, description, severity, financial_impact, currency, evidence, status, review_reason, timestamps.
- obligations: project_id, document_id, title, description, responsible_party, due_date, triggering_condition, evidence, assigned_user_id, status, timestamps.
- conversations/messages: project_id, user_id, title; conversation_id, role, content, citations, timestamps.
- processing_jobs: document_id, external_job_id, status, stage, attempts, error, started/completed dates.
- audit_logs: organization_id, project_id, user_id, action, entity_type/id, previous/new value, timestamp.
- ai_usage: project_id, document_id, operation, model, input/output tokens, estimated cost, duration.
Define one consistent source of truth for reviewed values and normalized financial records. Delete storage and derived data via recoverable cleanup. Enforce tenant isolation on all queries.

## 16. Architecture and repository
```
src/
  app/                 # auth, dashboard, API routes
  modules/             # auth, organizations, projects, documents, extraction,
                       # reconciliation, findings, obligations, assistant, review, evaluations
  infrastructure/      # database/schema/migrations, storage, ai
  trigger/             # process-document, reconcile-project
  components/          # ui, layout, shared
  hooks/
  lib/
  config/
  types/
fixtures/              # contracts, invoices, change-orders
evaluations/           # datasets, extraction, reconciliation, retrieval
docs/
```
Modules may contain components, services, repositories, schemas, actions, types and tests as useful. Avoid abstractions without practical value. Keep business logic framework-independent.

## 17. Security
Server-side authorization, tenant isolation, private R2, short-lived signed URLs, validated file signatures and limits, Zod inputs, rate limits and AI usage budgets, audit logs, sanitized model content, no active PDF scripts, no arbitrary SQL or external tool access, no sensitive content in logs. Use synthetic documents in public demo. Document lack of enterprise security assessment and prohibit confidential production use until reviewed.

## 18. Evaluation and testing
Create labeled synthetic PDFs and ground-truth JSON. Measure classification accuracy/unknown rate, critical field exact match, financial/date accuracy, missing-field handling, evidence correctness, retrieval relevance, answer correctness, unsupported answers, processing time, latency, token usage and cost. Proposed targets: classification ≥95%, critical extraction ≥95%, citations ≥95%, deterministic reconciliation test pass 100%, zero unsupported answers on unanswerable test set. These are targets, not results. Record actual results, failures, dataset size, model and date.
Unit tests: money/currency, approval filtering, duplicate detection, cumulative billing, missing references, overrun, schema validation, conditional dates, finding deduplication, authorization. Integration: registration, persistence, retries, corrections, reconciliation, tenant isolation, scoped retrieval. E2E: sign in, create project, upload, process, review, open finding, navigate evidence, correct value, observe updated findings, ask assistant (P1). Deterministic fixtures for automated tests; separate live AI evaluation commands.

## 19. Business value calculator (P1)
Inputs: monthly volume, manual review minutes, AI-assisted review minutes, hourly employee cost, monthly operating cost. Hours saved = volume × (manual − assisted)/60; gross capacity value = hours × hourly cost; net = gross − operating cost; annual = net × 12. Show review time reduction and assumptions. Handle zero/invalid inputs. Distinguish recovered capacity from cash savings; exclude implementation/training costs unless explicitly modeled.

## 20. Synthetic fixtures
Generate realistic PDFs: one contract, three approved change orders totaling $150,000, one pending change order, several invoices including $35,000 unsupported charge, one duplicate and one missing reference; explicit and conditional obligations. Ensure internally consistent amounts except deliberate anomalies. Include ground-truth JSON, expected findings, seed script and explanation. No real confidential documents. Seed data must be clearly labeled; live upload demo must actually process PDFs.

## 21. Configuration
Provide `.env.example` with DATABASE_URL, AUTH_SECRET, AUTH_URL, auth provider variables, OPENAI_API_KEY, AI_EXTRACTION_MODEL, AI_CHAT_MODEL, AI_EMBEDDING_MODEL, AI_EMBEDDING_DIMENSIONS, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, TRIGGER_SECRET_KEY, TRIGGER_PROJECT_REF, MAX_DOCUMENT_SIZE_MB=20, MAX_DOCUMENT_PAGES=100. Validate configuration; never commit secrets.

## 22. Implementation phases and acceptance
1. Foundation: Next.js, UI, auth, DB, membership and projects. User can create/access project.
2. Documents: R2 upload, library, PDF preview, Trigger.dev parsing. User uploads and observes status.
3. AI extraction: classification, schemas, persistence, evidence. Supported PDFs produce validated fields and page references.
4. Reconciliation: normalized records, deterministic rules, findings and overview. Detect planted $35,000 unsupported charge from uploaded files.
5. Human review: split viewer, corrections, audit, recalculation. Corrected values update findings.
6. Assistant (P1): chunking, embeddings, retrieval, streaming, read-only tools and citations. Grounded answers and abstention.
7. Obligations/value (P1): approval workflow, ROI calculator, dashboard metrics.
8. Evaluation/deployment: fixtures, automated checks, live evaluation where credentials available, documentation, demo deployment or fully configured local run.

## 23. Scope
P0: authentication, projects, PDF upload, asynchronous processing, classification, structured extraction, evidence, reconciliation, findings, human review, synthetic fixtures and critical tests. P1: RAG, obligations, evaluation reports, AI usage, ROI calculator, enhanced metrics. Basic evaluation of P0 remains required. P2/out of scope: billing, payments, mobile apps, advanced organization administration, full OCR, autonomous agents, ERP/accounting integrations, email automation, custom training, workflow builders, automatic invoice approval, real-time collaboration. Do not sacrifice P0 for P1.

## 24. Documentation and definition of done
Create README.md (setup, stack, env, migrations, R2, Trigger.dev, auth, commands, deployment, demo access); docs/ARCHITECTURE.md (data flow, modules, schema, AI pipeline, security, trade-offs); docs/IMPLEMENTATION_PLAN.md (tasks, progress, blockers); docs/AI_EVALUATION.md (method, actual results or explicit not-run status, failures, models); docs/DEMO_GUIDE.md (scenario, walkthrough, expected findings, questions, business value); docs/PRODUCTION_READINESS.md (security, limitations, privacy, scaling, integrations).
Done means documented runnable app, authenticated project creation, real asynchronous PDF processing, validated extraction and evidence, planted discrepancy detection, correction-driven recalculation, tested critical logic, synthetic dataset, polished accessible UI, actual evaluation results or clearly disclosed blockers, no undisclosed mocks. P1 assistant must be grounded if implemented. Run lint, type checks and tests after each phase; update plan and report verified results, limitations and remaining work. Choose simplest maintainable implementation when ambiguous and document significant decisions.

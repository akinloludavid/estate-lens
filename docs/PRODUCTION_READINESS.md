# Local POC boundaries

The current application deliberately stores all runtime data only in one local Node process. It is not production-ready and should not be deployed to serverless infrastructure or multiple workers.

- Process restarts discard projects, PDFs, extracted text, review decisions, audit history and queued work. There is no recovery or backup by design.
- Browser refreshes and other local tabs share the same server memory. This is not isolated browser-session storage.
- Runtime uploads never go to disk, Neon or R2. Existing disk data from the earlier implementation is ignored and left untouched.
- External AI is disabled unless explicitly enabled with `ENABLE_EXTERNAL_AI=true`. Enabling it sends extracted text to OpenAI. A pre-existing API key alone does not enable it.
- Local PDF parsing happens after upload responses in the same process. It is best-effort and is not a resource-isolated durable background job.
- Limits: 20 MB and 100 pages per document, 100 documents/project, 256 MB total PDF buffers and five processing attempts/document. Derived text, audit data and transient parsing copies consume additional memory.
- No authentication/memberships; a server-owned organization ID scopes data. Loopback clients share a POC reviewer identity. Access must remain local and synthetic-only.
- Complete type-specific extraction, comparable tax/retainage-basis overruns, malicious-PDF resource isolation, global usage controls and formal accessibility/security review remain unfinished.
- Cloud dependencies/schema scaffolding retained in the repository are inactive. There is no active Trigger task configuration or cloud upload path.

Production persistence, hosting, authentication, migrations and durable processing must be designed and verified separately if the user later requests them. All P1/P2 work remains deferred.

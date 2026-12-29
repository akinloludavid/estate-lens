# Local synthetic demo

1. Run `pnpm dev` and open http://127.0.0.1:3000. No credentials or worker are required.
2. Create a USD project. Reload the page: the project remains in the same server process's memory.
3. Download PDFs from Settings & setup and upload them to the project, or run `pnpm seed` while the app is running.
4. Observe automatic local processing. Open a document, view its PDF, switch to extracted text, and inspect the actual source content.
5. External AI is disabled. Classification remains unknown and extracted financial fields remain empty; the app says so. Do not claim live extraction accuracy or display expected figures as computed results.
6. Test searching, filtering, editing/archiving projects, PDF page/zoom controls and confirmed deletion.
7. Restart the app to discard the entire temporary workspace. Previously uploaded PDFs and projects are no longer available. Browser refresh alone does not clear them.

The nine core synthetic PDFs contain a $2,450,000 contract, $150,000 of approved changes and $185,000 of change-order invoices, including $35,000 against a pending change. Two extra files test duplicates/missing references. These are source facts and deterministic test expectations, not live AI results. The seed command never inserts extracted financial records.

A future explicit external-AI opt-in can exercise structured field/evidence review and correction-driven reconciliation. It is not required or enabled for this local-only demo. No assistant or obligations workflow is implemented.

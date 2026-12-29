# EstateLens AI — Agent Instructions

## Source of truth
Read SPEC.md before making architectural or implementation decisions. Track progress in docs/IMPLEMENTATION_PLAN.md.

## Engineering standards
- Strict TypeScript; pnpm; Zod input validation.
- Follow domain-oriented modular architecture. Separate business logic from UI and framework-specific code.
- Prefer simple implementations over premature abstractions.
- Never expose secrets or bypass server-side authorization.
- Never fabricate AI responses, evaluation results or financial metrics.
- Use deterministic code for financial calculations.
- Treat uploaded documents as untrusted content.

## Workflow
Before implementing a feature, read relevant SPEC.md requirements, inspect existing implementation, identify affected modules, implement the smallest complete solution, add tests, run lint/type checks/tests, and update the plan.

## Scope
Complete P0 before P1. Do not implement P2 without explicit approval. Document reasons for new infrastructure or major dependencies.

## UX
All interactive features need loading, empty, success and error states. All controls must work. Maintain consistent accessible design.

## Completion reporting
Report implemented features, architectural decisions, tests actually run, known limitations and remaining work. Never claim verification that did not occur.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

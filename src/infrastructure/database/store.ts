import { memory, organizationId } from "../memory/runtime";
import type { Project } from "../../modules/projects/schema";
import type { DocumentRecord } from "../../modules/documents/types";
export type Audit = {
  id: string;
  at: string;
  projectId: string;
  entityId: string;
  action: string;
  before: unknown;
  after: unknown;
  actor: string;
};
export type FindingReview = {
  status: "open" | "under_review" | "confirmed" | "dismissed" | "resolved";
  reason: string;
  at: string;
  signature?: string;
};
export type Workspace = {
  projects: Project[];
  documents: DocumentRecord[];
  audit: Audit[];
  findingReviews: Record<string, FindingReview>;
  cleanup: string[];
};
const empty = (): Workspace => ({
  projects: [],
  documents: [],
  audit: [],
  findingReviews: {},
  cleanup: [],
});
// Synchronous callbacks run atomically in the single local Node.js process.
// Clone on read/write so a failed mutation or a retained reference cannot change state.
export async function workspace<T>(
  callback: (state: Workspace) => T,
  write = false,
): Promise<T> {
  const runtime = memory();
  const id = organizationId();
  const draft = structuredClone(runtime.workspaces.get(id) ?? empty());
  const result = callback(draft);
  if (result instanceof Promise)
    throw new Error("Workspace mutations must be synchronous.");
  const output = structuredClone(result);
  if (write) runtime.workspaces.set(id, structuredClone(draft));
  return output;
}
export function audit(
  state: Workspace,
  projectId: string,
  entityId: string,
  action: string,
  before: unknown,
  after: unknown,
) {
  state.audit.push({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    projectId,
    entityId,
    action,
    before,
    after,
    actor: "POC reviewer",
  });
}

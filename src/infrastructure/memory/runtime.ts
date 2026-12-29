import type { Workspace } from "../database/store";
export type MemoryRuntime = {
  workspaces: Map<string, Workspace>;
  files: Map<string, Uint8Array>;
  queue: Promise<void>;
};
// One server-process singleton shared by route bundles and development reloads.
const globalMemory = globalThis as typeof globalThis & {
  __estateLensMemory?: MemoryRuntime;
};
export function memory(): MemoryRuntime {
  return (globalMemory.__estateLensMemory ??= {
    workspaces: new Map(),
    files: new Map(),
    queue: Promise.resolve(),
  });
}
export function organizationId() {
  return process.env.POC_ORGANIZATION_ID || "estate-lens-local";
}
export function resetMemory() {
  delete globalMemory.__estateLensMemory;
}

import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { workspace } from "../src/infrastructure/database/store";
import { resetMemory } from "../src/infrastructure/memory/runtime";
import {
  putLocal,
  readObject,
  objectSize,
} from "../src/infrastructure/storage";
import { projectSchema } from "../src/modules/projects/schema";
beforeEach(() => {
  resetMemory();
  vi.stubEnv("POC_ORGANIZATION_ID", "memory-test");
});
afterEach(() => {
  resetMemory();
  vi.unstubAllEnvs();
});
async function createProject() {
  const project = {
    ...projectSchema.parse({ name: "Temporary project" }),
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await workspace((s) => {
    s.projects.push(project);
  }, true);
  return project;
}
it("does not commit failed mutations or expose mutable references", async () => {
  await createProject();
  await expect(
    workspace((s) => {
      s.projects[0].name = "Failed";
      throw new Error("abort");
    }, true),
  ).rejects.toThrow("abort");
  const projects = await workspace((s) => s.projects);
  projects[0].name = "External mutation";
  await workspace((s) => {
    s.projects[0].name = "Uncommitted read";
  });
  expect(await workspace((s) => s.projects[0].name)).toBe("Temporary project");
});
it("copies PDF bytes, refuses overwrite and isolates organizations", async () => {
  const bytes = new TextEncoder().encode("%PDF-1.7 test");
  await putLocal("test/file.pdf", bytes);
  bytes[0] = 0;
  const read = await readObject("test/file.pdf");
  expect(read[0]).toBe(37);
  read[0] = 0;
  expect((await readObject("test/file.pdf"))[0]).toBe(37);
  await expect(putLocal("test/file.pdf", bytes)).rejects.toThrow(
    "already exists",
  );
  vi.stubEnv("POC_ORGANIZATION_ID", "another-organization");
  await expect(objectSize("test/file.pdf")).rejects.toThrow("not found");
});
it("loses projects and uploaded bytes when runtime memory is discarded", async () => {
  await createProject();
  await putLocal("test/file.pdf", new TextEncoder().encode("%PDF-1.7 test"));
  resetMemory();
  expect(await workspace((s) => s.projects)).toEqual([]);
  await expect(readObject("test/file.pdf")).rejects.toThrow(
    "no longer in memory",
  );
});

import { beforeAll, afterAll, describe, it, expect, vi } from "vitest";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { resetMemory } from "../src/infrastructure/memory/runtime";
import { objectSize } from "../src/infrastructure/storage";
import { workspace } from "../src/infrastructure/database/store";
import { POST as command } from "../src/app/api/workspace/route";
import { POST as presign } from "../src/app/api/uploads/presign/route";
import { PUT as upload } from "../src/app/api/uploads/local/route";
import { POST as complete } from "../src/app/api/uploads/complete/route";
import { processDocument } from "../src/modules/extraction/process";
import {
  projectSummary,
  currentFindingReviews,
} from "../src/modules/reconciliation/service";
vi.mock("next/server", () => ({ after: vi.fn() }));
let directory: string;
let fileKey: string;
let projectId: string;
let documentId: string;
function request(route: string, body: unknown) {
  return new Request(`http://localhost:3000${route}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify(body),
  });
}
async function mutate(body: unknown) {
  return command(request("/api/workspace", body));
}
beforeAll(async () => {
  resetMemory();
  directory = await mkdtemp(path.join(tmpdir(), "estate-lens-tests-"));
  vi.stubEnv("ESTATELENS_DATA_DIR", directory);
  vi.stubEnv("POC_ORGANIZATION_ID", "test-organization-a");
  vi.stubEnv("DATABASE_URL", "postgres://unused.invalid/db");
  vi.stubEnv("R2_BUCKET_NAME", "unused-cloud-bucket");
  vi.stubEnv("TRIGGER_SECRET_KEY", "unused-cloud-key");
  vi.stubEnv("OPENAI_API_KEY", "unused-ai-key");
  vi.stubEnv("ENABLE_EXTERNAL_AI", "false");
});
afterAll(async () => {
  resetMemory();
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});
describe("in-memory document review workflow", () => {
  it("creates a scoped project in server memory", async () => {
    const response = await mutate({
      action: "createProject",
      project: { name: "Integration Oakwood" },
    });
    expect(response.status).toBe(200);
    projectId = (await response.json()).id;
    expect(await workspace((s) => s.projects[0].name)).toBe(
      "Integration Oakwood",
    );
  });
  it("isolates organizations and rejects foreign project IDs", async () => {
    vi.stubEnv("POC_ORGANIZATION_ID", "test-organization-b");
    expect(await workspace((s) => s.projects)).toHaveLength(0);
    const response = await mutate({
      action: "updateProject",
      id: projectId,
      project: { name: "Unauthorized" },
    });
    expect(response.status).toBe(404);
    vi.stubEnv("POC_ORGANIZATION_ID", "test-organization-a");
  });
  it("uploads a real PDF and queues it once", async () => {
    const bytes = await readFile("public/fixtures/contract.pdf");
    const signed = await presign(
      request("/api/uploads/presign", {
        projectId,
        filename: "contract.pdf",
        size: bytes.length,
      }),
    );
    expect(signed.status).toBe(200);
    const result = await signed.json();
    documentId = result.id;
    fileKey = `${projectId}/${documentId}.pdf`;
    expect(result.url).toBe(`/api/uploads/local?id=${documentId}`);
    const uploaded = await upload(
      new Request(`http://localhost:3000${result.url}`, {
        method: "PUT",
        body: bytes,
      }),
    );
    expect(uploaded.status).toBe(200);
    for (let i = 0; i < 2; i++)
      expect(
        (await complete(request("/api/uploads/complete", { id: documentId })))
          .status,
      ).toBe(200);
    expect(await workspace((s) => s.documents.length)).toBe(1);
    expect(await workspace((s) => s.documents[0].status)).toBe("queued");
  });
  it("extracts PDF text locally without calling external AI even with credentials present", async () => {
    const network = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Network is not allowed."));
    await processDocument(documentId);
    expect(network).not.toHaveBeenCalled();
    network.mockRestore();
    const d = await workspace((s) => s.documents[0]);
    expect(d.pages[0]).toContain("2450000.00");
    expect(d.status).toBe("ready_for_review");
    expect(d.error).toBeNull();
    expect(d.explanation).toContain("External AI is disabled");
    expect(d.usage).toBeNull();
    expect(await readdir(directory)).toEqual([]);
    expect(d.fields).toHaveLength(0);
  });
  it("retries without duplicating the document", async () => {
    await workspace((s) => {
      s.documents[0].status = "failed";
      s.documents[0].error = "Synthetic retry test";
    }, true);
    expect(
      (await mutate({ action: "retryDocument", id: documentId })).status,
    ).toBe(200);
    await processDocument(documentId);
    expect(await workspace((s) => s.documents.length)).toBe(1);
    expect(await workspace((s) => s.documents[0].attempts)).toBe(2);
  });
  it("preserves original values and recalculates after a correction", async () => {
    // Deliberately injected deterministic test fields. This is not an AI evaluation.
    await workspace((s) => {
      const d = s.documents[0];
      d.status = "ready_for_review";
      d.type = "construction_contract";
      d.fields = [
        ["reference", "CON-001"],
        ["currency", "USD"],
        ["amount", "2450000.00"],
      ].map(([name, value]) => ({
        name,
        value,
        originalValue: value,
        reviewStatus: "pending",
        supported: true,
        evidence: [
          { page: 1, excerpt: name === "amount" ? "2450000.00" : value },
        ],
      }));
    }, true);
    expect(await workspace((s) => projectSummary(s, projectId).original)).toBe(
      245000000,
    );
    expect(
      (
        await mutate({
          action: "reviewField",
          id: documentId,
          name: "amount",
          value: "2500000.00",
          status: "corrected",
        })
      ).status,
    ).toBe(200);
    expect(await workspace((s) => projectSummary(s, projectId).original)).toBe(
      250000000,
    );
    expect(
      await workspace(
        (s) =>
          s.documents[0].fields.find((f) => f.name === "amount")?.originalValue,
      ),
    ).toBe("2450000.00");
    expect(
      await workspace((s) =>
        s.audit.some((a) => a.action === "Field amount corrected"),
      ),
    ).toBe(true);
  });
  it("rejects invalid money corrections and premature approvals", async () => {
    expect(
      (
        await mutate({
          action: "reviewField",
          id: documentId,
          name: "amount",
          value: "NaN",
          status: "corrected",
        })
      ).status,
    ).toBe(400);
    expect(
      (await mutate({ action: "approveDocument", id: documentId })).status,
    ).toBe(400);
  });
  it("reviews line corrections, requires dismissal reasons, and reopens changed findings", async () => {
    const invoiceId = crypto.randomUUID();
    await workspace((s) => {
      const source = s.documents[0];
      s.documents.push({
        ...source,
        id: invoiceId,
        filename: "deterministic-test-invoice.pdf",
        type: "contractor_invoice",
        fields: [
          ["reference", "INV-TEST"],
          ["contract_reference", "CON-001"],
          ["currency", "USD"],
          ["amount", "100.00"],
        ].map(([name, value]) => ({
          name,
          value,
          originalValue: value,
          reviewStatus: "approved",
          supported: true,
          evidence: [],
        })),
        lineItems: [
          {
            description: "Test change work",
            amount: "100.00",
            changeOrderReference: "CO-PENDING",
            workType: "change_order",
            evidence: [],
            reviewStatus: "pending",
          },
        ],
      });
    }, true);
    let finding = await workspace((s) =>
      projectSummary(s, projectId).findings.find((f) => f.impact !== null)!,
    );
    expect(finding.impact).toBe(10000);
    expect(
      (
        await mutate({
          action: "reviewFinding",
          projectId,
          key: finding.key,
          status: "dismissed",
          reason: "",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await mutate({
          action: "reviewFinding",
          projectId,
          key: finding.key,
          status: "dismissed",
          reason: "Deterministic test decision",
        })
      ).status,
    ).toBe(200);
    expect(
      await workspace((s) => Object.keys(currentFindingReviews(s)).length),
    ).toBe(1);
    expect(
      (
        await mutate({
          action: "reviewLine",
          id: invoiceId,
          index: 0,
          amount: "75.00",
          reference: "CO-PENDING",
          workType: "change_order",
          status: "corrected",
        })
      ).status,
    ).toBe(200);
    finding = await workspace((s) =>
      projectSummary(s, projectId).findings.find((f) => f.impact !== null)!,
    );
    expect(finding.impact).toBe(7500);
    expect(
      await workspace((s) => Object.keys(currentFindingReviews(s)).length),
    ).toBe(0);
    const duplicateId = crypto.randomUUID();
    await workspace((s) => {
      s.documents.push({
        ...s.documents.find((d) => d.id === invoiceId)!,
        id: duplicateId,
      });
    }, true);
    expect(await workspace((s) => projectSummary(s, projectId).invoiced)).toBe(
      20000,
    );
    expect(
      (
        await mutate({
          action: "markDuplicate",
          id: duplicateId,
          duplicateOf: invoiceId,
        })
      ).status,
    ).toBe(200);
    expect(await workspace((s) => projectSummary(s, projectId).invoiced)).toBe(
      10000,
    );
    await workspace((s) => {
      s.documents = s.documents.filter((d) => d.id === documentId);
    }, true);
  });
  it("deletes derived state and immediately frees PDF memory", async () => {
    expect(
      (await mutate({ action: "deleteDocument", id: documentId })).status,
    ).toBe(200);
    expect(await workspace((s) => s.documents)).toHaveLength(0);
    expect(await workspace((s) => s.cleanup.length)).toBe(0);
    await expect(objectSize(fileKey)).rejects.toThrow("Upload not found");
    expect(
      await workspace((s) => projectSummary(s, projectId).original),
    ).toBeNull();
  });
});

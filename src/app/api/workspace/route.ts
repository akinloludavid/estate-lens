import { scheduleProcessing } from "@/modules/extraction/schedule";
import { removeObject } from "@/infrastructure/storage";
import { z } from "zod";
import { workspace, audit } from "@/infrastructure/database/store";
import { projectSchema } from "@/modules/projects/schema";
import {
  projectSummary,
  currentFindingReviews,
} from "@/modules/reconciliation/service";
import { minor, findingSignature } from "@/modules/reconciliation/engine";
import { extractionSchema, verifyEvidence } from "@/modules/extraction/schema";
import { endpoint, json, RequestError } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return endpoint(request, async () =>
    Response.json(
      await workspace((state) => ({
        projects: state.projects,
        documents: state.documents.map((d) => ({
          ...d,
          storageKey: undefined,
          hash: undefined,
          lease: undefined,
        })),
        summaries: Object.fromEntries(
          state.projects.map((p) => [p.id, projectSummary(state, p.id)]),
        ),
        findingReviews: currentFindingReviews(state),
        audit: state.audit.slice(-50).reverse(),
        configuration: {
          database: "In memory (temporary)",
          storage: "In memory · local only",
          ai:
            process.env.ENABLE_EXTERNAL_AI === "true" &&
            Boolean(process.env.OPENAI_API_KEY),
          worker: "Built into the local app",
          mode: "Local, temporary workspace",
        },
      })),
      { headers: { "Cache-Control": "no-store" } },
    ),
  );
}
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("createProject"), project: projectSchema }),
  z.object({
    action: z.literal("updateProject"),
    id: z.uuid(),
    project: projectSchema,
  }),
  z.object({ action: z.literal("retryDocument"), id: z.uuid() }),
  z.object({ action: z.literal("deleteDocument"), id: z.uuid() }),
  z.object({
    action: z.literal("reviewField"),
    id: z.uuid(),
    name: z.string(),
    value: z.string().max(10000).nullable(),
    status: z.enum(["approved", "corrected", "rejected"]),
  }),
  z.object({
    action: z.literal("reviewLine"),
    id: z.uuid(),
    index: z.number().int().nonnegative(),
    amount: z.string().nullable(),
    reference: z.string().max(160).nullable(),
    workType: z.enum(["original", "change_order", "unknown"]),
    status: z.enum(["approved", "corrected", "rejected"]),
  }),
  z.object({
    action: z.literal("markDuplicate"),
    id: z.uuid(),
    duplicateOf: z.uuid().nullable(),
  }),
  z.object({ action: z.literal("approveDocument"), id: z.uuid() }),
  z.object({
    action: z.literal("changeType"),
    id: z.uuid(),
    type: extractionSchema.shape.type,
  }),
  z.object({
    action: z.literal("reviewFinding"),
    projectId: z.uuid(),
    key: z.string().max(1000),
    status: z.enum([
      "open",
      "under_review",
      "confirmed",
      "dismissed",
      "resolved",
    ]),
    reason: z.string().trim().max(2000),
  }),
]);
export async function POST(request: Request) {
  return endpoint(request, async () => {
    const input = command.parse(await json(request));
    const result = await workspace((state) => {
      const now = new Date().toISOString();
      if (input.action === "createProject") {
        const p = {
          ...input.project,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
        };
        state.projects.push(p);
        audit(state, p.id, p.id, "Project created", null, p);
        return { id: p.id };
      }
      if (input.action === "updateProject") {
        const p = state.projects.find((p) => p.id === input.id);
        if (!p) throw new RequestError("Project not found.", 404);
        const before = { ...p };
        Object.assign(p, input.project, { updatedAt: now });
        audit(state, p.id, p.id, "Project updated", before, p);
        return { id: p.id };
      }
      if (input.action === "reviewFinding") {
        const current = projectSummary(state, input.projectId).findings.find(
          (f) => f.key === input.key,
        );
        if (!current) throw new RequestError("Finding no longer exists.", 404);
        if (input.status === "dismissed" && !input.reason)
          throw new RequestError("A dismissal reason is required.");
        const key = `${input.projectId}:${input.key}`;
        const previous = state.findingReviews[key] ?? null;
        state.findingReviews[key] = {
          status: input.status,
          reason: input.reason,
          at: now,
          signature: findingSignature(current),
        };
        audit(
          state,
          input.projectId,
          input.key,
          "Finding reviewed",
          previous,
          state.findingReviews[key],
        );
        return { ok: true };
      }
      const doc = state.documents.find((d) => d.id === input.id);
      if (!doc) throw new RequestError("Document not found.", 404);
      if (input.action === "deleteDocument") {
        state.cleanup.push(doc.storageKey);
        state.documents = state.documents.filter((d) => d.id !== doc.id);
        for (const other of state.documents)
          if (other.duplicateOf === doc.id) other.duplicateOf = null;
        audit(
          state,
          doc.projectId,
          doc.id,
          "Document deleted",
          { filename: doc.filename },
          null,
        );
        return { ok: true };
      }
      if (
        ["processing", "extracting", "uploading", "queued"].includes(doc.status)
      )
        throw new RequestError("Wait for document processing to finish.");
      if (input.action === "markDuplicate") {
        const original = input.duplicateOf
          ? state.documents.find(
              (d) =>
                d.id === input.duplicateOf &&
                d.projectId === doc.projectId &&
                d.id !== doc.id &&
                !d.duplicateOf &&
                d.type === "contractor_invoice",
            )
          : null;
        if (input.duplicateOf && !original)
          throw new RequestError(
            "Choose a different original invoice in this project.",
          );
        if (doc.type !== "contractor_invoice")
          throw new RequestError("Only invoices can be marked as duplicates.");
        const before = doc.duplicateOf ?? null;
        doc.duplicateOf = input.duplicateOf;
        audit(
          state,
          doc.projectId,
          doc.id,
          "Duplicate designation changed",
          before,
          doc.duplicateOf,
        );
      }
      if (input.action === "reviewLine") {
        const line = doc.lineItems[input.index];
        if (!line) throw new RequestError("Line item not found.", 404);
        const before = { ...line };
        if (input.amount !== null) {
          try {
            minor(input.amount);
          } catch {
            throw new RequestError(
              "Line amount must be non-negative with at most two decimals.",
            );
          }
        }
        if (
          input.status === "approved" &&
          !verifyEvidence(line.evidence, doc.pages)
        )
          throw new RequestError(
            "Unsupported line evidence must be corrected or rejected.",
          );
        if (input.status !== "approved") {
          line.amount = input.status === "rejected" ? null : input.amount;
          line.changeOrderReference = input.reference;
          line.workType = input.workType;
        }
        line.reviewStatus = input.status;
        doc.status = "ready_for_review";
        audit(
          state,
          doc.projectId,
          doc.id,
          `Line ${input.index + 1} ${input.status}`,
          before,
          line,
        );
      }
      if (input.action === "retryDocument") {
        if (doc.status !== "failed" && doc.status !== "requires_ocr")
          throw new RequestError("Only failed documents can be retried.");
        doc.status = "queued";
        doc.error = null;
        doc.lease = null;
      }
      if (input.action === "changeType") {
        const before = doc.type;
        doc.type = input.type;
        doc.status = "ready_for_review";
        audit(
          state,
          doc.projectId,
          doc.id,
          "Classification corrected",
          before,
          input.type,
        );
      }
      if (input.action === "reviewField") {
        const f = doc.fields.find((f) => f.name === input.name);
        if (!f) throw new RequestError("Field not found.", 404);
        if (
          input.status === "approved" &&
          !verifyEvidence(f.evidence, doc.pages)
        )
          throw new RequestError(
            "Unsupported evidence cannot be approved. Correct or reject this field.",
          );
        if (input.status === "corrected" && input.value !== null) {
          if (["amount", "subtotal", "tax", "retainage"].includes(input.name)) {
            try {
              minor(input.value);
            } catch {
              throw new RequestError(
                "Use a non-negative amount with at most two decimals.",
              );
            }
          }
          if (input.name === "currency" && !/^[A-Z]{3}$/.test(input.value))
            throw new RequestError("Use a three-letter currency code.");
          if (
            input.name === "approval_status" &&
            !["approved", "pending", "rejected", "unknown"].includes(
              input.value,
            )
          )
            throw new RequestError(
              "Approval must be approved, pending, rejected or unknown.",
            );
        }
        const before = { ...f };
        f.value = input.status === "approved" ? f.value : input.value;
        f.reviewStatus = input.status;
        f.supported =
          input.status === "corrected" || verifyEvidence(f.evidence, doc.pages);
        doc.status = "ready_for_review";
        audit(
          state,
          doc.projectId,
          doc.id,
          `Field ${f.name} ${input.status}`,
          before,
          f,
        );
      }
      if (input.action === "approveDocument") {
        if (
          !doc.fields.length ||
          doc.type === "unknown" ||
          doc.fields.some((f) => f.reviewStatus === "pending") ||
          doc.lineItems.some(
            (l) => !l.reviewStatus || l.reviewStatus === "pending",
          )
        )
          throw new RequestError(
            "Review every field and line item and set a known document type before approving.",
          );
        doc.status = "reviewed";
        audit(state, doc.projectId, doc.id, "Document reviewed", null, {
          status: "reviewed",
        });
      }
      doc.updatedAt = now;
      return { ok: true };
    }, true);
    if (input.action === "retryDocument") scheduleProcessing();
    if (input.action === "deleteDocument") {
      const keys = await workspace((state) => state.cleanup);
      for (const key of keys) await removeObject(key);
      await workspace((state) => {
        state.cleanup = state.cleanup.filter((key) => !keys.includes(key));
      }, true);
    }
    return Response.json(result);
  });
}

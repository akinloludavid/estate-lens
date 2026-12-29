import type { Workspace } from "../../infrastructure/database/store";
import {
  minor,
  reconcile,
  findingSignature,
  type FinancialRecord,
} from "./engine";
export function currentFindingReviews(state: Workspace) {
  return Object.fromEntries(
    state.projects.flatMap((project) =>
      projectSummary(state, project.id).findings.flatMap((finding) => {
        const key = `${project.id}:${finding.key}`;
        const review = state.findingReviews[key];
        return review?.signature === findingSignature(finding)
          ? [[key, review]]
          : [];
      }),
    ),
  );
}
export function projectSummary(state: Workspace, projectId: string) {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) throw new Error("Project not found.");
  const records: FinancialRecord[] = state.documents
    .filter(
      (d) =>
        d.projectId === projectId &&
        !d.duplicateOf &&
        ["ready_for_review", "reviewed"].includes(d.status),
    )
    .map((d) => {
      const field = (name: string) => {
        const f = d.fields.find((f) => f.name === name);
        return f && f.reviewStatus !== "rejected" && f.supported
          ? f.value
          : null;
      };
      const amount = (v: string | null) => {
        try {
          return v === null ? null : minor(v);
        } catch {
          return null;
        }
      };
      return {
        id: d.id,
        type: d.type,
        reference: field("reference"),
        contractReference: field("contract_reference"),
        contractor: field("contractor"),
        currency: field("currency"),
        amount: amount(field("amount")),
        approval: field("approval_status"),
        date: field("date"),
        paymentTerms: field("payment_terms"),
        reviewed: d.status === "reviewed",
        lines: d.lineItems
          .filter((l) => l.reviewStatus !== "rejected")
          .map((l) => ({
            amount: amount(l.amount),
            reference: l.changeOrderReference,
            workType: l.workType,
          })),
      };
    });
  return reconcile(records, project.currency);
}

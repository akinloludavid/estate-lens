export function minor(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error("Use a non-negative amount with at most two decimals.");
  const [whole, fraction = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result))
    throw new Error("Amount exceeds safe calculation range.");
  return result;
}
export function sum(values: number[]): number {
  const n = values.reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(n))
    throw new Error("Total exceeds safe calculation range.");
  return n;
}
export type FinancialRecord = {
  id: string;
  type:
    "construction_contract" | "change_order" | "contractor_invoice" | "unknown";
  reference: string | null;
  contractReference: string | null;
  contractor: string | null;
  currency: string | null;
  amount: number | null;
  approval: string | null;
  date: string | null;
  reviewed: boolean;
  paymentTerms?: string | null;
  lines: {
    amount: number | null;
    reference: string | null;
    workType: "original" | "change_order" | "unknown";
  }[];
};
export type Finding = {
  key: string;
  rule: string;
  title: string;
  description: string;
  severity: "high" | "medium" | "low";
  impact: number | null;
  currency: string;
  documents: string[];
  provisional: boolean;
  action: string;
};
export type Summary = {
  original: number | null;
  approvedChanges: number;
  revised: number | null;
  invoiced: number;
  unsupported: number;
  findings: Finding[];
};
export function findingSignature(finding: Finding): string {
  return JSON.stringify([
    finding.description,
    finding.impact,
    finding.currency,
    finding.provisional,
    [...finding.documents].sort(),
  ]);
}
export function reconcile(
  records: FinancialRecord[],
  currency: string,
): Summary {
  const findings: Finding[] = [];
  const eligible = records.filter((r) => r.currency === currency);
  const add = (
    rule: string,
    title: string,
    description: string,
    docs: FinancialRecord[],
    impact: number | null = null,
    severity: Finding["severity"] = "medium",
  ) =>
    findings.push({
      key: `${rule}:${docs
        .map((d) => d.id)
        .sort()
        .join(":")}`,
      rule,
      title,
      description,
      severity,
      impact,
      currency,
      documents: docs.map((d) => d.id),
      provisional: docs.some((d) => !d.reviewed),
      action:
        "Review the source evidence and confirm the contract reference and approval.",
    });
  for (const r of records.filter((r) => r.currency !== currency))
    add(
      "currency",
      "Currency requires review",
      "Missing or different currency; excluded from project totals.",
      [r],
    );
  const contracts = eligible.filter((r) => r.type === "construction_contract");
  const contract = contracts.length === 1 ? contracts[0] : undefined;
  if (contracts.length > 1)
    add(
      "multiple-contracts",
      "Multiple contracts require review",
      "Combined contract totals are withheld until contracts can be reconciled separately.",
      contracts,
    );
  const changes = eligible.filter((r) => r.type === "change_order");
  const invoices = eligible.filter((r) => r.type === "contractor_invoice");
  const linkedChanges = changes.filter(
    (c) => contract?.reference && c.contractReference === contract.reference,
  );
  const approved = linkedChanges.filter((c) => c.approval === "approved");
  const original = contract?.amount ?? null;
  const ambiguousApproval = approved.some(
    (c) =>
      !c.reference ||
      c.amount === null ||
      approved.filter((other) => other.reference === c.reference).length > 1,
  );
  const approvedChanges = sum(
    approved
      .filter(
        (c) =>
          c.reference &&
          approved.filter((other) => other.reference === c.reference).length ===
            1,
      )
      .map((c) => c.amount ?? 0),
  );
  const revised =
    original === null || ambiguousApproval
      ? null
      : sum([original, approvedChanges]);
  if (ambiguousApproval)
    add(
      "approval-scope",
      "Approved change scope requires review",
      "Missing amounts/references or repeated change-order references prevent a reliable revised contract total. Ambiguous reference groups are excluded from approved-change totals.",
      approved,
    );
  for (const r of [...changes, ...invoices])
    if (
      !r.contractReference ||
      !contract?.reference ||
      r.contractReference !== contract.reference
    )
      add(
        "contract-reference",
        "Contract reference needs review",
        "The document cannot be linked unambiguously to the project contract.",
        [r],
      );
  for (const r of eligible)
    if (r.amount === null)
      add(
        "missing-amount",
        "Amount is missing",
        "Financial totals are incomplete until this amount is reviewed.",
        [r],
      );
  // Possible duplicates remain included until a human rejects/removes the duplicate document.
  const seen = new Map<string, FinancialRecord>();
  for (const i of invoices) {
    if (!i.reference || !i.contractor) continue;
    const key = [
      i.contractor.toLowerCase().trim(),
      i.reference.toLowerCase().trim(),
    ].join("|");
    const previous = seen.get(key);
    if (previous)
      add(
        "duplicate",
        "Possible duplicate invoice",
        "Matching contractor and invoice reference. Totals include both pending review; no invoice is automatically deleted.",
        [previous, i],
        null,
        "high",
      );
    else seen.set(key, i);
  }
  for (let i = 0; i < invoices.length; i++) {
    for (let j = i + 1; j < invoices.length; j++) {
      const a = invoices[i],
        b = invoices[j];
      if (
        a.reference === b.reference ||
        !a.contractor ||
        !a.date ||
        a.amount === null ||
        !a.contractReference
      )
        continue;
      if (
        a.contractor.toLowerCase().trim() ===
          b.contractor?.toLowerCase().trim() &&
        a.date === b.date &&
        a.amount === b.amount &&
        a.contractReference === b.contractReference
      ) {
        add(
          "possible-duplicate",
          "Invoices share matching payment details",
          "Contractor, contract, invoice date and amount match despite different invoice numbers. Review both sources; totals include both until a duplicate is designated.",
          [a, b],
          null,
          "high",
        );
      }
    }
  }
  let unsupported = 0;
  const billed = new Map<string, { amount: number; docs: FinancialRecord[] }>();
  for (const invoice of invoices)
    for (const line of invoice.lines) {
      if (
        !contract?.reference ||
        invoice.contractReference !== contract.reference
      )
        continue;
      if (line.workType === "original") continue;
      if (
        line.workType === "unknown" ||
        !line.reference ||
        line.amount === null
      ) {
        add(
          `ambiguous-line-${invoice.lines.indexOf(line)}`,
          "Invoice line needs review",
          "Work type, change order reference or line amount is ambiguous.",
          [invoice],
        );
        continue;
      }
      const bucketKey = JSON.stringify([
        invoice.contractReference ?? "",
        line.reference,
      ]);
      const bucket = billed.get(bucketKey) ?? { amount: 0, docs: [] };
      bucket.amount = sum([bucket.amount, line.amount]);
      if (!bucket.docs.some((d) => d.id === invoice.id))
        bucket.docs.push(invoice);
      billed.set(bucketKey, bucket);
    }
  for (const [reference, bucket] of billed) {
    const [contractRef, coRef] = JSON.parse(reference) as [string, string];
    const matches = approved.filter(
      (c) => c.reference === coRef && c.contractReference === contractRef,
    );
    if (
      matches.length > 1 ||
      (matches.length === 1 && matches[0].amount === null)
    ) {
      add(
        `ambiguous-approval-${reference}`,
        "Approved change amount requires review",
        "Multiple matching approvals or a missing approved amount prevent a reliable exposure calculation.",
        [...bucket.docs, ...matches],
      );
      continue;
    }
    const allowed = matches.length === 1 ? matches[0].amount : null;
    const excess = Math.max(0, bucket.amount - (allowed ?? 0));
    if (excess > 0) {
      unsupported = sum([unsupported, excess]);
      add(
        `change-billing-${reference}`,
        allowed === null
          ? "Change-order billing has no verified approval"
          : "Change-order billing exceeds approval",
        allowed === null
          ? `${coRef}: no uniquely matched approved change order.`
          : `${coRef}: cumulative billed amount exceeds the approved amount.`,
        [...bucket.docs, ...matches],
        excess,
        "high",
      );
    }
  }
  for (const invoice of invoices)
    if (
      contract?.paymentTerms &&
      invoice.contractReference === contract.reference &&
      invoice.paymentTerms &&
      invoice.paymentTerms.toLowerCase().trim() !==
        contract.paymentTerms.toLowerCase().trim()
    )
      add(
        "payment-terms",
        "Payment terms differ",
        "Invoice payment terms differ from the linked contract. Review the evidence before deciding which terms apply.",
        [contract, invoice],
      );
  const invoiced = sum(invoices.map((i) => i.amount ?? 0));
  const linkedInvoices = invoices.filter(
    (i) => contract?.reference && i.contractReference === contract.reference,
  );
  // Invoice totals may include tax or retainage. Do not claim a comparable-basis overrun.
  if (
    revised !== null &&
    sum(linkedInvoices.map((i) => i.amount ?? 0)) > revised
  )
    add(
      "contract-total",
      "Contract total requires comparison",
      "Invoice totals exceed the revised contract. Confirm matching tax and retainage bases before treating the difference as exposure.",
      linkedInvoices,
    );
  return {
    original,
    approvedChanges,
    revised,
    invoiced,
    unsupported,
    findings,
  };
}

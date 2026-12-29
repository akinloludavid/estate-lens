import { describe, it, expect } from "vitest";
import {
  minor,
  reconcile,
  type FinancialRecord,
} from "../src/modules/reconciliation/engine";
const record = (
  id: string,
  overrides: Partial<FinancialRecord>,
): FinancialRecord => ({
  id,
  type: "unknown",
  reference: null,
  contractReference: "CON-001",
  contractor: "Builder",
  currency: "USD",
  amount: null,
  approval: null,
  date: "2026-04-01",
  reviewed: false,
  lines: [],
  ...overrides,
});
const contract = record("contract", {
  type: "construction_contract",
  reference: "CON-001",
  amount: minor("2450000"),
});
const changes = [50000, 60000, 40000].map((v, i) =>
  record(`c${i}`, {
    type: "change_order",
    reference: `CO-${i + 1}`,
    amount: minor(String(v)),
    approval: "approved",
  }),
);
const invoices = [50000, 60000, 40000, 35000].map((v, i) =>
  record(`i${i}`, {
    type: "contractor_invoice",
    reference: `INV-${i + 1}`,
    amount: minor(String(v)),
    lines: [
      {
        amount: minor(String(v)),
        reference: `CO-${i + 1}`,
        workType: "change_order",
      },
    ],
  }),
);
describe("integer money", () => {
  it("parses exact cents", () => {
    expect(minor("0.29")).toBe(29);
    expect(minor("2450000")).toBe(245000000);
  });
  it.each(["-1", "NaN", "12.345", "1,000", "", "1e9", "999999999999999999"])(
    "rejects invalid amount %s",
    (v) => expect(() => minor(v)).toThrow(),
  );
});
describe("reconciliation", () => {
  it("derives the planted $35,000 from source records", () => {
    const s = reconcile(
      [
        contract,
        ...changes,
        record("pending", {
          type: "change_order",
          reference: "CO-4",
          amount: 3500000,
          approval: "pending",
        }),
        ...invoices,
      ],
      "USD",
    );
    expect(s.original).toBe(245000000);
    expect(s.approvedChanges).toBe(15000000);
    expect(s.revised).toBe(260000000);
    expect(s.invoiced).toBe(18500000);
    expect(s.unsupported).toBe(3500000);
    expect(s.findings.filter((f) => f.impact !== null)).toHaveLength(1);
  });
  it.each(["pending", "rejected", "unknown", null])(
    "does not count %s approval",
    (approval) => {
      expect(
        reconcile(
          [
            contract,
            record("change", {
              type: "change_order",
              reference: "CO-X",
              amount: 10000,
              approval,
            }),
          ],
          "USD",
        ).approvedChanges,
      ).toBe(0);
    },
  );
  it("aggregates cumulative change-order billing", () => {
    const extra = record("extra", {
      ...invoices[0],
      id: "extra",
      reference: "INV-X",
      amount: 100000,
      lines: [{ amount: 100000, reference: "CO-1", workType: "change_order" }],
    });
    const s = reconcile([contract, ...changes, invoices[0], extra], "USD");
    expect(s.unsupported).toBe(100000);
    expect(s.findings.filter((f) => f.impact !== null)).toHaveLength(1);
  });
  it("does not flag original work as change billing", () => {
    const i = record("invoice", {
      type: "contractor_invoice",
      amount: 100000,
      lines: [{ amount: 100000, reference: null, workType: "original" }],
    });
    expect(reconcile([contract, i], "USD").unsupported).toBe(0);
  });
  it("does not mix currencies", () => {
    const s = reconcile([contract, { ...invoices[0], currency: "EUR" }], "USD");
    expect(s.invoiced).toBe(0);
    expect(s.findings[0].rule).toBe("currency");
  });
  it("flags duplicates without deleting or silently excluding them", () => {
    const s = reconcile(
      [contract, invoices[0], { ...invoices[0], id: "duplicate" }],
      "USD",
    );
    expect(s.findings.some((f) => f.rule === "duplicate")).toBe(true);
    expect(s.invoiced).toBe(invoices[0].amount! * 2);
  });
  it("flags missing references", () => {
    expect(
      reconcile(
        [contract, { ...invoices[0], contractReference: null }],
        "USD",
      ).findings.some((f) => f.rule === "contract-reference"),
    ).toBe(true);
  });
  it("withholds original total for ambiguous multiple contracts", () => {
    expect(
      reconcile([contract, { ...contract, id: "other" }], "USD").original,
    ).toBeNull();
  });
  it("does not call an unknown tax basis a confirmed overrun", () => {
    const s = reconcile(
      [contract, { ...invoices[0], amount: 999999999 }],
      "USD",
    );
    expect(
      s.findings.find((f) => f.rule === "contract-total")?.impact,
    ).toBeNull();
  });
  it("generates stable finding identities", () => {
    const records = [contract, ...changes, ...invoices];
    expect(reconcile(records, "USD").findings.map((f) => f.key)).toEqual(
      reconcile([...records].reverse(), "USD").findings.map((f) => f.key),
    );
  });
  it("withholds ambiguous line financial exposure", () => {
    const s = reconcile(
      [
        contract,
        {
          ...invoices[0],
          lines: [{ amount: 5000, reference: null, workType: "unknown" }],
        },
      ],
      "USD",
    );
    expect(s.unsupported).toBe(0);
    expect(s.findings.some((f) => f.rule.startsWith("ambiguous"))).toBe(true);
  });
});

describe("ambiguous financial scope", () => {
  it("does not quantify exposure on an unmatched contract", () => {
    expect(
      reconcile([contract, { ...invoices[0], contractReference: null }], "USD")
        .unsupported,
    ).toBe(0);
  });
  it("withholds revised totals for duplicate approved references", () => {
    const s = reconcile(
      [
        contract,
        changes[0],
        { ...changes[0], id: "repeated-change" },
        invoices[0],
      ],
      "USD",
    );
    expect(s.revised).toBeNull();
    expect(s.unsupported).toBe(0);
    expect(s.findings.some((f) => f.rule === "approval-scope")).toBe(true);
  });
  it("detects matching invoice details even with different numbers", () => {
    const s = reconcile(
      [
        contract,
        invoices[0],
        { ...invoices[0], id: "possible", reference: "DIFFERENT" },
      ],
      "USD",
    );
    expect(s.findings.some((f) => f.rule === "possible-duplicate")).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import { projectSchema } from "../src/modules/projects/schema";
import {
  verifyEvidence,
  extractionSchema,
} from "../src/modules/extraction/schema";
import { validatePdf } from "../src/modules/documents/validation";
import { guard } from "../src/lib/http";
describe("validation", () => {
  it("accepts valid projects and rejects reverse dates", () => {
    expect(projectSchema.parse({ name: "Oakwood" }).currency).toBe("USD");
    expect(
      projectSchema.safeParse({
        name: "Oakwood",
        startDate: "2026-12-01",
        completionDate: "2026-01-01",
      }).success,
    ).toBe(false);
  });
  it("rejects invalid ISO dates", () =>
    expect(
      projectSchema.safeParse({ name: "Oakwood", startDate: "2026-02-31" })
        .success,
    ).toBe(false));
  it("matches evidence only on the cited page", () => {
    expect(
      verifyEvidence(
        [{ page: 1, excerpt: "Contract  amount: 100" }],
        ["Contract amount: 100"],
      ),
    ).toBe(true);
    expect(
      verifyEvidence(
        [{ page: 2, excerpt: "Contract amount: 100" }],
        ["Contract amount: 100"],
      ),
    ).toBe(false);
    expect(verifyEvidence([], ["anything"])).toBe(false);
  });
  it("rejects fabricated evidence excerpts", () =>
    expect(
      verifyEvidence([{ page: 1, excerpt: "Approved" }], ["Pending approval"]),
    ).toBe(false));
  it("rejects unsupported classification", () =>
    expect(
      extractionSchema.safeParse({
        type: "lease",
        explanation: "",
        fields: [],
        lineItems: [],
      }).success,
    ).toBe(false));
  it("validates PDF signatures", () => {
    expect(() =>
      validatePdf(new TextEncoder().encode("%PDF-1.7\n")),
    ).not.toThrow();
    expect(() => validatePdf(new TextEncoder().encode("not a PDF"))).toThrow();
  });
  it("allows hosted requests and blocks cross-origin requests", () => {
    expect(() =>
      guard(new Request("https://example.com/api/workspace")),
    ).not.toThrow();
    expect(() =>
      guard(
        new Request("http://localhost:3000/api/workspace", {
          headers: { origin: "https://evil.example" },
        }),
      ),
    ).toThrow();
    expect(() =>
      guard(new Request("http://localhost:3000/api/workspace")),
    ).not.toThrow();
  });
});

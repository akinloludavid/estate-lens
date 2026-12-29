import { z } from "zod";
export const evidenceSchema = z.object({
  page: z.number().int().positive(),
  excerpt: z.string().min(1).max(2000),
});
export const fieldSchema = z.object({
  name: z.string().min(1).max(80),
  value: z.string().max(10000).nullable(),
  evidence: z.array(evidenceSchema).max(10),
});
export const extractionSchema = z.object({
  type: z.enum([
    "construction_contract",
    "change_order",
    "contractor_invoice",
    "unknown",
  ]),
  explanation: z.string().max(2000),
  fields: z.array(fieldSchema).max(80),
  lineItems: z
    .array(
      z.object({
        description: z.string(),
        amount: z
          .string()
          .regex(/^\d+(\.\d{1,2})?$/)
          .nullable(),
        changeOrderReference: z.string().nullable(),
        workType: z.enum(["original", "change_order", "unknown"]),
        evidence: z.array(evidenceSchema),
      }),
    )
    .max(500),
});
export type Extraction = z.infer<typeof extractionSchema>;
export type ReviewedField = z.infer<typeof fieldSchema> & {
  originalValue: string | null;
  reviewStatus: "pending" | "approved" | "corrected" | "rejected";
  supported: boolean;
};
export function verifyEvidence(
  evidence: z.infer<typeof evidenceSchema>[],
  pages: string[],
) {
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
  return (
    evidence.length > 0 &&
    evidence.every(
      (e) =>
        Boolean(pages[e.page - 1]) &&
        normalize(pages[e.page - 1]).includes(normalize(e.excerpt)),
    )
  );
}

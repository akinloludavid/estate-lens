import type { Extraction, ReviewedField } from "../extraction/schema";
export type DocumentRecord = {
  id: string;
  projectId: string;
  filename: string;
  storageKey: string;
  size: number;
  hash: string;
  status:
    | "uploading"
    | "queued"
    | "processing"
    | "extracting"
    | "ready_for_review"
    | "reviewed"
    | "requires_ocr"
    | "failed";
  type: Extraction["type"];
  createdAt: string;
  updatedAt: string;
  error: string | null;
  attempts: number;
  lease: string | null;
  pages: string[];
  fields: ReviewedField[];
  lineItems: Array<
    Extraction["lineItems"][number] & {
      reviewStatus?: "pending" | "approved" | "corrected" | "rejected";
      original?: Extraction["lineItems"][number];
    }
  >;
  explanation: string;
  duplicateOf?: string | null;
  usage: {
    inputTokens: number;
    outputTokens: number;
    model: string;
    durationMs: number;
  } | null;
};

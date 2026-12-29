import { scheduleProcessing } from "@/modules/extraction/schedule";
import { z } from "zod";
import { createHash } from "node:crypto";
import { workspace, audit } from "@/infrastructure/database/store";
import { readObject, objectSize } from "@/infrastructure/storage";
import { validatePdf, maxBytes } from "@/modules/documents/validation";
import { endpoint, json, RequestError } from "@/lib/http";

export async function POST(request: Request) {
  return endpoint(request, async () => {
    const { id } = z.object({ id: z.uuid() }).parse(await json(request));
    const doc = await workspace((s) => s.documents.find((d) => d.id === id));
    if (!doc) throw new RequestError("Upload not found.", 404);
    if (doc.status !== "uploading") return Response.json({ ok: true });
    const size = await objectSize(doc.storageKey);
    if (size !== doc.size || size > maxBytes())
      throw new RequestError("Uploaded object size is invalid.");
    const bytes = await readObject(doc.storageKey);
    try {
      validatePdf(bytes);
    } catch (e) {
      throw new RequestError((e as Error).message);
    }
    const hash = createHash("sha256").update(bytes).digest("hex");
    await workspace((s) => {
      const current = s.documents.find((d) => d.id === id);
      if (!current || current.status !== "uploading") return;
      current.status = "queued";
      current.hash = hash;
      current.updatedAt = new Date().toISOString();
      audit(s, doc.projectId, id, "Document uploaded", null, {
        filename: doc.filename,
      });
    }, true);
    scheduleProcessing();
    return Response.json({ ok: true });
  });
}

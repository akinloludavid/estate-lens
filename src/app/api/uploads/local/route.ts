import { workspace } from "@/infrastructure/database/store";
import { putLocal } from "@/infrastructure/storage";
import { validatePdf, maxBytes } from "@/modules/documents/validation";
import { endpoint, RequestError } from "@/lib/http";
export async function PUT(request: Request) {
  return endpoint(request, async () => {
    const id = new URL(request.url).searchParams.get("id");
    const doc = await workspace((s) => s.documents.find((d) => d.id === id));
    if (!doc || doc.status !== "uploading")
      throw new RequestError("Upload not found.", 404);
    if (Number(request.headers.get("content-length") || 0) > maxBytes())
      throw new RequestError("Upload too large.", 413);
    const reader = request.body?.getReader();
    if (!reader) throw new RequestError("Empty upload.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes()) {
        await reader.cancel();
        throw new RequestError("Upload too large.", 413);
      }
      chunks.push(value);
    }
    const bytes = Buffer.concat(chunks);
    try {
      validatePdf(bytes);
    } catch (e) {
      throw new RequestError((e as Error).message);
    }
    if (bytes.length !== doc.size)
      throw new RequestError("File size does not match the upload request.");
    await putLocal(doc.storageKey, bytes);
    return Response.json({ ok: true });
  });
}

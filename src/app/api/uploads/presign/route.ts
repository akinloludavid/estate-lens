import { z } from "zod";
import { workspace } from "@/infrastructure/database/store";
import { maxBytes } from "@/modules/documents/validation";
import { endpoint, json, RequestError } from "@/lib/http";
const inputSchema = z.object({
  projectId: z.uuid(),
  filename: z
    .string()
    .min(1)
    .max(200)
    .regex(/\.pdf$/i),
  size: z.number().int().positive(),
});
export async function POST(request: Request) {
  return endpoint(request, async () => {
    const input = inputSchema.parse(await json(request));
    if (input.size > maxBytes())
      throw new RequestError("PDF exceeds the configured size limit.", 413);
    const id = crypto.randomUUID();
    const key = `${input.projectId}/${id}.pdf`;
    const now = new Date().toISOString();
    await workspace((s) => {
      const p = s.projects.find((p) => p.id === input.projectId);
      if (!p) throw new RequestError("Project not found.", 404);
      if (p.status === "archived")
        throw new RequestError("Restore the project before uploading.");
      if (s.documents.filter((d) => d.projectId === p.id).length >= 100)
        throw new RequestError("POC project limit of 100 documents reached.");
      s.documents.push({
        id,
        projectId: p.id,
        filename: input.filename,
        storageKey: key,
        size: input.size,
        hash: "",
        status: "uploading",
        type: "unknown",
        createdAt: now,
        updatedAt: now,
        error: null,
        attempts: 0,
        lease: null,
        pages: [],
        fields: [],
        lineItems: [],
        explanation: "",
        usage: null,
      });
    }, true);
    const url = `/api/uploads/local?id=${id}`;
    return Response.json({ id, url });
  });
}

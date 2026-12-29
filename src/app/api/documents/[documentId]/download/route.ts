import { workspace } from "@/infrastructure/database/store";
import { readObject } from "@/infrastructure/storage";
import { endpoint, RequestError } from "@/lib/http";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ documentId: string }> },
) {
  return endpoint(request, async () => {
    const { documentId } = await params;
    const doc = await workspace((s) =>
      s.documents.find((d) => d.id === documentId),
    );
    if (!doc) throw new RequestError("Document not found.", 404);
    const bytes = await readObject(doc.storageKey);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="document.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'",
      },
    });
  });
}

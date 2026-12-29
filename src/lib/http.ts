import { ZodError } from "zod";
export class RequestError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function guard(request: Request) {
  const internalUrl = new URL(request.url);
  const url = new URL(
    `${internalUrl.protocol}//${request.headers.get("host") || internalUrl.host}`,
  );
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!local)
    throw new RequestError(
      "This temporary workspace is local-only. Open it on localhost.",
      403,
    );
  const expectedOrigin = process.env.POC_APP_ORIGIN || url.origin;
  const origin = request.headers.get("origin");
  if (origin && origin !== expectedOrigin)
    throw new RequestError("Cross-origin requests are not allowed.", 403);
  if (request.headers.get("sec-fetch-site") === "cross-site")
    throw new RequestError("Cross-site requests are not allowed.", 403);
}
export async function endpoint(request: Request, run: () => Promise<Response>) {
  try {
    guard(request);
    return await run();
  } catch (error) {
    if (error instanceof RequestError)
      return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ZodError)
      return Response.json(
        { error: error.issues.map((i) => i.message).join(" ") },
        { status: 400 },
      );
    return Response.json(
      {
        error:
          "The operation could not be completed. Check the server configuration and try again.",
      },
      { status: 500 },
    );
  }
}
export async function json(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 100_000)
    throw new RequestError("Request is too large.", 413);
  const text = await request.text();
  if (text.length > 100_000)
    throw new RequestError("Request is too large.", 413);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new RequestError("Invalid JSON.");
  }
}

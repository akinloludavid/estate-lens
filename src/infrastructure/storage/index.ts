import { memory, organizationId } from "../memory/runtime";
import { RequestError } from "../../lib/http";
function fileKey(key: string) {
  if (!/^[a-zA-Z0-9/-]+\.pdf$/.test(key) || key.includes(".."))
    throw new RequestError("Invalid storage key.");
  return `${organizationId()}:${key}`;
}
export async function putLocal(key: string, bytes: Uint8Array) {
  const files = memory().files;
  const id = fileKey(key);
  if (files.has(id)) throw new RequestError("This upload already exists.", 409);
  const used = Array.from(files.values()).reduce(
    (total, file) => total + file.byteLength,
    0,
  );
  if (used + bytes.byteLength > 256 * 1024 * 1024)
    throw new RequestError(
      "The 256 MB in-memory upload limit is reached. Delete documents or restart the app.",
      413,
    );
  files.set(id, new Uint8Array(bytes));
}
export async function readObject(key: string) {
  const file = memory().files.get(fileKey(key));
  if (!file)
    throw new RequestError(
      "The file is no longer in memory. Upload it again after a server restart.",
      404,
    );
  return new Uint8Array(file);
}
export async function objectSize(key: string) {
  const file = memory().files.get(fileKey(key));
  if (!file) throw new RequestError("Upload not found in memory.", 404);
  return file.byteLength;
}
export async function removeObject(key: string) {
  memory().files.delete(fileKey(key));
}

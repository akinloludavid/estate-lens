export function maxBytes() {
  const n = Number(process.env.MAX_DOCUMENT_SIZE_MB || 20);
  if (!Number.isFinite(n) || n <= 0 || n > 20)
    throw new Error("MAX_DOCUMENT_SIZE_MB must be between 0 and 20.");
  return Math.floor(n * 1024 * 1024);
}
export function validatePdf(bytes: Uint8Array) {
  if (bytes.length > maxBytes())
    throw new Error("PDF exceeds the upload size limit.");
  if (
    bytes.length < 8 ||
    new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-"
  )
    throw new Error("The file does not have a valid PDF signature.");
}

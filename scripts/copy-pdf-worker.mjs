import { createRequire } from "node:module";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
const require = createRequire(import.meta.url);
const pdfRequire = createRequire(require.resolve("react-pdf"));
const worker = join(
  dirname(pdfRequire.resolve("pdfjs-dist/package.json")),
  "build/pdf.worker.min.mjs",
);
mkdirSync("public", { recursive: true });
copyFileSync(worker, "public/pdf.worker.min.mjs");

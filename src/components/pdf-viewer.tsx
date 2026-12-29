"use client";
import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Minus, Plus } from "lucide-react";
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
export default function PdfViewer({
  id,
  page,
  setPage,
}: {
  id: string;
  page: number;
  setPage: (n: number) => void;
}) {
  const [total, setTotal] = useState(0);
  const [width, setWidth] = useState(530);
  return (
    <>
      <div className="pdf-toolbar">
        <button
          className="secondary compact"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} / {total || "—"}
        </span>
        <button
          className="secondary compact"
          disabled={page >= total}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
        <button
          className="icon-button"
          aria-label="Zoom out"
          disabled={width <= 250}
          onClick={() => setWidth(width - 70)}
        >
          <Minus size={15} />
        </button>
        <button
          className="icon-button"
          aria-label="Zoom in"
          disabled={width >= 1100}
          onClick={() => setWidth(width + 70)}
        >
          <Plus size={15} />
        </button>
      </div>
      <div className="pdf-canvas">
        <Document
          file={`/api/documents/${id}/download`}
          onLoadSuccess={({ numPages }) => setTotal(numPages)}
          loading={<p role="status">Loading source PDF…</p>}
          error={
            <p role="alert">
              The PDF could not be loaded. Check the upload or use extracted
              text.
            </p>
          }
        >
          <Page
            pageNumber={Math.min(page, total || page)}
            width={width}
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        </Document>
      </div>
    </>
  );
}

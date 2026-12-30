export default function UtilityToolbar({ onOpen }) {
  return (
    <section className="utility-bar" aria-label="PDF tools">
      <div className="utility-label">
        <strong>PDF tools</strong>
        <span>Convert &amp; organize</span>
      </div>
      <button
        type="button"
        id="imageToPdf"
        onClick={() => onOpen("image")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m3 17 5-5 4 4 4-5 5 5" />
        </svg>
        <span className="tool-copy">
          <strong>Image to PDF</strong>
          <small>JPG, PNG, WebP</small>
        </span>
      </button>
      <button
        type="button"
        id="mergePdfs"
        onClick={() => onOpen("merge")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        >
          <rect x="7" y="7" width="13" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12" />
          <path d="M10 12h7M10 16h7" />
        </svg>
        <span className="tool-copy">
          <strong>Merge PDFs</strong>
          <small>Combine files</small>
        </span>
      </button>
      <button
        type="button"
        id="smartScan"
        onClick={() => onOpen("scan")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M3 12h18M8 8h8M8 16h8" />
        </svg>
        <span className="tool-copy">
          <strong>Smart Scan</strong>
          <small>Scan &amp; enhance</small>
        </span>
      </button>
      <button
        type="button"
        id="docxToPdf"
        onClick={() => onOpen("word")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M6 3h9l4 4v14H6zM14 3v5h5m-10 4 1.5 5L12 14l1.5 3 1.5-5" />
        </svg>
        <span className="tool-copy">
          <strong>Word to PDF</strong>
          <small>DOCX converter</small>
        </span>
      </button>
      <button
        type="button"
        id="pdfToJpg"
        onClick={() => onOpen("jpg")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8" cy="9" r="1.5" />
          <path d="m3 17 5-5 4 4 4-5 5 5" />
        </svg>
        <span className="tool-copy">
          <strong>PDF to JPG</strong>
          <small>Export images</small>
        </span>
      </button>
      <button
        type="button"
        id="splitPdf"
        onClick={() => onOpen("split")}
        className="tool utility-button"
      >
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="3" y="4" width="7" height="16" rx="1" />
          <rect x="14" y="4" width="7" height="16" rx="1" />
          <path d="M12 2v20" strokeDasharray="2 3" />
        </svg>
        <span className="tool-copy">
          <strong>Split PDF</strong>
          <small>Extract pages</small>
        </span>
      </button>
    </section>
  );
}

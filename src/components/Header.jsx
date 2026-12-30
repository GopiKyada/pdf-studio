export default function Header() {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M6 3h8l4 4v14H6z" />
            <path d="M14 3v5h5M9 13h6M9 17h6" />
          </svg>
        </span>
        <div>
          PDF<span className="brand-accent"> Studio</span>
          <small>Document workspace</small>
        </div>
      </div>
      <div className="current-file">
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
        >
          <path d="M6 3h8l4 4v14H6zM14 3v5h5" />
        </svg>
        <span id="filename">Sample document.pdf</span>
        <span id="fileState" className="file-state">
          Sample
        </span>
      </div>
      <div className="top-actions">
        <input type="file" id="file" accept="application/pdf,.pdf" hidden />
        <button id="upload" className="btn secondary">
          <span>＋</span> Import PDF
        </button>
        <button id="download" className="btn primary">
          <svg
            className="icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
          </svg>{" "}
          Download PDF
        </button>
      </div>
    </header>
  );
}

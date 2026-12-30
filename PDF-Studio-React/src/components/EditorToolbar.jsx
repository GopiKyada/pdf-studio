export default function EditorToolbar() {
  return (
    <section className="toolbar">
      <div className="tools">
        <button id="selectMode" className="tool active">
          <span className="tool-icon">T</span> Edit text
        </button>
        <button id="addMode" className="tool">
          <span className="tool-icon">＋</span> Add text
        </button>
        <span className="sep"></span>
        <button id="undo" className="tool" title="Undo last edit" disabled>
          ↶ <span>Undo</span>
        </button>
        <button id="redo" className="tool" title="Redo last edit" disabled>
          ↷ <span>Redo</span>
        </button>
      </div>
      <div className="zoomtools">
        <button id="zoomOut" className="square" aria-label="Zoom out">
          −
        </button>
        <span id="zoomLabel">100%</span>
        <button id="zoomIn" className="square" aria-label="Zoom in">
          +
        </button>
        <button id="fit" className="tool fit">
          Fit page
        </button>
      </div>
      <div className="private">
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>{" "}
        On-device editing
      </div>
    </section>
  );
}

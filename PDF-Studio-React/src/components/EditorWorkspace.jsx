export default function EditorWorkspace() {
  return (
    <main className="workspace">
      <aside className="pages">
        <div className="side-heading">
          <h2>Page previews</h2>
          <span id="pageCount" className="count">
            —
          </span>
        </div>
        <div id="pageList" className="page-list"></div>
        <div className="pages-foot">
          <span className="tiny-icon">ⓘ</span> Your PDFs stay on your device.
        </div>
      </aside>
      <section className="document">
        <div id="notice" role="status" className="notice">
          Click any highlighted text on the page to edit it.
        </div>
        <div id="stage" className="stage">
          <div id="paper" className="paper">
            <canvas id="canvas"></canvas>
            <div id="overlays" className="overlays"></div>
          </div>
        </div>
        <div className="page-nav">
          <button id="prev" className="square" aria-label="Previous page">
            ‹
          </button>
          <span id="pageLabel">Page —</span>
          <button id="next" className="square" aria-label="Next page">
            ›
          </button>
        </div>
      </section>
      <aside className="inspector">
        <div className="side-heading">
          <h2>Text editor</h2>
          <span id="modeTag" className="tag">
            Edit
          </span>
        </div>
        <div className="panel-content">
          <div id="emptyEditor">
            <div className="select-illustration">
              <span>T</span>
              <i></i>
            </div>
            <h3>Select a text area</h3>
            <p>
              Click existing text on the PDF to replace it, or choose Add text
              to insert something new.
            </p>
          </div>
          <div id="editor" hidden>
            <label htmlFor="original">Original text</label>
            <div id="original" className="original"></div>
            <label htmlFor="replace">Replacement text</label>
            <textarea
              id="replace"
              rows="4"
              placeholder="Enter new text"
            ></textarea>
            <div id="originalAppearance" className="appearance" hidden>
              <div className="appearance-title">
                <span className="lock">◉</span> Preserve original appearance
              </div>
              <div id="detectedFont" className="detected-font"></div>
              <div className="appearance-meta">
                <span id="detectedSize"></span>
                <span id="detectedColor"></span>
                <span id="detectedSwatch"></span>
              </div>
              <p id="fontStatus"></p>
              <input type="file" id="fontFile" accept=".ttf,.otf" hidden />
              <button id="fontUpload" className="link-button">
                Load matching font file
              </button>
              <p id="fontError" className="font-error" role="alert" hidden></p>
            </div>
            <div id="manualAppearance">
              <div className="row-fields">
                <div>
                  <label htmlFor="font">Font</label>
                  <select id="font">
                    <option value="Arial">Sans serif</option>
                    <option value="Times New Roman">Serif</option>
                    <option value="Courier New">Monospace</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="size">Size (pt)</label>
                  <input
                    type="number"
                    id="size"
                    defaultValue="12"
                    min="4"
                    max="150"
                    step=".5"
                  />
                </div>
              </div>
              <div className="row-fields">
                <div>
                  <label htmlFor="color">Text color</label>
                  <input type="color" id="color" defaultValue="#222222" />
                </div>
                <div>
                  <label htmlFor="bg">Cover color</label>
                  <input type="color" id="bg" defaultValue="#ffffff" />
                </div>
              </div>
              <label className="check">
                <input type="checkbox" id="bold" /> Bold text
              </label>
            </div>
            <div className="edit-actions">
              <button id="apply" className="btn primary">
                Apply changes
              </button>
              <button id="cancel" className="btn secondary">
                Cancel
              </button>
            </div>
            <button id="remove" className="link-button" hidden>
              Revert this change
            </button>
          </div>
          <div className="section-divider"></div>
          <div className="find-head">
            <h3>Find text</h3>
            <span id="matchCount"></span>
          </div>
          <input type="search" id="search" placeholder="Search current page" />
          <div id="results" className="results"></div>
          <div className="section-divider"></div>
          <div className="find-head">
            <h3>Changes</h3>
            <span id="changeCount">0</span>
          </div>
          <div id="changes" className="changes">
            <p>No changes yet.</p>
          </div>
        </div>
        <div className="inspector-foot">
          Edited pages are flattened on export. Other pages retain their
          original PDF content.
        </div>
      </aside>
    </main>
  );
}

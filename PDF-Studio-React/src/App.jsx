import { memo, useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import EditorToolbar from "./components/EditorToolbar.jsx";
import EditorWorkspace from "./components/EditorWorkspace.jsx";
import UtilityToolbar from "./components/UtilityToolbar.jsx";
import ToolsDialog from "./components/ToolsDialog.jsx";
import Dashboard, { toolPages } from "./components/Dashboard.jsx";
import { mountEditor } from "./lib/editor-engine.mjs";

function readRoute() {
  const path = window.location.hash.replace(/^#\/?/, "");
  return toolPages.find(tool => tool.path === path)?.mode || "home";
}

function navigate(mode) {
  const path = toolPages.find(tool => tool.mode === mode)?.path;
  window.location.hash = "/" + (path || "");
}

// Keep the editor mounted once visited so switching tools does not lose its
// document or changes. Recalculate the canvas size when it becomes visible.
const Editor = memo(function Editor({ active, onOpen, importFile }) {
  const root = useRef(null);
  const lastImport = useRef(importFile);
  useEffect(() => mountEditor(root.current, lastImport.current), []);
  useEffect(() => {
    if (!active) return;
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    return () => cancelAnimationFrame(frame);
  }, [active]);
  useEffect(() => {
    if (active && importFile && importFile !== lastImport.current) {
      lastImport.current = importFile;
      window.dispatchEvent(new CustomEvent("pdfstudio:import", { detail: importFile }));
    }
  }, [active, importFile]);

  return (
    <div className="editor-route" hidden={!active}>
      <div className="app-shell" ref={root}>
        <nav className="editor-dashboard-nav">
          <a href="#/">← All tools</a>
        </nav>
        <Header />
        <EditorToolbar />
        <UtilityToolbar onOpen={onOpen} />
        <EditorWorkspace />
        <div id="dropHint" hidden>Drop your PDF here</div>
        <div id="toast" role="status" hidden />
      </div>
    </div>
  );
});

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [editorVisited, setEditorVisited] = useState(route === "editor");
  const [importFile, setImportFile] = useState(null);

  useEffect(() => {
    const changeRoute = () => {
      const next = readRoute();
      if (next === "editor") setEditorVisited(true);
      setRoute(next);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", changeRoute);
    return () => window.removeEventListener("hashchange", changeRoute);
  }, []);

  const openTool = useCallback(mode => navigate(mode), []);
  const importResult = useCallback(file => {
    setImportFile(file);
    setEditorVisited(true);
    navigate("editor");
  }, []);
  const selectedTool = toolPages.find(tool => tool.mode === route);

  useEffect(() => {
    document.title = route === "home" ? "PDF Studio — All tools" : selectedTool.title + " | PDF Studio";
  }, [route, selectedTool]);

  return (
    <>
      {(editorVisited || route === "editor") && (
        <Editor active={route === "editor"} onOpen={openTool} importFile={importFile} />
      )}
      {route !== "editor" && (
        <div className="dashboard-shell">
          <header className="dashboard-header">
            <a href="#/" className="dashboard-brand">PDF Studio</a>
            {route !== "home" && <a href="#/" className="dashboard-back">← All tools</a>}
          </header>
          {route === "home" ? <Dashboard /> : (
            <main className="studio-tool-page">
              <ToolsDialog key={route} mode={route} onClose={() => navigate("home")} onImport={importResult} />
            </main>
          )}
        </div>
      )}
    </>
  );
}

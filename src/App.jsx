import { memo, useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import EditorToolbar from "./components/EditorToolbar.jsx";
import EditorWorkspace from "./components/EditorWorkspace.jsx";
import UtilityToolbar from "./components/UtilityToolbar.jsx";
import ToolsDialog from "./components/ToolsDialog.jsx";
import { mountEditor } from "./lib/editor-engine.mjs";

// Keep the canvas subtree stable while React renders conversion dialogs.
// The PDF renderer updates its canvas and selection overlays directly.
const Editor = memo(function Editor({ onOpen }) {
  const root = useRef(null);
  useEffect(() => mountEditor(root.current), []);
  return (
    <div className="app-shell" ref={root}>
      <Header />
      <EditorToolbar />
      <UtilityToolbar onOpen={onOpen} />
      <EditorWorkspace />
      <div id="dropHint" hidden>
        Drop your PDF here
      </div>
      <div id="toast" role="status" hidden />
    </div>
  );
});

export default function App() {
  const [tool, setTool] = useState(null);
  return (
    <>
      <Editor onOpen={setTool} />
      {tool && (
        <ToolsDialog key={tool} mode={tool} onClose={() => setTool(null)} />
      )}
    </>
  );
}

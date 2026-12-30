export const toolPages = [
  { mode: "editor", path: "edit-pdf", title: "Edit PDF", description: "Replace text, add text and preserve original appearance.", icon: "T", color: "#6c50d8", tint: "#eee9ff" },
  { mode: "image", path: "image-to-pdf", title: "Image to PDF", description: "Convert your JPG, PNG and WebP images into a PDF.", icon: "▧", color: "#8b42be", tint: "#f5eafb" },
  { mode: "merge", path: "merge-pdf", title: "Merge PDFs", description: "Combine multiple PDF files into a single document.", icon: "▤", color: "#c05a20", tint: "#fff0e5" },
  { mode: "scan", path: "smart-scan", title: "Smart Scan", description: "Capture and enhance document photos.", icon: "▦", color: "#087c76", tint: "#dff6f3" },
  { mode: "word", path: "word-to-pdf", title: "Word to PDF", description: "Convert DOCX documents to PDF.", icon: "W", color: "#255fcb", tint: "#e8f0ff" },
  { mode: "jpg", path: "pdf-to-jpg", title: "PDF to JPG", description: "Export PDF pages as high-quality JPG images.", icon: "▨", color: "#b94a68", tint: "#fce7ed" },
  { mode: "split", path: "split-pdf", title: "Split PDF", description: "Extract selected pages or separate a PDF.", icon: "◫", color: "#6650cf", tint: "#eee9ff" },
];

export default function Dashboard() {
  return (
    <main className="studio-dashboard">
      <div className="dash-heading">
        <h1>PDF Studio</h1>
        <p>Choose a tool to edit, convert or organize your documents.</p>
      </div>
      <section className="dashboard-grid" aria-label="Document tools">
        {toolPages.map(tool => (
          <a key={tool.mode} href={"#/" + tool.path} className="dashboard-card">
            <span className="dashboard-icon" style={{ color: tool.color, background: tool.tint }} aria-hidden="true">{tool.icon}</span>
            <h2>{tool.title}</h2>
            <p>{tool.description}</p>
            <span className="dashboard-open">Open tool <span aria-hidden="true">→</span></span>
          </a>
        ))}
      </section>
      <p className="dashboard-privacy">Your documents stay on your device.</p>
    </main>
  );
}

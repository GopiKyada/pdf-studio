import { readZip } from "./zip-utils.mjs";
const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const get = (node, name) =>
  node?.getAttributeNS(W, name) ?? node?.getAttribute("w:" + name);
const child = (node, name) =>
  [...(node?.children || [])].find(
    (n) => n.namespaceURI === W && n.localName === name,
  );
const all = (node, name) => [...(node?.getElementsByTagNameNS(W, name) || [])];
const val = (node, name) => get(child(node, name), "val");
const number = (v, f) =>
  v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))
    ? Number(v)
    : f;
const on = (n) => n && !["0", "false", "off"].includes(get(n, "val"));
function xml(s) {
  const doc = new DOMParser().parseFromString(s, "application/xml");
  if (doc.querySelector("parsererror"))
    throw new Error("Invalid Word document XML.");
  return doc;
}
function fontStyle(rpr, base = {}) {
  const f = child(rpr, "rFonts"),
    color = val(rpr, "color"),
    sz = val(rpr, "sz"),
    out = { ...base };
  if (f)
    out.family =
      get(f, "ascii") || get(f, "hAnsi") || get(f, "cs") || out.family;
  if (sz) out.size = Math.max(4, Math.min(96, number(sz, 22) / 2));
  if (child(rpr, "b")) out.bold = !!on(child(rpr, "b"));
  if (child(rpr, "i")) out.italic = !!on(child(rpr, "i"));
  if (child(rpr, "u")) out.underline = val(rpr, "u") !== "none";
  if (color && /^[0-9a-f]{6}$/i.test(color)) out.color = "#" + color;
  return out;
}
function plain(node) {
  return all(node, "t")
    .map((t) => t.textContent)
    .join("");
}
function normalPath(target) {
  const p = [];
  for (const seg of ("word/" + target).split("/")) {
    if (seg === "..") p.pop();
    else if (seg && seg !== ".") p.push(seg);
  }
  return p.join("/");
}
export async function docxToPdf(lib, file, progress = () => {}) {
  progress("Reading Word document…");
  const zip = readZip(await file.arrayBuffer());
  if (!zip.has("word/document.xml"))
    throw new Error("This file is not a valid .docx document.");
  const doc = xml(await zip.text("word/document.xml")),
    body = all(doc, "body")[0];
  if (!body) throw new Error("Document body is missing.");
  const styles = new Map();
  let defaults = {
    family: "Calibri",
    size: 11,
    color: "#222222",
    bold: false,
    italic: false,
  };
  if (zip.has("word/styles.xml")) {
    const st = xml(await zip.text("word/styles.xml"));
    const def = all(st, "rPrDefault")[0];
    defaults = fontStyle(child(def, "rPr"), defaults);
    for (const style of all(st, "style"))
      styles.set(get(style, "styleId"), style);
  }
  function resolveStyle(id, visited = new Set()) {
    if (!id || visited.has(id)) return defaults;
    visited.add(id);
    const n = styles.get(id);
    if (!n) return defaults;
    return fontStyle(child(n, "rPr"), resolveStyle(val(n, "basedOn"), visited));
  }
  const rels = new Map();
  if (zip.has("word/_rels/document.xml.rels")) {
    const r = xml(await zip.text("word/_rels/document.xml.rels"));
    for (const n of r.getElementsByTagName("*"))
      if (
        n.localName === "Relationship" &&
        n.getAttribute("TargetMode") !== "External"
      ) {
        const target = n.getAttribute("Target");
        rels.set(
          n.getAttribute("Id"),
          target?.startsWith("/") ? target.slice(1) : normalPath(target || ""),
        );
      }
  }
  const sect = all(body, "sectPr").at(-1),
    pg = child(sect, "pgSz"),
    m = child(sect, "pgMar");
  const width = Math.min(1200, Math.max(200, number(get(pg, "w"), 11906) / 20)),
    height = Math.min(1500, Math.max(200, number(get(pg, "h"), 16838) / 20));
  const L = Math.min(width * 0.25, number(get(m, "left"), 1440) / 20),
    RR = Math.min(width * 0.25, number(get(m, "right"), 1440) / 20),
    T = Math.min(height * 0.25, number(get(m, "top"), 1440) / 20),
    B = Math.min(height * 0.25, number(get(m, "bottom"), 1440) / 20),
    contentWidth = width - L - RR,
    bottom = height - B;
  const output = await lib.PDFDocument.create(),
    scale = 2.5;
  let canvas,
    ctx,
    y,
    pageNumber = 0,
    dirty = false;
  function newPage() {
    canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = "alphabetic";
    y = T;
    dirty = false;
  }
  async function flush() {
    if (++pageNumber > 250)
      throw new Error("Document exceeds 250 rendered pages.");
    progress("Rendering Word page " + pageNumber + "…");
    const blob = await new Promise((res, rej) =>
      canvas.toBlob(
        (b) => (b ? res(b) : rej(new Error("Could not render Word page."))),
        "image/png",
      ),
    );
    const img = await output.embedPng(new Uint8Array(await blob.arrayBuffer()));
    output
      .addPage([width, height])
      .drawImage(img, { x: 0, y: 0, width, height });
    canvas.width = canvas.height = 1;
    newPage();
  }
  async function ensure(h) {
    if (y + h > bottom && dirty) await flush();
  }
  function cssFont(s) {
    const safe = (s.family || "Arial").replace(/["\\]/g, "");
    return (
      (s.italic ? "italic " : "") +
      (s.bold ? "bold " : "") +
      s.size +
      'px "' +
      safe +
      '", Arial, sans-serif'
    );
  }
  function stringWidth(s, text) {
    ctx.font = cssFont(s);
    return ctx.measureText(text).width;
  }
  function drawRun(run, x, baseline) {
    ctx.font = cssFont(run.style);
    ctx.fillStyle = run.style.color;
    ctx.fillText(run.text, x, baseline);
    if (run.style.underline) {
      ctx.fillRect(x, baseline + 2, run.width, 0.7);
    }
  }
  function wrapRuns(runs, maxWidth) {
    const lines = [];
    let line = [],
      lineWidth = 0,
      lineHeight = 0;
    const push = () => {
      lines.push({
        runs: line,
        width: lineWidth,
        height: Math.max(defaults.size, lineHeight) * 1.32,
      });
      line = [];
      lineWidth = 0;
      lineHeight = 0;
    };
    for (const r of runs) {
      for (const token of r.text.split(/(\n|\s+)/).filter(Boolean)) {
        if (token === "\n") {
          push();
          continue;
        }
        let t = token.replace(/\t/g, "    "),
          w = stringWidth(r.style, t);
        if (!line.length && !t.trim()) continue;
        if (line.length && lineWidth + w > maxWidth) {
          push();
          if (!t.trim()) continue;
        }
        if (w > maxWidth) {
          for (const ch of [...t]) {
            const cw = stringWidth(r.style, ch);
            if (line.length && lineWidth + cw > maxWidth) push();
            line.push({ text: ch, style: r.style, width: cw });
            lineWidth += cw;
            lineHeight = Math.max(lineHeight, r.style.size);
          }
        } else {
          line.push({ text: t, style: r.style, width: w });
          lineWidth += w;
          lineHeight = Math.max(lineHeight, r.style.size);
        }
      }
    }
    if (line.length || !lines.length) push();
    return lines;
  }
  function paraRuns(p) {
    const pp = child(p, "pPr"),
      id = val(pp, "pStyle"),
      base = resolveStyle(id),
      heading = id?.match(/^Heading(\d)/i);
    let s = heading
      ? {
          ...base,
          size: Math.max(base.size, Math.max(13, 22 - Number(heading[1]) * 2)),
          bold: true,
        }
      : base;
    s = fontStyle(child(pp, "rPr"), s);
    const arr = [];
    if (child(pp, "numPr")) arr.push({ text: "• ", style: s });
    for (const run of all(p, "r")) {
      const runPr = child(run, "rPr"),
        rs = val(runPr, "rStyle");
      const rstyle = fontStyle(runPr, rs ? { ...s, ...resolveStyle(rs) } : s);
      let t = "";
      for (const n of run.children) {
        if (n.namespaceURI !== W) continue;
        if (n.localName === "t") t += n.textContent;
        else if (n.localName === "tab") t += "    ";
        else if (n.localName === "br" && get(n, "type") !== "page") t += "\n";
        else if (n.localName === "cr") t += "\n";
      }
      if (t) arr.push({ text: t, style: rstyle });
    }
    return {
      runs: arr,
      align: val(pp, "jc") || "left",
      before: number(get(child(pp, "spacing"), "before"), 0) / 20,
      after: number(get(child(pp, "spacing"), "after"), 90) / 20,
      indent: Math.max(0, number(get(child(pp, "ind"), "left"), 0) / 20),
      breakBefore: !!on(child(pp, "pageBreakBefore")),
      breakAfter: all(p, "br").some((n) => get(n, "type") === "page"),
    };
  }
  async function drawParagraph(p) {
    const info = paraRuns(p);
    if (info.breakBefore && dirty) await flush();
    y += Math.min(info.before, 48);
    const max = Math.max(40, contentWidth - info.indent);
    const lines = wrapRuns(info.runs, max);
    for (const line of lines) {
      await ensure(line.height);
      let x =
          L +
          info.indent +
          (info.align === "center"
            ? (max - line.width) / 2
            : info.align === "right"
              ? max - line.width
              : 0),
        baseline = y + line.height * 0.79;
      for (const r of line.runs) {
        drawRun(r, x, baseline);
        x += r.width;
      }
      y += line.height;
      dirty = true;
    }
    // Render embedded raster images within the paragraph; external links are never fetched.
    for (const drawing of all(p, "drawing")) {
      for (const blip of [...drawing.getElementsByTagName("*")].filter(
        (n) => n.localName === "blip",
      )) {
        const id =
            blip.getAttributeNS(R, "embed") || blip.getAttribute("r:embed"),
          path = rels.get(id);
        if (!path || !zip.has(path)) continue;
        try {
          const bytes = await zip.bytes(path),
            bm = await createImageBitmap(new Blob([bytes]));
          try {
            const extent = [...drawing.getElementsByTagName("*")].find(
              (n) => n.localName === "extent" && n.getAttribute("cx"),
            );
            let w = Math.min(
                contentWidth,
                number(extent?.getAttribute("cx"), bm.width * 9525) / 12700,
              ),
              h = (w * bm.height) / bm.width;
            if (h > bottom - T) {
              w *= (bottom - T) / h;
              h = bottom - T;
            }
            await ensure(h);
            ctx.drawImage(
              bm,
              L + (info.align === "center" ? (contentWidth - w) / 2 : 0),
              y,
              w,
              h,
            );
            y += h + 5;
            dirty = true;
          } finally {
            bm.close();
          }
        } catch {
          throw new Error(
            "An embedded image could not be converted. Try saving the Word file with PNG or JPG images.",
          );
        }
      }
    }
    y += Math.min(info.after, 48);
    if (info.breakAfter && dirty) await flush();
  }
  async function drawTable(table) {
    for (const row of [...table.children].filter((n) => n.localName === "tr")) {
      const cells = [...row.children].filter((n) => n.localName === "tc");
      if (!cells.length) continue;
      const cw = contentWidth / cells.length,
        inner = Math.max(15, cw - 10),
        cols = cells.map((cell) =>
          [...cell.children]
            .filter((n) => n.localName === "p")
            .flatMap((p) => wrapRuns(paraRuns(p).runs, inner)),
        );
      const count = Math.max(1, ...cols.map((c) => c.length));
      let lineIndex = 0;
      while (lineIndex < count) {
        const h = Math.max(15, ...cols.map((c) => c[lineIndex]?.height || 15));
        await ensure(h + 8);
        cols.forEach((lines, j) => {
          const x = L + j * cw;
          ctx.strokeStyle = "#a6a6a6";
          ctx.lineWidth = 0.45;
          ctx.strokeRect(x, y, cw, h + 6);
          let px = x + 5;
          const line = lines[lineIndex];
          if (line)
            for (const r of line.runs) {
              drawRun(r, px, y + 3 + h * 0.79);
              px += r.width;
            }
        });
        y += h + 6;
        dirty = true;
        lineIndex++;
      }
    }
    y += 8;
  }
  newPage();
  async function walk(container) {
    for (const node of container.children) {
      if (node.namespaceURI !== W) continue;
      if (node.localName === "p") await drawParagraph(node);
      else if (node.localName === "tbl") await drawTable(node);
      else if (["sdt", "sdtContent", "customXml"].includes(node.localName))
        await walk(node);
    }
  }
  await walk(body);
  if (dirty || output.getPageCount() === 0) await flush();
  output.setTitle(file.name.replace(/\.docx$/i, ""));
  return output.save();
}

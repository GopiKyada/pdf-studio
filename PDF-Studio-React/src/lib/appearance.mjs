// Capture rendered PDF font/color properties rather than guessing from a generic dropdown.
function cssQuote(name) {
  return '"' + String(name).replace(/["\\]/g, "\\$&") + '"';
}
export function captureText(ctx, ratio) {
  const records = [];
  for (const method of ["fillText", "strokeText"]) {
    const native = ctx[method].bind(ctx);
    ctx[method] = function (text, x, y, ...rest) {
      const m = ctx.getTransform(),
        weight = Math.hypot(m.a, m.b);
      const px = (m.a * x + m.c * y + m.e) / ratio,
        py = (m.b * x + m.d * y + m.f) / ratio;
      if (
        records.length < 150000 &&
        typeof ctx[method === "fillText" ? "fillStyle" : "strokeStyle"] ===
          "string"
      )
        records.push({
          x: px,
          y: py,
          w: (ctx.measureText(text).width * weight) / ratio,
          css: ctx.font,
          color: ctx[method === "fillText" ? "fillStyle" : "strokeStyle"],
          method,
        });
      return native(text, x, y, ...rest);
    };
  }
  return records;
}
function rgbHex(s) {
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s))
    return "#" + [...s.slice(1)].map((x) => x + x).join("");
  const nums = String(s).match(/[\d.]+/g);
  return nums?.length >= 3
    ? "#" +
        nums
          .slice(0, 3)
          .map((x) =>
            Math.max(0, Math.min(255, Math.round(+x)))
              .toString(16)
              .padStart(2, "0"),
          )
          .join("")
    : "#202020";
}
function sampleColors(ctx, x, y, w, h, ratio) {
  try {
    const left = Math.max(0, Math.floor((x - 0.5) * ratio)),
      top = Math.max(0, Math.floor((y - 0.5) * ratio)),
      width = Math.min(
        ctx.canvas.width - left,
        Math.max(1, Math.ceil((w + 1) * ratio)),
      ),
      height = Math.min(
        ctx.canvas.height - top,
        Math.max(1, Math.ceil((h + 1) * ratio)),
      );
    if (width <= 0 || height <= 0) return { bg: "#ffffff", color: "#202020" };
    const d = ctx.getImageData(left, top, width, height).data;
    const counts = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const sorted = [...counts].sort((a, b) => b[1] - a[1]),
      bg = sorted[0][0];
    const delta = (k) =>
      Math.hypot(
        (k >> 16) - (bg >> 16),
        ((k >> 8) & 255) - ((bg >> 8) & 255),
        (k & 255) - (bg & 255),
      );
    const fg =
      sorted
        .filter(([k]) => delta(k) > 30)
        .sort((a, b) => b[1] * delta(b[0]) - a[1] * delta(a[0]))[0]?.[0] ??
      0x202020;
    return {
      bg: "#" + bg.toString(16).padStart(6, "0"),
      color: "#" + fg.toString(16).padStart(6, "0"),
    };
  } catch {
    return { bg: "#ffffff", color: "#202020" };
  }
}
export function buildFontInfo(font, glyphs = []) {
  if (!font) return null;
  const map = new Map();
  for (const g of glyphs)
    if (g?.unicode && g.fontChar && (g.isInFont || font.missingFile))
      map.set(g.unicode, g.fontChar);
  // PDF.js retains the complete Unicode-to-glyph mapping, including unused glyphs, when available.
  const toUnicode = font.toUnicode,
    chars = font.toFontChar;
  if (chars) {
    for (const [code, value] of Object.entries(chars)) {
      if (typeof value !== "number" && typeof value !== "string") continue;
      const uni =
        toUnicode?._map?.[code] ??
        (toUnicode?.firstChar !== undefined
          ? String.fromCodePoint(+code)
          : undefined);
      if (typeof uni !== "string" || !uni) continue;
      const ch =
        typeof value === "number" ? String.fromCodePoint(value) : value;
      if (ch) map.set(uni, ch);
    }
  }
  const name = (font.name || "Original PDF font").replace(/^[A-Z]{6}\+/, "");
  const embedded =
    !!font.data &&
    !font.missingFile &&
    !font.disableFontFace &&
    !font.isType3Font;
  const family =
    font.systemFontInfo?.css ||
    [
      cssQuote(font.loadedName || "sans-serif"),
      font.fallbackName || "sans-serif",
    ].join(", ");
  return {
    name,
    embedded,
    system: !!font.missingFile,
    unsupported: !!font.disableFontFace || !!font.isType3Font,
    family,
    weight: font.black ? "900" : font.bold ? "bold" : "normal",
    italic: !!font.italic,
    map,
  };
}
export async function collectFonts(page, OPS) {
  const op = await page.getOperatorList(),
    group = new Map();
  let current = null;
  const stack = [];
  for (let i = 0; i < op.fnArray.length; i++) {
    const f = op.fnArray[i],
      a = op.argsArray[i];
    if (f === OPS.save) stack.push(current);
    else if (f === OPS.restore) current = stack.pop() ?? current;
    else if (f === OPS.setFont) {
      current = a[0];
      if (!group.has(current)) group.set(current, []);
    } else if (f === OPS.showText && current && Array.isArray(a?.[0])) {
      const g = group.get(current);
      if (g) for (const x of a[0]) if (typeof x === "object" && x) g.push(x);
    }
  }
  const result = new Map();
  for (const [id, glyphs] of group) {
    try {
      result.set(id, buildFontInfo(page.commonObjs.get(id), glyphs));
    } catch {}
  }
  return result;
}
export function identifyAppearance(
  ctx,
  records,
  info,
  it,
  x,
  y,
  baseline,
  w,
  h,
  size,
  ratio,
) {
  const colors = sampleColors(ctx, x, y, w, h, ratio);
  // Match glyph render operations by page-space baseline and horizontal span.
  const candidates = records.filter(
    (r) =>
      Math.abs(r.y - baseline) < Math.max(1.5, size * 0.13) &&
      r.x >= x - 2 &&
      r.x < x + w + 1,
  );
  const tally = new Map();
  for (const r of candidates) {
    const k = r.css + "|" + r.color;
    let c = tally.get(k) || { count: 0, r };
    c.count++;
    tally.set(k, c);
  }
  const observed = [...tally.values()].sort((a, b) => b.count - a.count)[0]?.r;
  let family = info?.family,
    weight = info?.weight || "normal",
    italic = info?.italic || false;
  if (observed) {
    const m = observed.css.match(/^(.*?)\s*([\d.]+)px\s+(.+)$/);
    if (m) {
      family = m[3];
      weight = m[1].match(/\b(bold|[1-9]00)\b/)?.[1] || "normal";
      italic = /italic|oblique/.test(m[1]);
    }
  }
  const color = observed ? rgbHex(observed.color) : colors.color;
  return {
    ...info,
    fontName: info?.name || "Unknown original font",
    family,
    weight,
    italic,
    color,
    bg: colors.bg,
    observed: !!observed,
  };
}
export function encodeOriginal(appearance, text) {
  if (!appearance || appearance.unsupported || !appearance.family)
    return {
      missing: [...new Set([...text.replace(/\s/g, "")])],
      encoded: null,
    };
  // For PDF fallback fonts, PDF.js draws Unicode or the mappings used by its system font.
  const lines = text.split("\n"),
    missing = new Set(),
    encoded = lines.map((line) =>
      [...line]
        .map((ch) => {
          if (appearance.map?.has(ch)) return appearance.map.get(ch);
          if (ch === " ") return " ";
          if (appearance.system) {
            return ch;
          }
          if (ch === " " && appearance.map?.has("\u00a0"))
            return appearance.map.get("\u00a0");
          missing.add(ch);
          return "";
        })
        .join(""),
    );
  return { missing: [...missing], encoded: missing.size ? null : encoded };
}
export function canvasFont(appearance, size) {
  return (
    (appearance.italic ? "italic " : "") +
    (appearance.weight || "normal") +
    " " +
    size +
    "px " +
    appearance.family
  );
}

// Verify that a user-supplied TrueType/OpenType font actually contains the new characters.
export function fontCoverage(buffer) {
  const v = new DataView(buffer),
    count = v.getUint16(4),
    tables = [];
  for (let i = 0; i < count; i++) {
    const p = 12 + i * 16;
    if (v.getUint32(p) === 0x636d6170) {
      const off = v.getUint32(p + 8),
        n = v.getUint16(off + 2);
      for (let j = 0; j < n; j++) {
        const t = off + 4 + j * 8,
          platform = v.getUint16(t),
          encoding = v.getUint16(t + 2),
          base = off + v.getUint32(t + 4),
          format = v.getUint16(base);
        if (
          (platform === 0 ||
            (platform === 3 && (encoding === 1 || encoding === 10))) &&
          (format === 4 || format === 12)
        )
          tables.push({ base, format });
      }
    }
  }
  if (!tables.length) throw new Error("No Unicode character map was found.");
  return function has(ch) {
    const cp = ch.codePointAt(0);
    for (const { base, format } of tables) {
      if (format === 12) {
        let lo = 0,
          hi = v.getUint32(base + 12) - 1;
        while (lo <= hi) {
          const i = (lo + hi) >> 1,
            p = base + 16 + i * 12,
            start = v.getUint32(p),
            end = v.getUint32(p + 4);
          if (cp < start) hi = i - 1;
          else if (cp > end) lo = i + 1;
          else {
            if (v.getUint32(p + 8) + cp - start !== 0) return true;
            break;
          }
        }
      } else if (cp <= 65535) {
        const n = v.getUint16(base + 6) / 2,
          end = base + 14,
          start = end + n * 2 + 2,
          delta = start + n * 2,
          range = delta + n * 2;
        for (let i = 0; i < n; i++) {
          const last = v.getUint16(end + i * 2);
          if (cp > last) continue;
          const first = v.getUint16(start + i * 2);
          if (cp < first) break;
          const d = v.getInt16(delta + i * 2),
            r = v.getUint16(range + i * 2);
          if (!r) {
            if (((cp + d) & 65535) !== 0) return true;
          } else {
            const pos = range + i * 2 + r + (cp - first) * 2;
            if (pos + 2 <= v.byteLength) {
              const g = v.getUint16(pos);
              if (g && ((g + d) & 65535) !== 0) return true;
            }
          }
          break;
        }
      }
    }
    return false;
  };
}

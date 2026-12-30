// ZIP32 reader/writer for DOCX input and multi-file downloads. Stored output is ideal for pre-compressed PDFs/JPEGs.
const enc = new TextEncoder(),
  dec = new TextDecoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function makeZip(files) {
  let offset = 0,
    centralSize = 0;
  const locals = [],
    centrals = [];
  if (files.length > 65535) throw new Error("Too many output files.");
  for (const f of files) {
    const name = enc.encode(f.name),
      data = f.bytes instanceof Uint8Array ? f.bytes : new Uint8Array(f.bytes);
    if (
      name.length > 65535 ||
      data.length > 0xffffffff ||
      offset + data.length > 0xffffffff
    )
      throw new Error("ZIP is too large.");
    const crc = crc32(data),
      l = new Uint8Array(30 + name.length),
      lv = new DataView(l.buffer),
      c = new Uint8Array(46 + name.length),
      cv = new DataView(c.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x800, true);
    lv.setUint16(12, 33, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    l.set(name, 30);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x800, true);
    cv.setUint16(14, 33, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    c.set(name, 46);
    locals.push(l, data);
    centrals.push(c);
    offset += l.length + data.length;
    centralSize += c.length;
  }
  if (offset + centralSize > 0xffffffff) throw new Error("ZIP is too large.");
  const end = new Uint8Array(22),
    v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, files.length, true);
  v.setUint16(10, files.length, true);
  v.setUint32(12, centralSize, true);
  v.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, end], { type: "application/zip" });
}
export function readZip(buffer) {
  const data = new Uint8Array(buffer),
    v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = -1;
  for (let i = data.length - 22; i >= Math.max(0, data.length - 65557); i--)
    if (
      v.getUint32(i, true) === 0x06054b50 &&
      i + 22 + v.getUint16(i + 20, true) === data.length
    ) {
      end = i;
      break;
    }
  if (end < 0) throw new Error("Not a valid DOCX/ZIP file.");
  const entries = new Map(),
    count = v.getUint16(end + 10, true);
  let pos = v.getUint32(end + 16, true),
    total = 0;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > data.length || v.getUint32(pos, true) !== 0x02014b50)
      throw new Error("Invalid ZIP directory.");
    const flags = v.getUint16(pos + 8, true),
      method = v.getUint16(pos + 10, true),
      crc = v.getUint32(pos + 16, true),
      compressed = v.getUint32(pos + 20, true),
      size = v.getUint32(pos + 24, true),
      nl = v.getUint16(pos + 28, true),
      extra = v.getUint16(pos + 30, true),
      comment = v.getUint16(pos + 32, true),
      local = v.getUint32(pos + 42, true);
    if (
      pos + 46 + nl + extra + comment > data.length ||
      flags & 1 ||
      local + 30 > data.length ||
      v.getUint32(local, true) !== 0x04034b50
    )
      throw new Error("Unsupported or encrypted DOCX archive.");
    const name = dec.decode(data.subarray(pos + 46, pos + 46 + nl)),
      start =
        local +
        30 +
        v.getUint16(local + 26, true) +
        v.getUint16(local + 28, true);
    total += size;
    if (total > 180 * 1024 * 1024 || start + compressed > data.length)
      throw new Error("DOCX is too large or damaged.");
    entries.set(name, { method, crc, size, start, compressed });
    pos += 46 + nl + extra + comment;
  }
  return {
    has: (name) => entries.has(name),
    names: () => [...entries.keys()],
    async bytes(name) {
      const e = entries.get(name);
      if (!e) throw new Error("Missing DOCX part: " + name);
      let bytes = data.slice(e.start, e.start + e.compressed);
      if (e.method === 8) {
        if (typeof DecompressionStream === "undefined")
          throw new Error(
            "Use a recent Chrome, Edge or Firefox browser for DOCX conversion.",
          );
        const reader = new Blob([bytes])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"))
          .getReader();
        let length = 0;
        const chunks = [];
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            length += value.length;
            if (length > e.size) throw new Error("Damaged DOCX entry.");
            chunks.push(value);
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
        bytes = new Uint8Array(length);
        let p = 0;
        for (const c of chunks) {
          bytes.set(c, p);
          p += c.length;
        }
      } else if (e.method !== 0)
        throw new Error("Unsupported DOCX compression.");
      if (bytes.length !== e.size || crc32(bytes) !== e.crc)
        throw new Error("Damaged DOCX entry.");
      return bytes;
    },
    async text(name) {
      return dec.decode(await this.bytes(name));
    },
  };
}

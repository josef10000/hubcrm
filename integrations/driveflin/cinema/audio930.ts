// Read EBML element boundaries, never scan compressed payloads for codec strings.
export function inspectMkv1100(bytes: Uint8Array) {
  const tracks: any[] = [],
    view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0,
    budget = 4096,
    scale = 1000000,
    duration = 0,
    complete = false;
  function vint(id = false) {
    let mask = 128,
      n = 1;
    while (mask && !(bytes[p] & mask)) {
      mask >>= 1;
      n++;
    }
    if (!mask || p + n > bytes.length) throw Error("EBML");
    let value = bytes[p++] & (id ? 255 : mask - 1);
    while (--n) value = value * 256 + bytes[p++];
    return value;
  }
  function walk(end: number, t: any = null, depth = 0) {
    if (depth > 10) throw Error("depth");
    while (p < end && --budget > 0) {
      const id = vint(true),
        size = vint(),
        next = p + size;
      if (id === 0x1f43b675) return;
      if (
        id === 0x18538067 ||
        id === 0x1549a966 ||
        id === 0x1654ae6b ||
        id === 0xe0 ||
        id === 0xe1 ||
        id === 0xae
      ) {
        const row = id === 0xae ? {} : t;
        if (id === 0xae) tracks.push(row);
        walk(Math.min(end, next), row, depth + 1);
        if (id === 0x1654ae6b && next <= end && budget > 0) {
          complete = true;
          return;
        }
        if (complete) return;
      } else {
        if (next > end) return;
        const num = () =>
          bytes.subarray(p, next).reduce((a, b) => a * 256 + b, 0);
        const str = () =>
          new TextDecoder().decode(bytes.subarray(p, Math.min(next, p + 120)));
        if (id === 0x2ad7b1 && size <= 8) scale = num();
        if (id === 0x4489)
          duration =
            size === 8
              ? view.getFloat64(p)
              : size === 4
                ? view.getFloat32(p)
                : 0;
        if (t) {
          if (id === 0x86) t.codec = str();
          if (id === 0x22b59d || id === 0x22b59c) t.lang = str();
          if (id === 0x536e) t.name = str();
          if (size <= 8) {
            if (id === 0x9f) t.channels = num();
            if (id === 0xb0) t.width = num();
            if (id === 0xba) t.height = num();
            if (id === 0x23e383 && num())
              t.fps = Math.round(1e12 / num()) / 1000;
          }
        }
      }
      p = next;
    }
  }
  try {
    walk(bytes.length);
  } catch {}
  for (const t of tracks) if (!t.codec?.startsWith("V_")) delete t.fps;
  return { tracks, duration: Math.round((duration * scale) / 1e9), complete };
}
// Inspect only container headers. Never store audio or video in D1.
export async function probe930(db: any, drive: any) {
  const rows = await db
    .prepare(
      "SELECT Id,FileId,Size FROM Items WHERE Type IN ('Movie','Episode') AND Size>0 AND FileId IS NOT NULL AND NOT EXISTS(SELECT 1 FROM Config WHERE Key='PlayProbe:'||Items.Id AND json_extract(Value,'$.size')=Items.Size AND json_extract(Value,'$.revision')=11002 AND json_extract(Value,'$.source')=Items.FileId AND json_extract(Value,'$.retry')>?) ORDER BY DateCreated DESC,Id LIMIT 10",
    )
    .bind(Date.now())
    .all();
  let remaining = 22;
  for (const row of rows.results) {
    if (remaining <= 0) break;
    try {
      const size = Number(row.Size);
      const read = async (start: number, length = 65536) => {
        if (remaining-- <= 0) throw Error("budget");
        const end = Math.min(size - 1, start + length - 1);
        const r = await fetch(
          "https://www.googleapis.com/drive/v3/files/" +
            encodeURIComponent(row.FileId) +
            "?alt=media&supportsAllDrives=true",
          {
            headers: {
              Authorization: "Bearer " + (await drive.getAccessToken()),
              Range: "bytes=" + start + "-" + end,
            },
          },
        );
        if (r.status !== 206) {
          await r.body?.cancel();
          throw Error("Range");
        }
        return new Uint8Array(await r.arrayBuffer());
      };
      let details: any = { tracks: [] };
      const bytes = await read(0);
      const decode = (b: Uint8Array) => new TextDecoder("latin1").decode(b);
      const header = decode(bytes);
      const tags = new Set<string>();
      if (header.slice(4, 8) === "ftyp") {
        // Walk MP4 boxes by offset, skipping the movie payload and large sample tables.
        let current: any = {};
        let base = 0,
          buf = bytes,
          requests = 1;
        for (let p = 0, n = 0; p + 8 <= size && n < 180; n++) {
          if (p < base || p + 96 > base + buf.length) {
            if (++requests > 10) break;
            buf = await read(p, 8192);
            base = p;
          }
          const a = p - base,
            d = new DataView(buf.buffer, buf.byteOffset + a, buf.length - a);
          const len =
            d.getUint32(0) === 1 ? Number(d.getBigUint64(8)) : d.getUint32(0);
          const type = decode(buf.slice(a + 4, a + 8));
          if (!len || len < 8 || len + p > size) break;
          if (type === "trak") current = {};
          if (["moov", "trak", "mdia", "minf", "stbl"].includes(type)) {
            p += d.getUint32(0) === 1 ? 16 : 8;
            continue;
          }
          if (type === "mdhd" || type === "mvhd") {
            const long = d.getUint8(8) === 1,
              at = long ? 28 : 20;
            if (len >= at + (long ? 14 : 10)) {
              const scale = d.getUint32(at);
              if (type === "mvhd" && scale)
                details.duration = Math.round(
                  (long
                    ? Number(d.getBigUint64(at + 4))
                    : d.getUint32(at + 4)) / scale,
                );
              if (type === "mdhd") {
                const lang = d.getUint16(at + (long ? 12 : 8));
                const code = String.fromCharCode(
                  ...[10, 5, 0].map((n) => 96 + ((lang >> n) & 31)),
                );
                if (/^[a-z]{3}$/.test(code)) current.lang = code;
              }
            }
          }
          if (type === "stsd" && len >= 24) {
            let codec = decode(buf.slice(a + 20, a + 24));
            // FFmpeg muxes DTS as mp4a with MPEG-4 object type 0xA9.
            if (codec === "mp4a") {
              const end = Math.min(len, d.byteLength, 4096);
              for (let i = 52; i + 16 < end; i++) {
                if (d.getUint32(i) !== 0x65736473) continue;
                let pos = i + 8;
                const descriptor = (tag: number) => {
                  if (pos >= end || d.getUint8(pos++) !== tag) return false;
                  for (let n = 0; n < 4 && pos < end; n++)
                    if (!(d.getUint8(pos++) & 128)) return true;
                  return false;
                };
                if (!descriptor(3) || pos + 3 > end) break;
                pos += 2;
                const flags = d.getUint8(pos++);
                if (flags & 128) pos += 2;
                if (flags & 64 && pos < end) pos += 1 + d.getUint8(pos);
                if (flags & 32) pos += 2;
                if (descriptor(4) && pos < end && d.getUint8(pos) === 0xa9)
                  codec = "dtsc";
                break;
              }
            }
            tags.add(codec);
            current.codec = codec;
            if (/^(avc.|hvc.|hev.|vp0.|av01)$/.test(codec) && len >= 52) {
              current.width = d.getUint16(48);
              current.height = d.getUint16(50);
            }
            details.tracks.push(current);
          }
          p += len;
        }
      } else {
        details = inspectMkv1100(bytes);
        if (
          !details.complete &&
          size > bytes.length &&
          header.charCodeAt(0) === 26
        )
          details = inspectMkv1100(await read(0, 524288));
        for (const t of details.tracks) if (t.codec) tags.add(t.codec);
      }
      const audio = [...tags].filter((t) =>
        /^(A_|mp4a|ac-3|ec-3|dts.|mlpa|Opus|alac|fLaC|\.mp3)/.test(t),
      );
      const video = [...tags].filter((t) =>
        /^(V_|avc.|hvc.|hev.|vp0.|av01)/.test(t),
      );
      const result = {
        ...details,
        v: 1100,
        revision: 11002,
        source: row.FileId,
        retry: Date.now() + (audio.length ? 7 * 86400000 : 86400000),
        size,
        at: Date.now(),
        codec: audio.join(",") || "unknown",
        video: video.join(","),
      };
      await db
        .prepare("INSERT OR REPLACE INTO Config(Key,Value) VALUES(?,?)")
        .bind("PlayProbe:" + row.Id, JSON.stringify(result))
        .run();
    } catch {
      if (remaining < 0) break;
      await db
        .prepare("INSERT OR REPLACE INTO Config(Key,Value) VALUES(?,?)")
        .bind(
          "PlayProbe:" + row.Id,
          JSON.stringify({
            v: 1100,
            revision: 11002,
            size: row.Size,
            source: row.FileId,
            codec: "unknown",
            failed: true,
            at: Date.now(),
            retry: Date.now() + 3600000,
          }),
        )
        .run();

      console.warn("Cabeçalho de mídia indisponível");
    }
  }
}

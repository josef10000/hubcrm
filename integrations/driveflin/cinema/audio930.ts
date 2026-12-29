// Inspect only container headers. Never store audio or video in D1.
export async function probe930(db: any, drive: any) {
  const rows = await db
    .prepare(
      "SELECT Id,FileId,Size FROM Items WHERE Type IN ('Movie','Episode') AND Size>0 AND FileId IS NOT NULL AND NOT EXISTS(SELECT 1 FROM Config WHERE Key='PlayProbe:'||Items.Id AND json_extract(Value,'$.size')=Items.Size AND (json_extract(Value,'$.codec')!='unknown' OR json_extract(Value,'$.at')>?)) ORDER BY DateCreated DESC LIMIT 3",
    )
    .bind(Date.now() - 86400000)
    .all();
  for (const row of rows.results) {
    try {
      const size = Number(row.Size);
      const read = async (start: number, length = 65536) => {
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
      const bytes = await read(0);
      const decode = (b: Uint8Array) => new TextDecoder("latin1").decode(b);
      const header = decode(bytes);
      const tags = new Set<string>();
      if (header.slice(4, 8) === "ftyp") {
        // Walk MP4 boxes by offset, skipping the movie payload and large sample tables.
        let base = 0,
          buf = bytes,
          requests = 1;
        for (let p = 0, n = 0; p + 8 <= size && n < 180; n++) {
          if (p < base || p + 32 > base + buf.length) {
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
          if (["moov", "trak", "mdia", "minf", "stbl"].includes(type)) {
            p += d.getUint32(0) === 1 ? 16 : 8;
            continue;
          }
          if (type === "stsd") tags.add(decode(buf.slice(a + 20, a + 24)));
          p += len;
        }
      } else {
        for (const m of header.matchAll(/(?:A|V)_[A-Z0-9_./-]{2,32}/g))
          tags.add(m[0]);
      }
      const audio = [...tags].filter((t) =>
        /^(A_|mp4a|ac-3|ec-3|dts.|Opus|alac|fLaC|\.mp3)/.test(t),
      );
      const video = [...tags].filter((t) =>
        /^(V_|avc.|hvc.|hev.|vp0.|av01)/.test(t),
      );
      const result = {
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
      console.warn("Cabeçalho de mídia indisponível");
    }
  }
}

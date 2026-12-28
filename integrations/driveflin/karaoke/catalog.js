const fold = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function library(sql, b) {
  const run = (q, ...p) => sql.exec(q, ...p).toArray();
  run(
    "CREATE TABLE IF NOT EXISTS songs(video TEXT PRIMARY KEY,title TEXT,channel TEXT,terms TEXT,uses INTEGER,updated INTEGER,duration INTEGER)",
  );
  const now = Date.now();
  if (b.op === "save") {
    const { video, title, channel, duration } = b.item;
    run(
      "INSERT INTO songs VALUES(?,?,?,?,?,?,?) ON CONFLICT(video) DO UPDATE SET uses=uses+excluded.uses,updated=excluded.updated",
      video,
      title,
      channel || "",
      fold(title + " " + channel),
      b.manual?0:1,
      now,
      duration || 0,
    );
  } else if (b.op === "duration")
    run("UPDATE songs SET duration=? WHERE video=?", b.duration, b.video);
  else if (b.op === "delete") run("DELETE FROM songs WHERE video=?", b.video);
  else if (b.op === "rename")
    run(
      "UPDATE songs SET title=?,terms=? WHERE video=?",
      b.title,
      fold(b.title),
      b.video,
    );
  else if (b.op === "lookup")
    return run("SELECT * FROM songs WHERE video=?", b.video)[0] || null;
  const terms = fold(b.query).split(" ").slice(0, 8);
  const order =
    b.sort === "recent"
      ? "updated DESC"
      : b.sort === "az"
        ? "terms"
        : "uses DESC, updated DESC";
  const rows = run(
    "SELECT * FROM songs WHERE " +
      terms.map(() => "instr(terms,?)>0").join(" AND ") +
      " ORDER BY " +
      order +
      " LIMIT 13 OFFSET ?",
    ...terms,
    Math.max(0, Math.floor(+b.offset || 0)),
  );
  return {
    items: rows.slice(0, 12),
    more: rows.length > 12,
    total: run("SELECT COUNT(*) AS n FROM songs")[0].n,
  };
}
export async function search(key, query, count, video) {
  if (!key)
    throw Error(
      "Busca externa aguardando chave do YouTube. Cole o link abaixo.",
    );
  const call = async (path, params) => {
    count(path);
    const r = await fetch(
      "https://www.googleapis.com/youtube/v3/" +
        path +
        "?" +
        new URLSearchParams({ ...params, key }),
      { signal: AbortSignal.timeout(5000) },
    );
    if (!r.ok) throw Error("YouTube indisponível ou cota esgotada.");
    return (await r.json()).items;
  };
  const ids = video
    ? [{ id: { videoId: video } }]
    : await call("search", {
        part: "id",
        type: "video",
        videoEmbeddable: "true",
        videoSyndicated: "true",
        maxResults: 8,
        q: query + " karaoke",
      });
  if (!ids.length) return { items: [] };
  const videos = await call("videos", {
    part: "snippet,contentDetails,status",
    id: ids.map((v) => v.id.videoId).join(","),
  });
  return {
    items: videos
      .filter(
        (v) => v.status.embeddable && v.snippet.liveBroadcastContent === "none",
      )
      .map((v) => {
        const [, h, m, s] =
          v.contentDetails.duration.match(
            /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/,
          ) || [];
        return {
          video: v.id,
          title: v.snippet.title,
          channel: v.snippet.channelTitle,
          duration: (+h || 0) * 3600 + (+m || 0) * 60 + (+s || 0),
        };
      }),
  };
}

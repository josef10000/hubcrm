import { search } from "./catalog.js";
const pacific = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayOf = (ms) => pacific.format(ms);
export function normalize(q) {
  return q
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export class Meter {
  constructor(sql, key, clock = Date.now) {
    this.key = key;
    this.clock = clock;
    this.inflight = new Map();
    this.run = (q, ...p) => sql.exec(q, ...p).toArray();
    this.run(
      "CREATE TABLE IF NOT EXISTS usage251(day TEXT PRIMARY KEY,search INTEGER DEFAULT 0,videos INTEGER DEFAULT 0,hits INTEGER DEFAULT 0)",
    );
    this.run(
      "CREATE TABLE IF NOT EXISTS cache251(k TEXT PRIMARY KEY,payload TEXT,expires INTEGER)",
    );
  }
  purge() {
    this.run("DELETE FROM cache251 WHERE expires<=?", this.clock());
    this.run(
      "DELETE FROM usage251 WHERE day<?",
      dayOf(this.clock() - 2 * 86400000),
    );
  }
  usage() {
    const day = dayOf(this.clock());
    return {
      day,
      limit: 100,
      detailsLimit: 10000,
      search: 0,
      videos: 0,
      hits: 0,
      ...this.run("SELECT * FROM usage251 WHERE day=?", day)[0],
    };
  }
  count(type) {
    const u = this.usage();
    if (
      (type === "search" && u.search >= u.limit) ||
      (type === "videos" && u.videos >= u.detailsLimit)
    )
      throw Error("Limite diário atingido. Use o repertório ou um link.");
    this.run(
      "INSERT INTO usage251(day," +
        type +
        ") VALUES(?,1) ON CONFLICT(day) DO UPDATE SET " +
        type +
        "=" +
        type +
        "+1",
      u.day,
    );
  }
  save(k, value, ttl) {
    this.run(
      "INSERT OR REPLACE INTO cache251 VALUES(?,?,?)",
      k,
      JSON.stringify(value),
      this.clock() + ttl,
    );
  }
  async handle(b) {
    if (b.op === "usage") return this.usage();
    const k = b.video ? "v:" + b.video : "q:" + normalize(b.query);
    const row = this.run(
      "SELECT payload FROM cache251 WHERE k=? AND expires>?",
      k,
      this.clock(),
    )[0];
    if (row) {
      if (!b.video) this.count("hits");
      return { ...JSON.parse(row.payload), source: "cache" };
    }
    if (this.inflight.has(k)) {
      const value = await this.inflight.get(k);
      if (!b.video) this.count("hits");
      return { ...value, source: "cache" };
    }
    if (!this.key) throw Error("Busca externa aguardando chave do YouTube.");
    const promise = this.load(b, k);
    this.inflight.set(k, promise);
    try {
      return await promise;
    } finally {
      this.inflight.delete(k);
    }
  }
  async load(b, k) {
    const value = await search(
      this.key,
      b.query,
      (type) => this.count(type),
      b.video,
    );
    if (b.video && !value.items.length)
      throw Error("Escolha um vídeo gravado que permita reprodução externa.");
    this.save(k, value, value.items.length ? 86400000 : 900000);
    if (!b.video)
      for (const item of value.items)
        this.save("v:" + item.video, { items: [item] }, 86400000);
    return { ...value, source: "youtube" };
  }
}

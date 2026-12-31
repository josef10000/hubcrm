import type { Game } from "../lottery-engine/index";
import {
  parse,
  caixa,
  type LotteryProvider,
  type Published,
} from "../data-providers/index";
export interface Env {
  DB: D1Database;
  RAW: R2Bucket;
  SITE: string;
  SYNC_ENABLED?: string;
  ADMIN_KEY?: string;
  WEB_SECRET?: string;
  HUB_URL?: string;
  HUB_SECRET?: string;
  READS?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  ADMIN_LIMIT?: {
    limit(input: { key: string }): Promise<{ success: boolean }>;
  };
}
export async function hash(text: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function query(db: D1Database, sql: string, ...args: unknown[]) {
  const stmt = db.prepare(sql);
  return args.length ? stmt.bind(...args) : stmt;
}
export async function load(
  db: D1Database,
  game: Game,
  limit = 1,
  before = Number.MAX_SAFE_INTEGER,
) {
  const rows = await query(
    db,
    "SELECT body,updated_at,version FROM draws WHERE lottery_id=? AND contest_number<? ORDER BY contest_number DESC LIMIT ?",
    game,
    before,
    limit,
  ).all<{ body: string; updated_at: string; version: number }>();
  return rows.results.map(
    (r) =>
      ({
        ...JSON.parse(r.body),
        version: r.version,
        updatedAt: r.updated_at,
      }) as Published,
  );
}
export async function sync(
  env: Env,
  k: Game,
  n?: number,
  provider: LotteryProvider = caixa,
) {
  const start = Date.now(),
    at = new Date(start).toISOString(),
    db = env.DB;
  let rawHash: string | null = null,
    outcome = "failed";
  try {
    const raw = await provider.read(k, n);
    rawHash = await hash(raw);
    await env.RAW.put("caixa/" + k + "/" + rawHash + ".json", raw, {
      onlyIf: { etagDoesNotMatch: "*" },
      customMetadata: { captured: at, source: "caixa" },
    });
    const d = parse(k, raw, n),
      body = JSON.stringify(d),
      digest = await hash(body);
    const last = await query(
      db,
      "SELECT version,digest,updated_at FROM draws WHERE lottery_id=? AND contest_number=?",
      k,
      d.number,
    ).first<{ digest: string; version: number; updated_at: string }>();
    if (
      !n &&
      (await query(
        db,
        "SELECT 1 FROM draws WHERE lottery_id=? AND contest_number>? LIMIT 1",
        k,
        d.number,
      ).first())
    )
      throw Error("stale");
    if (last?.digest === digest) {
      outcome = "unchanged";
      return outcome;
    }
    if (last) {
      if (last.updated_at >= at) throw Error("stale");
      // Confirm changed results by contest number before replacing the visible record.
      const second = await provider.read(k, d.number);
      if (JSON.stringify(parse(k, second, d.number)) !== body)
        throw Error("disputed");
    }
    await query(
      db,
      "INSERT INTO draw_versions VALUES(?,?,?,?,?,?,?,?)",
      k,
      d.number,
      (last?.version || 0) + 1,
      digest,
      rawHash,
      "caixa",
      at,
      body,
    ).run();
    outcome = last ? "corrected" : "published";
    return outcome;
  } catch {
    await query(
      db,
      "INSERT INTO outbox_events(id,type,lottery_id,created_at,target) VALUES(?,'lottery.sync.failed',?,?,'hub')",
      crypto.randomUUID(),
      k,
      at,
    ).run();
    throw Error("Falha na validação ou coleta de " + k);
  } finally {
    await query(
      db,
      "INSERT INTO sync_logs(lottery_id,at,outcome,ms,raw_hash) VALUES(?,?,?,?,?)",
      k,
      at,
      outcome,
      Date.now() - start,
      rawHash,
    ).run();
    console.log(JSON.stringify({ game: k, outcome, ms: Date.now() - start }));
  }
}

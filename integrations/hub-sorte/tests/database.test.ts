import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import {
  keys,
  games,
  hits,
  odds,
  validate,
} from "../packages/lottery-engine/index";
import { load, sync, type Env } from "../packages/database/index";
import { parse } from "../packages/data-providers/index";
import worker from "../apps/worker/index";
function setup() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync("migrations").sort())
    db.exec(readFileSync("migrations/" + f, "utf8"));
  const archive = new Set();
  const env = {
    SITE: "http://localhost:3000",
    RAW: { put: (key: string) => archive.add(key) },
    DB: {
      prepare: (sql: string) => {
        const stmt = db.prepare(sql);
        const wrap = (args: SQLInputValue[]) => ({
          bind: (...a: SQLInputValue[]) => wrap(a),
          run: () => stmt.run(...args),
          first: () => stmt.get(...args),
          all: () => ({ results: stmt.all(...args) }),
        });
        return wrap([]);
      },
    },
  } as unknown as Env;
  return { db, env, archive };
}
const example = {
  tipoJogo: "MEGA_SENA",
  numero: 42,
  dataApuracao: "10/05/2020",
  dataProximoConcurso: "15/05/2020",
  acumulado: true,
  listaDezenas: ["01", "02", "03", "04", "05", "06"],
  listaRateioPremio: [6, 5, 4].map((h, i) => ({
    faixa: i + 1,
    descricaoFaixa: h + " acertos",
    numeroDeGanhadores: i,
    valorPremio: i * 12.34,
  })),
};
const provider = (x: object) => ({ read: async () => JSON.stringify(x) });
test("Probabilidades da aposta simples e limites por modalidade", () => {
  const { db } = setup();
  for (const [i, k] of keys.entries()) {
    const g = games[k];
    const row = db.prepare("SELECT rules FROM lotteries WHERE id=?").get(k);
    assert.deepEqual(JSON.parse(String(row?.rules)), {
      size: g.size,
      pool: g.pool,
      max: g.max,
      minimumHits: g.minimumHits,
    });
    assert.equal(odds(k, g.size), [50063860, 3268760, 24040016][i]);
    assert.throws(() => odds(k, g.max + 1));
    const ns = Array.from({ length: g.size }, (_, j) => j + 1);
    assert.deepEqual(hits(k, ns, ns), ns);
    assert.throws(() => validate(k, [...ns, 1]));
    assert.throws(() => validate(k, [...ns, g.pool + 1]));
  }
});
test("Validação rejeita datas, modalidades, dezenas e prêmios incompatíveis", () => {
  for (const change of [
    { tipoJogo: "QUINA" },
    { listaDezenas: ["01", "01", "02", "03", "04", "05"] },
    { dataApuracao: "31/02/2020" },
    { listaRateioPremio: [] },
    { valorArrecadado: -1 },
  ])
    assert.throws(() =>
      parse("mega-sena", JSON.stringify({ ...example, ...change })),
    );
  assert.throws(() => parse("mega-sena", JSON.stringify(example), 41));
});
test("Reprocessamento e correção atômica sem depender do Hub Central", async () => {
  const { db, env, archive } = setup();
  const run = (obj: object) => sync(env, "mega-sena", 42, provider(obj));
  assert.equal(await run(example), "published");
  assert.equal(await run(example), "unchanged");
  await new Promise((r) => setTimeout(r, 5));
  const changed = {
    ...example,
    listaDezenas: ["01", "02", "03", "04", "05", "07"],
  };
  await assert.rejects(
    sync(env, "mega-sena", undefined, {
      read: async (_, n) => JSON.stringify(n ? example : changed),
    }),
  );
  assert.equal((await load(env.DB, "mega-sena"))[0].version, 1);
  assert.equal(await run(changed), "corrected");
  assert.equal(archive.size, 2);
  assert.equal((await load(env.DB, "mega-sena"))[0].version, 2);
  assert.equal(db.prepare("SELECT count(*) n FROM draw_versions").get()?.n, 2);
  assert.equal(
    db
      .prepare(
        "SELECT count(*) n FROM outbox_events WHERE type='lottery.draw.corrected'",
      )
      .get()?.n,
    2,
  );
  assert.equal(
    db.prepare("SELECT frequency FROM statistics WHERE number=6").get()
      ?.frequency,
    0,
  );
  assert.equal(
    db.prepare("SELECT sum(frequency) n FROM statistics").get()?.n,
    6,
  );
  await assert.rejects(run({}));
  assert.equal((await load(env.DB, "mega-sena"))[0].numbers.at(-1), 7);
});
test("API valida limites, origem e autorização administrativa", async () => {
  const { env } = setup();
  await sync(env, "mega-sena", 42, provider(example));
  const get = (path: string, init?: RequestInit) =>
    worker.fetch(
      new Request("https://example.org" + path, init),
      env,
      {} as ExecutionContext,
    );
  assert.equal((await get("/v1/mega-sena/history?limit=51")).status, 400);
  assert.equal((await get("/v1/mega-sena/draws/43")).status, 404);
  assert.equal((await get("/v1/mega-sena/draws/42")).status, 200);
  assert.equal(
    (await get("/v1/status", { headers: { origin: "https://other.invalid" } }))
      .status,
    403,
  );
  assert.equal(
    (await get("/admin/sync/quina", { method: "POST" })).status,
    403,
  );
});

test("Hub indisponível preserva publicação, nova tentativa usa o mesmo ID e assinatura válida", async (t) => {
  const { env, db } = setup();
  const { deliver, sign } = await import("../packages/integrations/index");
  env.HUB_URL = "https://hub.invalid/events";
  env.HUB_SECRET = "x".repeat(32);
  await sync(env, "mega-sena", 42, provider(example));
  const snapshots: { key: string; valid: boolean }[] = [];
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    const h = new Headers(init.headers);
    const expected = await sign(
      env.HUB_SECRET!,
      h.get("x-hub-time") + "." + init.body,
    );
    snapshots.push({
      key: h.get("idempotency-key")!,
      valid: h.get("x-hub-signature") === expected,
    });
    return new Response(null, { status: snapshots.length === 1 ? 503 : 204 });
  });
  await deliver(env);
  assert.equal(
    db.prepare("SELECT attempts FROM outbox_events WHERE target='hub'").get()
      ?.attempts,
    1,
  );
  assert.equal((await load(env.DB, "mega-sena")).length, 1);
  await deliver(env);
  assert.equal(snapshots.length, 1);
  db.exec("UPDATE outbox_events SET due=0");
  await deliver(env);
  assert.equal(snapshots.length, 2);
  assert.deepEqual(snapshots[0], snapshots[1]);
  assert.ok(snapshots[0].valid);
  assert.ok(
    db.prepare("SELECT sent_at FROM outbox_events WHERE target='hub'").get()
      ?.sent_at,
  );
});

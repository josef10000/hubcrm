import {
  games,
  keys,
  valid,
  type Game,
} from "../../packages/lottery-engine/index";
import { query, sync, load, type Env } from "../../packages/database/index";
import { deliver } from "../../packages/integrations/index";
import { frequencies } from "../../packages/statistics/index";
const positive = (x: string) => /^[1-9]\d{0,7}$/.test(x);
const failure = (status: number) =>
  Response.json(
    {
      error:
        status === 404
          ? "Não encontrado"
          : status === 400
            ? "Parâmetros inválidos"
            : "Indisponível",
      status,
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
async function read(url: URL, env: Env) {
  const db = env.DB,
    p = url.pathname.slice(4),
    [k, action, n, ...rest] = p.split("/");
  if (p === "lotteries") return games;
  if (p === "calendar")
    return (
      await db.prepare("SELECT * FROM draw_calendar ORDER BY expected_on").all()
    ).results;
  if (p === "status")
    return (
      await db
        .prepare(
          "SELECT l.id,(SELECT outcome FROM sync_logs WHERE lottery_id=l.id ORDER BY id DESC LIMIT 1) outcome,(SELECT at FROM sync_logs WHERE lottery_id=l.id AND outcome!='failed' ORDER BY id DESC LIMIT 1) lastSuccess FROM lotteries l",
        )
        .all()
    ).results;
  if (p === "results/latest")
    return (await Promise.all(keys.map((k) => load(db, k)))).flat();
  if (!valid(k) || rest.length) return;
  if (action === "draws" && positive(n) && !rest.length) {
    const d = (await load(db, k, 1, Number(n) + 1))[0];
    return d?.number === Number(n) ? d : undefined;
  }
  if (n !== undefined) return;
  if (action === "latest") return (await load(db, k))[0];
  if (action === "statistics") return frequencies(db, k);
  if (action === "history") {
    const limit = url.searchParams.get("limit") ?? "30",
      cursor = url.searchParams.get("cursor") ?? "99999999";
    if (!positive(limit) || Number(limit) > 50 || !positive(cursor))
      return null;
    const rows = await load(db, k, Number(limit) + 1, Number(cursor));
    const items = rows.slice(0, Number(limit));
    return {
      items,
      next: rows.length > items.length ? items.at(-1)?.number : null,
    };
  }
}
async function run(env: Env, game: Game, number?: number) {
  if (env.SYNC_ENABLED !== "true") return failure(503);
  await sync(env, game, number);
  return Response.json({ ok: true });
}
export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(req.url);
    try {
      const admin = url.pathname.startsWith("/admin/sync/");
      const limit = admin ? env.ADMIN_LIMIT : env.READS;
      if (
        limit &&
        !(
          await limit.limit({
            key: req.headers.get("CF-Connecting-IP") || "local",
          })
        ).success
      )
        return failure(429);
      if (admin) {
        if (
          req.method !== "POST" ||
          !env.ADMIN_KEY ||
          env.ADMIN_KEY.length < 32 ||
          req.headers.get("Authorization") !== "Bearer " + env.ADMIN_KEY
        )
          return failure(403);
        const [, , , game, n, ...rest] = url.pathname.split("/");
        if (!valid(game) || rest.length || (n !== undefined && !positive(n)))
          return failure(400);
        const res = await run(env, game, n ? Number(n) : undefined);
        ctx.waitUntil(deliver(env));
        return res;
      }
      if (!url.pathname.startsWith("/v1/") || req.method !== "GET")
        return failure(404);
      const origin = req.headers.get("Origin");
      if (origin && origin !== env.SITE && origin !== url.origin)
        return failure(403);
      const data = await read(url, env);
      if (data === null) return failure(400);
      if (data === undefined) return failure(404);
      return Response.json(
        {
          data,
          status: "ok",
          source: "Loterias CAIXA",
          servedAt: new Date().toISOString(),
        },
        {
          headers: {
            "Cache-Control": "public, max-age=30, s-maxage=60",
            "Access-Control-Allow-Origin": env.SITE,
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    } catch {
      return failure(503);
    }
  },
  async scheduled(event: ScheduledController, env: Env) {
    if (env.SYNC_ENABLED !== "true") return;
    for (const k of keys) {
      const latest = (await load(env.DB, k))[0];
      const today = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/Sao_Paulo",
      }).format(new Date(event.scheduledTime));
      if (
        !event.cron.includes(" 12 ") &&
        latest?.nextDate &&
        latest.nextDate > today
      )
        continue;
      const history = await query(
        env.DB,
        "SELECT outcome,at FROM sync_logs WHERE lottery_id=? ORDER BY id DESC LIMIT 5",
        k,
      ).all<{ outcome: string; at: string }>();
      const failures = history.results.findIndex((r) => r.outcome !== "failed");
      const streak = failures < 0 ? history.results.length : failures;
      if (
        streak > 0 &&
        event.scheduledTime - Date.parse(history.results[0].at) <
          Math.min(3600000, 600000 * 2 ** (streak - 1))
      )
        continue;
      try {
        await sync(env, k);
      } catch {
        console.error("sync failed", k);
      }
    }
    await deliver(env);
  },
};

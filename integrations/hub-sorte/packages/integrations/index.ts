import { query, type Env } from "../database/index";
export async function sign(secret: string, text: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text))),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function deliver(env: Env) {
  for (const [target, url, secret] of [
    ["web", env.SITE + "/api/revalidate", env.WEB_SECRET],
    ["hub", env.HUB_URL, env.HUB_SECRET],
  ] as const) {
    if (!url || !secret || secret.length < 32 || !url.startsWith("https://"))
      continue;
    const rows = await query(
      env.DB,
      "SELECT id,type,lottery_id,contest_number,version,created_at,attempts FROM outbox_events WHERE target=? AND sent_at IS NULL AND attempts<10 AND due<=? ORDER BY due LIMIT 6",
      target,
      Date.now(),
    ).all<{ id: string; attempts: number }>();
    for (const { attempts, ...event } of rows.results) {
      const body = JSON.stringify({ ...event, source: "caixa" }),
        time = String(Date.now());
      try {
        const res = await fetch(url, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(4000),
          headers: {
            "content-type": "application/json",
            "idempotency-key": event.id,
            "x-hub-time": time,
            "x-hub-signature": await sign(secret, time + "." + body),
          },
          body,
        });
        await res.body?.cancel();
        if (!res.ok) throw Error();
        await query(
          env.DB,
          "UPDATE outbox_events SET sent_at=? WHERE id=?",
          new Date().toISOString(),
          event.id,
        ).run();
      } catch {
        await query(
          env.DB,
          "UPDATE outbox_events SET attempts=attempts+1,due=? WHERE id=? AND sent_at IS NULL",
          Date.now() + Math.min(86400000, 900000 * 2 ** attempts),
          event.id,
        ).run();
      }
    }
  }
}

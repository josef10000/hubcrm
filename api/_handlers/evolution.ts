import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "node:crypto";
import { db } from "../_utils/firebase.js";
const play = "https://hubsymples-filmes.vercel.app";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const id = /^[a-zA-Z0-9_-]{1,180}$/;
const cookie = "__Host-evolution";
const allowed = new Set([
  "https://hubsymples-central.vercel.app",
  "https://central.hubsymples.com.br",
]);
async function identity(op: string, token: string, body?: object) {
  return fetch(play + "/cinema/" + op, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: {
      Origin: play,
      "X-Cinema": "1",
      "Cache-Control": "no-store",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Cookie: "__Host-play=" + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
export default async function evolution(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  const fail = (status: number, error: string) =>
    res.status(status).json({ error });
  if (
    req.method !== "POST" ||
    !allowed.has(String(req.headers.origin)) ||
    req.headers["x-evolution"] !== "1" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return fail(403, "Origem inválida.");
  const b = req.body || {};
  const token = req.cookies?.[cookie] || "";
  const setCookie = (v: string) =>
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        v +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        (v ? 2592000 : 0),
    );
  const unauthorized = () => fail(401, "Entre com seu Symples ID.");
  try {
    if (b.op === "login") {
      if (
        typeof b.login !== "string" ||
        !/^[a-z0-9._-]{3,32}$/.test(b.login) ||
        typeof b.proof !== "string" ||
        !/^[a-f0-9]{48}$/.test(b.proof)
      )
        return fail(400, "Confira os dados.");
      const result = await identity("music", "", {
        action: "symplesID",
        mode: "signin",
        login: b.login,
        secret: b.proof,
        label: "Symples Evolution",
      });
      if (!result.ok)
        return fail(
          result.status === 429 ? 429 : 401,
          result.status === 429
            ? "Aguarde antes de tentar novamente."
            : "Confira o Symples ID, a senha e o limite de aparelhos no Play.",
        );
      const session = result.headers
        .get("set-cookie")
        ?.match(/(?:^|,\s*)__Host-play=([a-f0-9]{64});/i)?.[1];
      const { profile } = await result.json();
      if (!session || typeof profile !== "string" || !id.test(profile))
        return fail(403, "Não foi possível vincular o perfil do Play.");
      const bound = await identity("me", session);
      const account = bound.ok ? await bound.json() : null;
      if (
        !account ||
        account.owner ||
        account.profiles?.length !== 1 ||
        account.profiles[0].id !== profile
      )
        return fail(403, "É necessário um Symples ID individual.");
      await db
        .collection("evolutionSessions")
        .doc(hash(session))
        .set({
          key: hash("symples-id/" + profile),
          until: Date.now() + 2592000000,
        });
      setCookie(session);
      return res.json({ ok: true });
    }
    if (!/^[a-f0-9]{64}$/i.test(token)) return unauthorized();
    const binding = db.collection("evolutionSessions").doc(hash(token));
    if (b.op === "logout") {
      await binding.delete();
      setCookie("");
      await identity("exit", token, {}).catch(() => null);
      return res.json({ ok: true });
    }
    const linked = (await binding.get()).data();
    if (!linked || linked.until <= Date.now()) return unauthorized();
    const check = await identity("me", token);
    if (!check.ok)
      return [401, 403].includes(check.status)
        ? unauthorized()
        : fail(503, "Play indisponível.");
    const me = await check.json();
    if (
      me.owner ||
      me.profiles?.length !== 1 ||
      hash("symples-id/" + me.profiles[0].id) !== linked.key
    )
      return unauthorized();
    const root = db.collection("evolutionPrivate").doc(linked.key);
    const records = root.collection("records");
    if (b.op === "load" || b.op === "check") {
      const meta = (await root.get()).data() || { rev: 0, history: [] };
      if (b.op === "check")
        return res.json({ rev: meta.rev, space: linked.key });
      if (
        b.after &&
        (!id.test(b.after) || b.rev !== meta.rev || b.space !== linked.key)
      )
        return fail(409, "Atualize a página.");
      let query = records.orderBy("key").limit(18);
      if (b.after) query = query.startAfter(b.after);
      const docs = (await query.get()).docs;
      let size = 0;
      const rows = [];
      for (const doc of docs) {
        const raw = doc.get("value");
        size += Buffer.byteLength(raw);
        if (size > 3200000) break;
        rows.push(JSON.parse(raw));
      }
      return res.json({
        space: linked.key,
        rev: meta.rev,
        history: b.after ? [] : meta.history,
        rows,
        after:
          rows.length < docs.length || docs.length === 18
            ? rows.at(-1)?.id
            : null,
      });
    }
    if (b.op !== "save" || b.space !== linked.key)
      return fail(409, "Sessão alterada. Recarregue.");
    const row = b.row;
    if (
      !row ||
      typeof row.id !== "string" ||
      !id.test(row.id) ||
      /^__.*__$/.test(row.id) ||
      typeof row.type !== "string" ||
      !id.test(row.type) ||
      !/^\d{4}-\d\d-\d\d$/.test(row.date) ||
      !/^\d\d:\d\d$/.test(row.time)
    )
      return fail(400, "Confira os campos do registro.");
    const raw = JSON.stringify(row);
    if (Buffer.byteLength(raw) > 960000)
      return fail(413, "Escolha uma imagem menor.");
    const rev = await db.runTransaction(async (tx) => {
      const previous = (await tx.get(root)).data() || { rev: 0, history: [] };
      if (previous.rev !== b.rev) return null;
      const ref = records.doc(row.id);
      const exists = (await tx.get(ref)).exists;
      const entry = {
        title: String(row.title || row.type).slice(0, 100),
        when: new Date().toLocaleString("pt-BR", {
          timeZone: "America/Sao_Paulo",
        }),
        event: b.deleting ? "Exclusão" : exists ? "Edição" : "Criação",
      };
      if (b.deleting) tx.delete(ref);
      else tx.set(ref, { key: row.id, value: raw });
      tx.set(root, {
        rev: b.rev + 1,
        history: [entry, ...previous.history].slice(0, 500),
      });
      return b.rev + 1;
    });
    return rev === null
      ? fail(
          409,
          "Houve alterações em outro dispositivo. Atualize antes de salvar.",
        )
      : res.json({ rev });
  } catch {
    return fail(
      503,
      "Não foi possível confirmar a operação na nuvem. Atualize antes de repetir.",
    );
  }
}

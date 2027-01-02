import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../_utils/firebase.js";
const play = "https://hubsymples-filmes.vercel.app";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const id = /^[a-zA-Z0-9_-]{1,180}$/;
const ownerKey = hash("evolution:play:verified-owner:v1");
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
  const setCookie = (v: string, age = 2592000) =>
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        v +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        (v ? age : 0),
    );
  const unauthorized = () => fail(401, "Entre com seu Symples ID.");
  try {
    const pairs = db.collection("evolutionPairs");
    if (b.op === "pairStart") {
      if (token) return fail(409, "Saia da conta antes de iniciar um teste.");
      const now = Date.now(),
        until = now + 300000;
      const ip = String(
        req.headers["x-vercel-forwarded-for"] ||
          req.headers["x-forwarded-for"] ||
          req.socket?.remoteAddress ||
          "unknown",
      )
        .split(",")[0]
        .trim();
      const throttle = db.collection("evolutionPairLimits").doc(hash(ip));
      const secret = randomBytes(32).toString("hex"),
        code = randomBytes(6).toString("hex").toUpperCase();
      const ref = pairs.doc(hash(code));
      const ok = await db.runTransaction(async (tx) => {
        const rate = (await tx.get(throttle)).data();
        if (rate && rate.until > now && rate.count >= 10) return false;
        if ((await tx.get(ref)).exists) return false;
        tx.set(
          throttle,
          rate && rate.until > now
            ? { count: rate.count + 1, until: rate.until }
            : { count: 1, until },
        );
        tx.set(ref, { proof: hash(secret), until });
        return true;
      });
      if (!ok) return fail(429, "Aguarde cinco minutos para tentar novamente.");
      return res.json({ code, secret, until });
    }
    const code = String(b.code || "")
      .replace(/[- ]/g, "")
      .toUpperCase();
    if (b.op === "pairClaim") {
      if (
        token ||
        !/^([A-F0-9]{12})$/.test(code) ||
        !/^[a-f0-9]{64}$/.test(b.secret)
      )
        return fail(400, "Pedido inválido.");
      const ref = pairs.doc(hash(code)),
        session = randomBytes(32).toString("hex");
      const result = await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        if (!data || data.proof !== hash(b.secret) || data.until <= Date.now())
          return null;
        if (!data.parent) return { waiting: true };
        const parent = (
          await tx.get(db.collection("evolutionSessions").doc(data.parent))
        ).data();
        if (!parent || parent.parent || parent.until <= Date.now()) return null;
        tx.delete(ref);
        tx.set(db.collection("evolutionSessions").doc(hash(session)), {
          parent: data.parent,
          key: parent.key,
          until: Math.min(parent.until, Date.now() + 300000),
        });
        return { waiting: false, mark: data.mark };
      });
      if (!result) return fail(410, "Código expirado ou utilizado.");
      if (!result.waiting) setCookie(session, 300);
      return res.json(result);
    }
    if (b.op === "login" || b.op === "adminLogin") {
      const admin = b.op === "adminLogin";
      if (
        admin &&
        (typeof b.password !== "string" ||
          !b.password ||
          b.password.length > 512)
      )
        return fail(400, "Informe a senha do Play.");
      if (
        !admin &&
        (typeof b.login !== "string" ||
          !/^[a-z0-9._-]{3,32}$/.test(b.login) ||
          typeof b.proof !== "string" ||
          !/^[a-f0-9]{48}$/.test(b.proof))
      )
        return fail(400, "Confira os dados.");
      const result = admin
        ? await identity("login", "", {
            password: b.password,
            label: "Symples Evolution",
          })
        : await identity("music", "", {
            action: "symplesID",
            mode: "signin",
            login: b.login,
            secret: b.proof,
            label: "Symples Evolution",
          });
      if (!result.ok) {
        if (result.status === 429)
          return fail(
            429,
            "O Play limitou as tentativas. Aguarde antes de tentar novamente.",
          );
        if (result.status === 401 && admin) {
          const reason = await result.json().catch(() => null);
          if (/senha|password/i.test(String(reason?.error || "")))
            return fail(
              401,
              "O Play recusou a senha. Use a mesma de Acesso do responsável no Play.",
            );
          return fail(
            401,
            "O Play recusou o acesso antes de confirmar a sessão (401).",
          );
        }
        if (!admin && [400, 401, 403].includes(result.status))
          return fail(
            401,
            "Confira o Symples ID, a senha e o limite de aparelhos no Play.",
          );
        return fail(
          502,
          "O Play não conseguiu validar esta solicitação (HTTP " +
            result.status +
            "). A senha não foi confirmada.",
        );
      }
      const session = result.headers
        .get("set-cookie")
        ?.match(/(?:^|,\s*)__Host-play=([a-f0-9]{64});/i)?.[1];
      const { profile } = await result.json();
      if (
        !session ||
        (!admin && (typeof profile !== "string" || !id.test(profile)))
      )
        return fail(403, "Não foi possível vincular o perfil do Play.");
      const bound = await identity("me", session);
      const account = bound.ok ? await bound.json() : null;
      if (
        !account ||
        (admin
          ? ![true, 1].includes(account.owner)
          : account.owner ||
            account.profiles?.length !== 1 ||
            account.profiles[0].id !== profile)
      )
        return fail(
          403,
          admin
            ? "O Play não confirmou o papel de administrador nesta sessão."
            : "É necessário um Symples ID individual.",
        );
      await db
        .collection("evolutionSessions")
        .doc(hash(session))
        .set({
          device: /iPhone|iPad/i.test(String(req.headers["user-agent"]))
            ? "iPhone ou iPad"
            : /Android/i.test(String(req.headers["user-agent"]))
              ? "Android"
              : /Windows/i.test(String(req.headers["user-agent"]))
                ? "Windows"
                : /Macintosh/i.test(String(req.headers["user-agent"]))
                  ? "Mac"
                  : "Navegador",
          key: admin ? ownerKey : hash("symples-id/" + profile),
          until: Date.now() + 2592000000,
        });
      setCookie(session);
      return res.json({ ok: true });
    }
    if (!/^[a-f0-9]{64}$/i.test(token)) return unauthorized();
    const binding = db.collection("evolutionSessions").doc(hash(token));
    const linked = (await binding.get()).data();
    if (b.op === "logout") {
      await binding.delete();
      setCookie("");
      if (linked && !linked.parent)
        await identity("exit", token, {}).catch(() => null);
      return res.json({ ok: true });
    }
    if (!linked || linked.until <= Date.now()) return unauthorized();
    if (linked.parent) {
      if (!["load", "check"].includes(b.op))
        return fail(403, "Sessão somente para leitura.");
      const parent = (
        await db.collection("evolutionSessions").doc(linked.parent).get()
      ).data();
      if (!parent || parent.until <= Date.now() || parent.key !== linked.key)
        return unauthorized();
    } else {
      const check = await identity("me", token);
      if (!check.ok)
        return [401, 403].includes(check.status)
          ? unauthorized()
          : fail(503, "Play indisponível.");
      const me = await check.json();
      if (
        linked.key === ownerKey
          ? ![true, 1].includes(me.owner)
          : me.owner ||
            me.profiles?.length !== 1 ||
            hash("symples-id/" + me.profiles[0].id) !== linked.key
      )
        return unauthorized();
      if (b.op === "devices" || b.op === "revokeDevice") {
        if (b.space !== linked.key) return fail(409, "Confira a conta atual.");
        const list = await db
          .collection("evolutionSessions")
          .where("key", "==", linked.key)
          .get();
        const sessions = list.docs
          .filter((d) => d.data().until > Date.now())
          .map((d) => ({
            ref: d.ref,
            id: hash("device/" + d.id),
            current: d.id === hash(token),
            device: d.data().parent
              ? "Teste de leitura"
              : d.data().device || "Navegador",
            until: d.data().until,
          }));
        if (b.op === "devices")
          return res.json({
            devices: sessions.map(({ id, current, device, until }) => ({
              id,
              current,
              device,
              until,
            })),
          });
        const target = sessions.find((d) => d.id === b.id && !d.current);
        if (!target) return fail(404, "Sessão indisponível.");
        await target.ref.delete();
        return res.json({ ok: true });
      }
      if (b.op === "pairApprove") {
        if (
          !/^[A-F0-9]{12}$/.test(code) ||
          !/^([A-F0-9]{4} ){3}[A-F0-9]{4}$/.test(b.mark) ||
          linked.key !== b.space
        )
          return fail(400, "Confira o código.");
        const ref = pairs.doc(hash(code));
        const ok = await db.runTransaction(async (tx) => {
          const data = (await tx.get(ref)).data();
          if (!data || data.parent || data.until <= Date.now()) return false;
          tx.set(ref, { ...data, parent: hash(token), mark: b.mark });
          return true;
        });
        if (!ok)
          return fail(410, "Código inválido, expirado ou já autorizado.");
        return res.json({ ok: true });
      }
    }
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
      const reused: string[] = [];
      for (const doc of docs) {
        const raw = doc.get("value");
        const row = JSON.parse(raw);
        const same =
          b.space === linked.key &&
          typeof row.photo === "string" &&
          typeof b.known?.[row.id] === "string" &&
          b.known[row.id] === hash(row.photo);
        if (same) delete row.photo;
        size += Buffer.byteLength(same ? JSON.stringify(row) : raw);
        if (size > 3200000) break;
        if (same) reused.push(row.id);
        rows.push(row);
      }
      return res.json({
        space: linked.key,
        rev: meta.rev,
        history: b.after ? [] : meta.history,
        rows,
        reused,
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

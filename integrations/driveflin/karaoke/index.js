import page from "./page.html";
import client from "./client.txt";
import qr from "./qr.txt";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const id = () => crypto.randomUUID(),
  code = (n) =>
    String(crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** n).padStart(
      n,
      "0",
    );
const clean = (s, n = 32) =>
  String(s || "")
    .trim()
    .slice(0, n);
const fail = (m) => {
  throw Error(m);
};
function video(link) {
  let u;
  try {
    u = new URL(link);
  } catch {
    return;
  }
  if (u.protocol !== "https:") return;
  const h = u.hostname.replace(/^(www\.|m\.)/, ""),
    p = u.pathname.split("/");
  const v =
    h === "youtu.be"
      ? p[1]
      : h === "youtube.com"
        ? p[1] === "watch"
          ? u.searchParams.get("v")
          : ["live", "embed", "shorts"].includes(p[1])
            ? p[2]
            : ""
        : "";
  return /^[\w-]{11}$/.test(v) ? v : null;
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url),
      path = u.pathname;
    if (
      req.method === "GET" &&
      ["/", "/palco", "/sala", "/app.js", "/qr.js"].includes(path)
    ) {
      const js = path.endsWith(".js");
      return new Response(js ? (path === "/qr.js" ? qr : client) : page, {
        headers: {
          "Content-Type":
            (js ? "text/javascript" : "text/html") + "; charset=utf-8",
          "Cache-Control": "no-cache",
          "Content-Security-Policy":
            "default-src 'self'; frame-ancestors 'none'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; frame-src https://www.youtube.com; connect-src 'self' wss:; base-uri 'none'; form-action 'self'",
        },
      });
    }
    if (req.headers.get("Origin") !== u.origin) return json({}, 403);
    const stub = (c) => env.ROOMS.get(env.ROOMS.idFromName(c));
    if (
      path === "/socket" &&
      /^\d{8}$/.test(u.searchParams.get("room")) &&
      req.headers.get("Upgrade") === "websocket"
    )
      return stub(u.searchParams.get("room")).fetch(req);
    if (
      path !== "/api" ||
      req.method !== "POST" ||
      !req.headers.get("content-type")?.startsWith("application/json") ||
      !(Number(req.headers.get("content-length")) <= 4096)
    )
      return json({}, 400);
    let b = await req.json().catch(() => null);
    if (!b || typeof b.a !== "string") return json({}, 400);
    if (["create", "join", "pair"].includes(b.a)) {
      const limit = await stub(
        "rate-" + req.headers.get("cf-connecting-ip"),
      ).fetch("https://local/rate", { method: "POST", body: b.a });
      if (!limit.ok)
        return json({ error: "Muitas tentativas. Aguarde um minuto." }, 429);
    }
    if (b.a === "create") b.room = code(8);
    if (!/^\d{8}$/.test(b.room))
      return json({ error: "Confira o código da sala." }, 400);
    if (b.a === "add") {
      b.video = video(b.link);
      if (!b.video)
        return json({ error: "Cole um link válido do YouTube." }, 400);
      if (!clean(b.title))
        try {
          const auth = await stub(b.room).fetch("https://local/action", {
            method: "POST",
            body: JSON.stringify({ a: "state", token: b.token }),
          });
          if (!auth.ok) return auth;
          const r = await fetch(
            "https://www.youtube.com/oembed?format=json&url=" +
              encodeURIComponent("https://www.youtube.com/watch?v=" + b.video),
            { signal: AbortSignal.timeout(3000) },
          );
          if (r.ok) {
            const m = await r.json();
            b.title = m.title;
            b.channel = m.author_name;
          }
        } catch {}
    }
    return stub(b.room).fetch("https://local/action", {
      method: "POST",
      body: JSON.stringify(b),
    });
  },
};
export class Room {
  constructor(ctx) {
    this.ctx = ctx;
    this.db = ctx.storage;
    ctx.blockConcurrencyWhile(async () => {
      this.s = await this.db.get("session");
    });
  }
  async alarm() {
    this.s = null;
    this.broadcast();
    await this.db.deleteAll();
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") === "websocket") {
      if (!this.s || this.ctx.getWebSockets().length > 130)
        return json({}, 404);
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    const body = await req.text();
    return this.ctx.blockConcurrencyWhile(async () => {
      if (new URL(req.url).pathname === "/rate") {
        const now = Date.now(),
          r = this.s?.until > now ? this.s : { until: now + 60000 };
        r[body] = (r[body] || 0) + 1;
        this.s = r;
        await this.db.put("session", r);
        await this.db.setAlarm(r.until);
        return json({}, r[body] > (body === "join" ? 90 : 10) ? 429 : 200);
      }
      const b = JSON.parse(body),
        old = this.s;
      this.s = structuredClone(old);
      try {
        const token = this.act(b) || b.token;
        if (b.a === "end") {
          await this.db.deleteAll();
          this.broadcast();
          return json({ ended: true });
        }
        const view = this.view(token);
        if (b.a !== "state") {
          await this.db.put("session", this.s);
          if (b.a === "create") await this.db.setAlarm(this.s.expires);
          this.broadcast();
        }
        return json({ token, view });
      } catch (e) {
        this.s = old;
        return json({ error: e.message }, 400);
      }
    });
  }
  webSocketMessage(w, t) {
    if (w.deserializeAttachment() || typeof t !== "string" || t.length !== 36)
      return w.close(1008);
    w.serializeAttachment(t);
    this.send(w);
  }
  send(w) {
    try {
      const token = w.deserializeAttachment();
      if (token) w.send(JSON.stringify(this.view(token)));
      else if (!this.s) w.close();
    } catch {
      try {
        w.close(4001, "Sessão encerrada");
      } catch {}
    }
  }
  broadcast() {
    for (const w of this.ctx.getWebSockets()) this.send(w);
  }
  view(token) {
    const s = this.s;
    if (!s || s.expires < Date.now()) fail("Sala encerrada ou inexistente.");
    const me = s.people.find((p) => p.token === token),
      tv = !!token && token === s.screen;
    if (!me && !tv) fail("Entre novamente na sala.");
    const { screen, pin, votes, last, people, ...v } = s;
    return {
      ...v,
      people: people.map(({ token, ...p }) => p),
      me: me?.id,
      tv,
      pin: me?.id === s.host ? pin : undefined,
    };
  }
  act(b) {
    const a = b.a,
      now = Date.now(),
      name = clean(b.name, 20),
      person = {
        name,
        id: id(),
        token: id(),
        avatar: ["🎤", "🪩", "🎸", "⭐", "🎧", "🎹"][+b.avatar] || "🎤",
        team: b.team === "Sol" ? "Sol" : "Lua",
      };
    if (a === "create") {
      if (this.s || !name) fail("Informe seu nome e tente novamente.");
      this.s = {
        room: b.room,
        title: clean(b.title) || "Noite de karaokê",
        people: [person],
        host: person.id,
        score: !!b.score,
        approval: !!b.approval,
        fair: !!b.fair,
        auto: !!b.auto,
        teams: !!b.teams,
        limit: Math.min(50, Math.max(2, +b.limit || 20)),
        max: Math.min(5, Math.max(1, +b.max || 3)),
        theme: "Palco",
        volume: 80,
        expires: now + 12 * 3600000,
        queue: [],
        history: [],
        votes: {},
        last: {},
        pin: code(6),
        pinUntil: now + 300000,
      };
      return person.token;
    }
    const s = this.s;
    if (!s || s.expires <= now) fail("Sala encerrada ou inexistente.");
    if (a === "pair") {
      if (!s.pin || b.pin !== s.pin || now > s.pinUntil)
        fail("PIN incorreto ou expirado. Peça outro ao anfitrião.");
      s.pin = null;
      return (s.screen = id());
    }
    if (a === "join") {
      if (s.locked || s.people.length >= s.limit)
        fail("Sala fechada ou lotada.");
      if (
        !name ||
        s.people.some((p) => p.name.toLowerCase() === name.toLowerCase())
      )
        fail("Escolha outro nome.");
      s.people.push(person);
      return person.token;
    }
    const me = s.people.find((p) => p.token === b.token),
      tv = !!b.token && s.screen === b.token,
      host = me?.id === s.host,
      q = s.queue,
      c = s.current;
    if (!me && !tv) fail("Entre novamente na sala.");
    if (a === "state") return;
    const song = q.find((x) => x.id === b.id),
      target = s.people.find((p) => p.id === b.id);
    if (me && a === "add") {
      if (q.length >= 80 || q.filter((x) => x.owner === me.id).length >= s.max)
        fail("Limite da fila atingido.");
      if (q.some((x) => x.video === b.video) || c?.video === b.video)
        fail("Essa música já está na fila ou no palco.");
      const duet = s.people.find((p) => p.id === b.duet && p.id !== me.id);
      q.push({
        id: id(),
        owner: me.id,
        name: me.name,
        team: me.team,
        video: b.video,
        title: clean(b.title, 90) || b.video,
        channel: clean(b.channel, 50),
        approved: host || !s.approval,
        duet: duet?.id,
        partner: duet?.name,
      });
    } else if (
      me &&
      song?.duet === me.id &&
      ["accept", "decline"].includes(a)
    ) {
      if (a === "accept") song.accepted = true;
      else {
        delete song.duet;
        delete song.partner;
      }
    } else if (
      song &&
      (host || (me && song.owner === me.id)) &&
      ["drop", "pass", "ready"].includes(a)
    ) {
      if (a === "ready") song.ready = !song.ready;
      else {
        q.splice(q.indexOf(song), 1);
        if (a === "pass") q.push(song);
      }
    } else if (a === "emoji" && me && c && b.id === c.id && s.playing) {
      if ([c.owner, c.duet].includes(me.id) || now - s.last[me.id] < 1500)
        fail("Aguarde um pouco ou vote em outra apresentação.");
      const value = [1, 2, 2, 3, 4, 5][b.index];
      if (typeof value !== "number") fail("Reação inválida.");
      const key = me.id + "-" + Math.floor((now - c.start) / 15000);
      s.last[me.id] = now;
      s.votes[key] = Math.max(value, s.votes[key] || 0);
      s.reaction = { time: now, index: b.index };
      c.cheers++;
    } else if (tv && a === "error" && c && b.id === c.id) {
      s.error = "Vídeo indisponível. O anfitrião pode pular a faixa.";
      s.playing = false;
    } else if (
      (host || (tv && a === "finish")) &&
      ["skip", "finish"].includes(a) &&
      c &&
      b.id === c.id
    ) {
      const votes = Object.values(s.votes);
      if (a === "finish") {
        s.history.unshift({
          ...c,
          points:
            s.score && votes.length
              ? Math.round(
                  (20 * votes.reduce((x, y) => x + y, 0)) / votes.length,
                )
              : null,
        });
        s.history.length = Math.min(100, s.history.length);
      }
      s.current = null;
      s.error = null;
      s.playing = false;
      s.reaction = null;
      s.nextAt = s.auto ? now + 10000 : 0;
    } else if (
      (host || (tv && s.auto && s.nextAt && now >= s.nextAt)) &&
      a === "start" &&
      !c
    ) {
      const eligible = q.filter((x) => x.approved && (!x.duet || x.accepted));
      const next =
        eligible.find((x) => x.id === b.id && host) ||
        (s.fair &&
          eligible.sort((a, b) => {
            const rank = (x) => s.history.findIndex((y) => y.owner === x.owner);
            return (
              (rank(b) < 0 ? 999 : rank(b)) - (rank(a) < 0 ? 999 : rank(a))
            );
          })[0]) ||
        eligible[0];
      if (!next) fail("Nenhuma música liberada.");
      q.splice(q.indexOf(next), 1);
      s.current = { ...next, start: now, cheers: 0 };
      s.votes = {};
      s.playing = true;
      s.nextAt = 0;
      s.restart = 0;
    } else if (host) {
      if (a === "end") {
        this.s = null;
        return;
      } else if (a === "pin") {
        s.pin = code(6);
        s.pinUntil = now + 300000;
      } else if (a === "lock") s.locked = !s.locked;
      else if (a === "theme" && ["Palco", "Festa", "Cinema"].includes(b.value))
        s.theme = b.value;
      else if (a === "volume")
        s.volume = Math.max(0, Math.min(100, +b.value || 0));
      else if (a === "auto") {
        s.auto = !s.auto;
        s.nextAt = 0;
      } else if (a === "approve" && song) song.approved = true;
      else if (a === "first" && song) {
        q.splice(q.indexOf(song), 1);
        q.unshift(song);
      } else if (a === "transfer" && target) s.host = target.id;
      else if (a === "kick" && target && target !== me) {
        s.people.splice(s.people.indexOf(target), 1);
        s.queue = q.filter(
          (x) => x.owner !== target.id && x.duet !== target.id,
        );
      } else if (a === "challenge")
        s.challenge = [
          "Cantar em dupla",
          "Clássicos dos anos 80",
          "Só rock",
          "Pagode em coro",
          "Troque de voz",
          "Balada romântica",
        ][Math.floor(Math.random() * 6)];
      else if (a === "draw")
        s.chosen = s.people[Math.floor(Math.random() * s.people.length)].name;
      else if (a === "pause" && c) s.playing = !s.playing;
      else if (a === "restart" && c) {
        s.restart++;
        s.playing = true;
        s.error = null;
      } else fail("Ação indisponível.");
    } else fail("Ação indisponível.");
  }
}

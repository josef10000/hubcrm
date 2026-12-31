import { library } from "./catalog.js";
import { Meter, normalize } from "./quota.js";
import page from "./page.html";
import client from "./client.txt";
import motion from "./motion.txt";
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
 async fetch(req,env){
 const origin=req.headers.get('Origin')
 const allowed=['https://hubsymples-music.vercel.app','https://music.hubsymples.com.br'].includes(origin)||
 (new URL(req.url).hostname==='127.0.0.1'&&origin==='http://127.0.0.1:8891')
 if(!allowed)return handle300(req,env,false)
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'}
 if(req.method==='OPTIONS')return new Response(null,{headers})
 const response=await handle300(req,env,true)
 if(response.status===101)return response
 const out=new Response(response.body,response)
 for(const [k,v] of Object.entries(headers))out.headers.set(k,v)
 return out
 }
}
async function handle300(req,env,music){
    const u = new URL(req.url),
      path = u.pathname;
    if (path === "/karaoke.webmanifest")
      return json({
        name: "Symples Karaokê",
        short_name: "Karaokê",
        start_url: "/",
        display: "standalone",
        background_color: "#100f16",
        theme_color: "#100f16",
        icons: [{ src: "/karaoke.svg", sizes: "any", type: "image/svg+xml" }],
        share_target: {
          action: "/sala",
          method: "GET",
          params: { title: "title", url: "url", text: "text" },
        },
      });
    if (path === "/karaoke.svg")
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="30" fill="#210f28"/><g transform="rotate(32 64 64)" fill="#ff876f"><rect x="46" y="16" width="36" height="60" rx="18"/><path d="M33 52V60A31 31 0 0 0 95 60V52M64 91V111" fill="none" stroke="#ff50a3" stroke-width="9" stroke-linecap="round"/></g></svg>',
        { headers: { "Content-Type": "image/svg+xml" } },
      );
    if (
      req.method === "GET" &&
      ["/", "/palco", "/sala", "/app.js", "/qr.js"].includes(path)
    ) {
      const js = path.endsWith(".js");
      return new Response(js ? (path === "/qr.js" ? qr : motion+client) : page, {
        headers: {
          "Content-Type":
            (js ? "text/javascript" : "text/html") + "; charset=utf-8",
          "Cache-Control": "no-cache",
          "Content-Security-Policy":
            "default-src 'self'; frame-ancestors 'none'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; frame-src https://www.youtube.com; connect-src 'self' wss:; base-uri 'none'; form-action 'self'",
        },
      });
    }
    if (!music&&req.headers.get("Origin") !== u.origin) return json({}, 403);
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
    if (["create", "join", "pair", "youtube"].includes(b.a)) {
      const limit = await stub(
        "rate-" + req.headers.get("cf-connecting-ip"),
      ).fetch("https://local/rate", { method: "POST", body: b.a });
      if (!limit.ok)
        return json({ error: "Muitas tentativas. Aguarde um minuto." }, 429);
    }
    if(music&&['myBook','mySearch','mySave'].includes(b.a)){
 if(typeof b.book!=='string'||!/^[a-f0-9-]{36}$/.test(b.book))return json({error:'Repertório inválido.'},400)
 const post=async(name,path,obj)=>stub(name).fetch('https://local/'+path,{method:'POST',body:JSON.stringify(obj)})
 const book=obj=>post('catalog-'+b.book,'library',obj)
 if(b.a==='mySave'){
 const v=video(b.link)
 if(!v||!clean(b.title))return json({error:'Informe título e link do YouTube.'},400)
 return book({op:'save',manual:true,item:{video:v,title:clean(b.title,90),channel:'',duration:0}})
 }
 const query=clean(b.query,90)
 const list=await (await book({op:'catalog',query,offset:Math.min(100000,Math.max(0,+b.offset||0)),sort:b.sort})).json()
 if(b.a==='myBook'||(list.items.length&&b.more!==true))return json({...list,source:'catalog'})
 if(normalize(query).length<3)return json({error:'Digite pelo menos três letras.'},400)
 const limit=await stub('rate-'+req.headers.get('cf-connecting-ip')).fetch('https://local/rate',{method:'POST',body:'youtube'})
 if(!limit.ok)return json({error:'Aguarde um minuto.'},429)
 return post('meter251','meter',{op:'search',query})
 }
 if (b.a === "create") b.room = code(8);
    if (typeof b.room !== "string")
      return json({ error: "Código inválido" }, 400);
    if (!/^\d{8}$/.test(b.room))
      return json({ error: "Confira o código da sala." }, 400);
    if (b.a === "add") {
      b.video = video(b.link);
      if (!b.video)
        return json({ error: "Cole um link válido do YouTube." }, 400);
      b.channel = "";
    }
    return stub(b.room).fetch("https://local/action", {
      method: "POST",
      body: JSON.stringify(b),
    });
}
export class Room {
  constructor(ctx, env) {
    this.env = env;
    this.beats = new Map();
    this.lastApi = 0;
    this.ctx = ctx;
    this.db = ctx.storage;
    ctx.blockConcurrencyWhile(async () => {
      this.s = await this.db.get("session");
    });
  }
  async alarm() {
    if (await this.db.get("meter251")) {
      this.meter ??= new Meter(this.db.sql, this.env.YOUTUBE_API_KEY);
      this.meter.purge();
      if (this.meter.run("SELECT 1 FROM cache251 LIMIT 1").length)
        await this.db.setAlarm(Date.now() + 3600000);
      return;
    }
    this.s = null;
    this.broadcast();
    await this.db.deleteAll();
  }
  async youtube(b) {
    const ns = this.env.ROOMS;
    const r = await ns
      .get(ns.idFromName("meter251"))
      .fetch("https://local/meter", {
        method: "POST",
        body: JSON.stringify(b),
      });
    const result = await r.json();
    if (result.error) fail(result.error);
    return result;
  }
  async book(b) {
    const ns = this.env.ROOMS;
    const res = await ns
      .get(ns.idFromName("catalog-" + this.s.book))
      .fetch("https://local/library", {
        method: "POST",
        body: JSON.stringify(b),
      });
    if (!res.ok) fail("Repertório indisponível");
    return res.json();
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
    if (new URL(req.url).pathname === "/meter") {
      try {
        this.meter ??= new Meter(this.db.sql, this.env.YOUTUBE_API_KEY);
        if (!(await this.db.getAlarm())) {
          await this.db.put("meter251", true);
          await this.db.setAlarm(Date.now() + 3600000);
        }
        return json(await this.meter.handle(JSON.parse(body)));
      } catch (e) {
        return json(
          {
            error: /^(Escolha|Limite|YouTube|Busca externa)/.test(e.message)
              ? e.message
              : "Consulta indisponível. Tente novamente.",
          },
          400,
        );
      }
    }
    if (new URL(req.url).pathname === "/library")
      return json(library(this.db.sql, JSON.parse(body)));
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
        if (this.s && !this.s.book) this.s.book = id();
        if (
          ["usage", "catalog", "delete", "rename", "youtube", "add"].includes(
            b.a,
          )
        ) {
          const view = this.view(b.token);
          if (!view.me) fail("Entre pelo celular.");
          if (b.a === "usage") {
            if (view.me !== view.host && view.me !== view.co)
              fail("Somente a administração da sala.");
            return json(await this.youtube({ op: "usage" }));
          }
          if (b.a === "youtube") {
            const query = clean(b.query, 90);
            if (normalize(query).length < 3)
              fail("Digite pelo menos três letras.");
            const local = await this.book({
              op: "catalog",
              query,
              sort: b.sort,
            });
            if (local.items.length && b.more !== true)
              return json({ ...local, source: "catalog" });
            return json(await this.youtube({ op: "search", query }));
          }
          if (b.a !== "add") {
            if (b.a !== "catalog" && view.me !== view.host)
              fail("Somente o anfitrião.");
            if (b.a === "rename" && !clean(b.title)) fail("Informe o nome.");
            return json(
              await this.book({
                op: b.a,
                title: clean(b.title, 90),
                query: clean(b.query, 100),
                sort: b.sort,
                offset: b.offset,
                video: clean(b.video, 11),
              }),
            );
          }
          const found = await this.book({ op: "lookup", video: b.video });
          b.duration = found?.duration || 0;
          if (found) {
            b.title = found.title;
            b.channel = found.channel;
          }
          if (!found && this.env.YOUTUBE_API_KEY)
            try {
              const [v] = (await this.youtube({ op: "video", video: b.video }))
                .items;
              b.title = clean(b.title, 90) || v.title;
              b.channel = v.channel;
              b.duration = v.duration;
            } catch (e) {
              if (e.message.startsWith("Escolha")) throw e;
            }
          if (!clean(b.title))
            try {
              const r = await fetch(
                "https://www.youtube.com/oembed?format=json&url=" +
                  encodeURIComponent(
                    "https://www.youtube.com/watch?v=" + b.video,
                  ),
                { signal: AbortSignal.timeout(3000) },
              );
              if (r.ok) {
                const m = await r.json();
                b.title = m.title;
                b.channel = m.author_name;
              }
            } catch {}
          if (!clean(b.title))
            fail("Não foi possível ler o título. Informe o nome da música.");
        }
        const token = this.act(b) || b.token;
        if (
          b.a === "add" ||
          (b.a === "approve" && !old.queue.find((x) => x.id === b.id)?.approved)
        ) {
          const item =
            b.a === "add"
              ? this.s.queue.at(-1)
              : this.s.queue.find((x) => x.id === b.id);
          if (item?.approved) await this.book({ op: "save", item });
        }
        if (
          b.a === "report" &&
          this.s.current?.duration &&
          this.s.current.duration !== old.current?.duration
        )
          await this.book({
            op: "duration",
            video: this.s.current.video,
            duration: this.s.current.duration,
          }).catch(() => {});
        if (b.a === "beat") {
          const presence = [
            this.online("tv"),
            ...this.s.people.map((x) => this.online(x.id)),
          ].join();
          if (presence !== this.presence) {
            this.presence = presence;
            this.broadcast();
          }
          return json({ ok: true });
        }
        if (b.a === "end") {
          await this.db.deleteAll();
          this.broadcast();
          return json({ ended: true });
        }
        const view = this.view(token);
        if (b.a !== "state") {
          await this.db.put("session", this.s);
          if (["create","reschedule"].includes(b.a)) await this.db.setAlarm(this.s.expires);
          if (b.a === "emoji") {
            const msg = JSON.stringify({
              patch: true,
              serverTime: Date.now(),
              reaction: this.s.reaction,
              cheers: this.s.current.cheers,
              id: this.s.current.id,
            });
            for (const w of this.ctx.getWebSockets())
              try {
                const token = w.deserializeAttachment();
                if (
                  token &&
                  (this.s.screen === token ||
                    this.s.people.some((p) => p.token === token))
                )
                  w.send(msg);
              } catch {}
          } else this.broadcast();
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
    const { book, screen, pin, votes, last, people, finals, ballots, ...v } = s;
    return {
      ...v,
      serverTime: Date.now(),
      tvReady: this.online("tv"),
      chose: !!ballots?.[me?.id],
      voted: !!s.finals?.[me?.id],
      people: people.map(({ token, ...p }) => ({
        ...p,
        online: this.online(p.id),
      })),
      me: me?.id,
      tv,
      pin: me?.id === s.host ? pin : undefined,
    };
  }
  online(k) {
    return Date.now() - (this.beats.get(k) || 0) < 35000;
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
        book:
          /^[0-9a-f-]{36}$/.test(b.book) && typeof b.book === "string"
            ? b.book
            : id(),
        interval: 12,
        palette: ["Neon","Sunset","Tropical","Rock","Ruby","Retrô","Disco","Midnight"].includes(b.palette)?b.palette:"Neon",
        created: now,
        finals: {},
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
        scheduled: Math.max(now,Math.min(+b.scheduled||0,now+30*86400000)),
 expires: Math.max(now,Math.min(+b.scheduled||0,now+30*86400000)) + 12 * 3600000,
        queue: [],
        history: [],
        votes: {},
        last: {},
        pin: code(6),
        pinUntil: now + 300000,
      };
      this.beats.set(person.id, now);
      return person.token;
    }
    const s = this.s;
    if (!s || s.expires <= now) fail("Sala encerrada ou inexistente.");
    if (a === "pair") {
      if (!s.pin || b.pin !== s.pin || now > s.pinUntil)
        fail("PIN incorreto ou expirado. Peça outro ao anfitrião.");
      s.pin = null;
      this.beats.delete("tv");
      return (s.screen = id());
    }
    if (a === "join") {
      if(s.scheduled>now+1800000)fail('A sala abre 30 minutos antes da festa, marcada para '+new Date(s.scheduled).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília).')
      if (s.locked || s.people.length >= s.limit)
        fail("Sala fechada ou lotada.");
      if (
        !name ||
        s.people.some((p) => p.name.toLowerCase() === name.toLowerCase())
      )
        fail("Escolha outro nome.");
      s.people.push(person);
      this.beats.set(person.id, now);
      return person.token;
    }
    const me = s.people.find((p) => p.token === b.token),
      tv = !!b.token && s.screen === b.token,
      host = me?.id === s.host || (!!me && me.id === s.co),
      q = s.queue,
      c = s.current;
    if (!me && !tv) fail("Entre novamente na sala.");
    if (a === "beat") {
      if (me || b.active) this.beats.set(tv ? "tv" : me.id, now);
      if (tv && !b.active) this.beats.delete("tv");
      return;
    }
    if (me) this.beats.set(me.id, now);
    if (a === "state") return;
    if (a === "awake" && tv) {
      this.beats.set("tv", now);
      return;
    }
    if (a === "optIn" && me) {
      me.optIn = !me.optIn;
      return;
    }
    if (
      a === "color" &&
      me &&
      ["🟠", "🟣", "🔴", "🔵", "🟢", "🟡"].includes(b.value)
    ) {
      me.color = b.value;
      return;
    }
    if (
      a === "profile" &&
      me &&
      ["🎤", "🪩", "🎸", "⭐", "🎧", "🎹"].includes(b.value)
    ) {
      me.avatar = b.value;
      return;
    }
    if (a === "up" && me && song?.owner === me.id) {
      const prev = q
        .slice(0, q.indexOf(song))
        .filter((x) => x.owner === me.id)
        .at(-1);
      if (prev) {
        const i = q.indexOf(prev),
          j = q.indexOf(song);
        q[i] = song;
        q[j] = prev;
      }
      return;
    }
    if (a === "away" && me) {
      me.away = !me.away;
      return;
    }
    if (a === "report" && tv && c && c.id === b.id) {
      if (s.live && c.since)
        c.elapsed = (c.elapsed || 0) + Math.min(35000, now - c.since);
      c.since = now;
      s.live = b.state === 1 && s.playing && !s.error;
      c.position = Math.min(86400, Math.max(0, +b.position || 0));
      c.duration = Math.min(
        86400,
        Math.max(0, Math.round(+b.duration || c.duration || 0)),
      );
      if (s.maxMinutes && c.duration > s.maxMinutes * 60) {
        s.error = "Vídeo excede o limite da sala.";
        s.playing = s.live = false;
      }
      return;
    }
    if (a === "choose" && me && s.duel?.until > now) {
      const pair = s.history.slice(0, 2);
      if (
        s.ballots[me.id] ||
        !pair.some((x) => x.id === b.id) ||
        pair.some((x) => [x.owner, x.duet].includes(me.id))
      )
        fail("Voto indisponível.");
      s.ballots[me.id] = b.id;
      s.duel.count[b.id]++;
      return;
    }
    if (a === "final" && me && s.voteUntil > now && s.history[0]?.id === b.id) {
      const x = s.history[0];
      if (
        [x.owner, x.duet].includes(me.id) ||
        s.finals[me.id] ||
        ![1, 2, 3, 4, 5].includes(b.value)
      )
        fail("Voto indisponível.");
      s.finals[me.id] = b.value;
      const values = Object.values(s.finals);
      if (x.base != null)
        x.points = Math.min(
          100,
          Math.round(
            x.base + (2 * values.reduce((a, b) => a + b, 0)) / values.length,
          ),
        );
      return;
    }
    if (
      host &&
      me?.id !== s.host &&
      ["transfer", "end", "co", "kick"].includes(a)
    )
      fail("Somente o anfitrião.");
    if (a === "claim" && me && me.id === s.co && !this.online(s.host)) {
      s.host = me.id;
      s.co = null;
      return;
    }
    const song = q.find((x) => x.id === b.id),
      target = s.people.find((p) => p.id === b.id);
    if (me && a === "add") {
      if (s.closed || (s.maxMinutes && b.duration > s.maxMinutes * 60))
        fail("Pedidos pausados ou duração acima do limite.");
      if (q.length >= 80 || q.filter((x) => x.owner === me.id).length >= s.max)
        fail("Limite da fila atingido.");
      if (q.some((x) => x.video === b.video) || c?.video === b.video)
        fail("Essa música já está na fila ou no palco.");
      const duet = s.people.find((p) => p.id === b.duet && p.id !== me.id);
      q.push({
        id: id(),
        owner: me.id,
        family:host&&!!clean(b.family,20),name:host&&clean(b.family,20)?clean(b.family,20):me.name,
        team: me.team,
        video: b.video,
        duration: b.duration,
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
    } else if (
      a === "emoji" &&
      me &&
      c &&
      b.id === c.id &&
      s.playing &&
      s.live &&
      !s.mute &&
      this.online("tv")
    ) {
      if ([c.owner, c.duet].includes(me.id) || now - s.last[me.id] < 1500)
        fail("Aguarde um pouco ou vote em outra apresentação.");
      const value = [1, 2, 2, 3, 4, 5][b.index];
      if (typeof value !== "number") fail("Reação inválida.");
      const key =
        me.id + "-" + Math.floor(((c.elapsed || 0) + now - c.since) / 15000);
      me.applause = (me.applause || 0) + 1;
      if (!Number.isInteger(b.index)) fail("Reação inválida.");
      s.last[me.id] = now;
      s.votes[key] = Math.max(value, s.votes[key] || 0);
      s.wave = [
        ...(s.wave || []).filter((x) => now - x.time < 3000 && x.id !== me.id),
        { id: me.id, time: now },
      ];
      s.reaction = { time: now, index: b.index, wave: s.wave.length >= 5 };
      c.cheers++;
    } else if (tv && a === "error" && c && b.id === c.id) {
      s.error = "Vídeo indisponível. O anfitrião pode pular a faixa.";
      s.live = false;
      s.playing = false;
    } else if (
      (host || (tv && a === "finish")) &&
      ["skip", "finish"].includes(a) &&
      c &&
      b.id === c.id
    ) {
      const votes = Object.values(s.votes);
      if (a === "finish") {
        const audience = Math.max(
          1,
          s.people.filter(
            (x) =>
              ![c.owner, c.duet].includes(x.id) && this.online(x.id) && !x.away,
          ).length,
        );
        const voters = new Set(Object.keys(s.votes).map((k) => k.slice(0, 36)))
          .size;
        const blocks = new Set(Object.keys(s.votes).map((k) => k.slice(37)))
          .size;
        const elapsed = (c.elapsed || 0) + (s.live ? now - c.since : 0);
        const base =
          !c.collective &&
          s.score &&
          voters >= Math.min(2, audience) &&
          votes.length >= 2
            ? Math.min(
                50,
                (10 * votes.reduce((a, b) => a + b, 0)) / votes.length,
              ) +
              25 * Math.min(1, voters / audience) +
              15 * Math.min(1, blocks / Math.max(1, Math.ceil(elapsed / 15000)))
            : null;
        s.finals = {};
        s.voteUntil = s.score && !c.collective ? now + 8000 : 0;
        s.history.unshift({
          ...c,
          elapsed,
          voters,
          base,
          points: base == null ? null : Math.round(base),
        });
        s.duel = null;
        s.ballots = {};
        if (s.battle && !c.collective) {
          if (
            s.contender === s.history[1]?.id &&
            s.contender &&
            s.history[1].owner !== c.owner
          ) {
            s.duel = {
              until: now + 10000,
              count: { [c.id]: 0, [s.contender]: 0 },
            };
            s.contender = null;
          } else s.contender = c.id;
        }
        s.history.length = Math.min(100, s.history.length);
      }
      s.current = null;
      s.live = false;
      s.wave = [];
      s.error = null;
      s.playing = false;
      s.reaction = null;
      s.nextAt = s.auto ? now + (s.interval || 12) * 1000 : 0;
    } else if (
      !s.break &&
      (host || (tv && s.auto && s.nextAt && now >= s.nextAt)) &&
      a === "start" &&
      !c
    ) {
      if (!this.online("tv")) fail("Conecte a TV e toque em Ativar som.");
      if (s.voteUntil > now || s.duel?.until > now)
        fail("Aguarde o fim da votação.");
      const available = (k) =>
        this.online(k) && !s.people.find((x) => x.id === k)?.away;
      const eligible = q.filter(
        (x) =>
          x.ready &&
          available(x.owner) &&
          x.approved &&
          (!x.duet || (x.accepted && available(x.duet))),
      );
      if (host && b.id && !eligible.some((x) => x.id === b.id))
        fail("Aguarde a confirmação do cantor.");
      const next =
        eligible.find((x) => x.id === b.id && host) ||
        (s.fair &&
          eligible.sort((a, b) => {
            const rank = (x) => s.history.findIndex((y) => y.owner === x.owner && (!x.family&&!y.family || x.name===y.name));
            return (
              (rank(b) < 0 ? 999 : rank(b)) - (rank(a) < 0 ? 999 : rank(a))
            );
          })[0]) ||
        eligible[0];
      if (!next) fail("Nenhuma música liberada.");
      q.splice(q.indexOf(next), 1);
      s.current = {
        ...next,
        collective: !!s.chorus,
        start: now,
        cheers: 0,
        elapsed: 0,
        intro: now + 3000,
      };
      s.live = false;
      s.duel = null;
      s.seek = null;
      s.votes = {};
      s.playing = true;
      s.nextAt = 0;
      s.restart = 0;
    } else if (host) {
      if(a==="reschedule"){
 if(me?.id!==s.host || s.current || s.history.length || s.scheduled<=now || !Number.isSafeInteger(b.scheduled)|| b.scheduled<=now || b.scheduled>now+30*86400000) fail("Escolha uma data futura em até 30 dias antes do início da festa.")
 s.scheduled=b.scheduled
 s.expires=b.scheduled+43200000
 return
}
if (a === "end") {
        this.s = null;
        return;
      } else if (a === "pin") {
        s.pin = code(6);
        s.pinUntil = now + 300000;
      } else if (a === "lock") s.locked = !s.locked;
      else if (
        a === "theme" &&
        ["Palco", "Festa", "Cinema", "Competição"].includes(b.value)
      )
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
      } else if (a === "transfer" && target) {
        s.host = target.id;
        s.co = null;
      } else if (a === "kick" && target && target !== me) {
        if (target.id === s.co) s.co = null;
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
      else if (a === "draw") {
        const pool = s.people.filter((p) => this.online(p.id) && !p.away);
        s.chosen = pool[Math.floor(Math.random() * pool.length)]?.name;
      } else if (a === "pause" && c) {
        if (s.live) c.elapsed += now - c.since;
        s.live = false;
        s.playing = !s.playing;
      } else if (a === "roulette") {
        const pool = s.people.filter((p) => !p.away && p.online && p.optIn);
        if (pool.length < 2) fail("Duas pessoas precisam aceitar no Camarim.");
        const one = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        s.chosen =
          one.name + " + " + pool[Math.floor(Math.random() * pool.length)].name;
      } else if (a === "co" && target && target !== me)
        s.co = s.co === target.id ? null : target.id;
      else if (
        a === "palette" &&
        [
          "Neon",
          "Sunset",
          "Tropical",
          "Rock",
          "Ruby",
          "Retrô",
          "Disco",
          "Midnight",
        ].includes(b.value)
      )
        s.palette = b.value;
      else if (
        [
          "mute",
          "closed",
          "hideQR",
          "eco",
          "break",
          "showRecap",
          "blind",
          "battle",
          "chorus",
        ].includes(a)
      ) {
        s[a] = !s[a];
        if (a === "battle") {
          s.contender = null;
          s.duel = null;
        }
        if (a === "blind" && !s.blind && s.previousFair != null) {
          s.fair = s.previousFair;
          delete s.previousFair;
        }
      } else if (a === "shuffle") {
        const ready = q.filter(
          (x) => x.ready && x.approved && (!x.duet || x.accepted),
        );
        if (!ready.length) fail("Aguardando cantores prontos.");
        const song = ready[Math.floor(Math.random() * ready.length)];
        q.splice(q.indexOf(song), 1);
        q.unshift(song);
        s.chosen = song.name;
        s.blind = true;
        s.previousFair ??= s.fair;
        s.fair = false;
      } else if (a === "interval")
        s.interval = Math.max(10, Math.min(120, +b.value || 12));
      else if (a === "maxMinutes")
        s.maxMinutes = Math.min(120, Math.max(0, +b.value || 0));
      else if (a === "seek" && c)
        s.seek = {
          time: now,
          value: Math.max(0, Math.min(c.duration || 0, +b.value || 0)),
        };
      else if (a === "rescue" && c) {
        s.current = null;
        s.live = s.playing = false;
        s.error = null;
        s.nextAt = 0;
        s.break = true;
      } else if (a === "restart" && c) {
        s.restart++;
        s.live = false;
        c.elapsed = 0;
        c.position = 0;
        s.votes = {};
        s.playing = true;
        s.error = null;
      } else fail("Ação indisponível.");
    } else fail("Ação indisponível.");
  }
}

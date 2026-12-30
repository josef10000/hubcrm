const origin300 = "https://symples-karaoke.hubsymples.workers.dev";
let k300 = null,
  epoch300 = 0;
const kb = (value, label, cls = "") => btn("k300", label, value, cls);
const key300 = (id) => "music-stage-v300-" + id;
const tabs300 = {
  home: "Início",
  room: "Sala",
  songs: "Repertório",
  lists: "Playlists",
  practice: "Ensaio",
  events: "Agenda",
  stats: "Meu palco",
  tv: "TV",
};
const ident300 = () => ({
  ...saved75("identity"),
  name: (saved75("identity")?.name || profile.name || "Cantor").slice(0, 20),
});
function dispose300() {
  epoch300++;
  k300?.dispose?.();
  k300 = null;
  $("#return300")?.remove();
}
function leave300(a) {
  epoch300++;
  if (a !== "karaoke200" && location.hash.startsWith("#karaoke"))
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
  if (k300) badge300(k300, a);
}
function badge300(k, a = view) {
  $("#return300")?.remove();
  if (k !== k300 || !k.s || (a === "karaoke200" && k.tab === "room")) return;
  const place = order400(k.s).findIndex(
    (x) => x.owner === k.s.me || x.duet === k.s.me,
  );
  const text =
    (k.s.current?.name || k.s.title) +
    (place >= 0 ? " · " + (place + 1) + "º na fila" : "");
  const box = document.createElement("div");
  box.id = "return300";
  box.innerHTML = kb("room", "●  Karaokê · " + text + "   ›");
  document.body.append(box);
}
function go300(tab = "home") {
  close();
  navigate("karaoke200", tab || "home");
}
async function init300() {
  if (!onlineMode || !profile?.id)
    throw Error("Conecte-se ao Music para abrir o Karaokê.");
  if (k300 && profile.id !== k300.id) dispose300();
  if (!k300) {
    const k = (k300 = {
      id: profile.id,
      rows: [],
      tab: "home",
      writes: Promise.resolve(),
    });
    k.ready = call("karaoke300")
      .then((data) => {
        k.data = {
          stars: [],
          shows: [],
          events: [],
          lists: [],
          preferences: {},
          ...data,
        };
        return k;
      })
      .catch((e) => {
        if (k300 === k) k300 = null;
        throw e;
      });
  }
  return k300.ready;
}
function save300(k, changes) {
  if (k !== k300 || k.id !== profile?.id) return;
  Object.assign(k.data, changes);
  const patch = structuredClone(changes);
  k.writes = k.writes
    .catch(() => {})
    .then(() =>
      k === k300 && profile?.id === k.id
        ? call("karaoke300", { changes: patch })
        : null,
    );
  k.writes.catch(() => {
    if (k === k300)
      toast("Não foi possível sincronizar o Karaokê. Confira sua conexão.");
  });
  return k.writes;
}
async function book300(k, a = "myBook", extra = {}) {
  const res = await fetch(origin300 + "/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ book: k.data.book, a, ...extra }),
  });
  const data = await res.json();
  if (data.error) throw Error(data.error);
  return data;
}
function pause300() {
  decks.forEach((el) => el.pause());
  if (current) playerUI();
}
function sync300(k, s, room, token) {
  if (k !== k300 || profile?.id !== k.id) return;
  const old = k.s;
  k.s = s;
  localStorage.setItem(
    key300(k.id),
    JSON.stringify({ room, token, expires: s.expires }),
  );
  if (s.playing && !old?.playing) pause300();
  if (
    s.current?.id !== old?.current?.id ||
    !old ||
    JSON.stringify(old.queue) !== JSON.stringify(s.queue) || old.fair!==s.fair || JSON.stringify(old.people)!==JSON.stringify(s.people)
  )
    badge300(k);
  if (
    k.tab === "tv" &&
    view === "karaoke200" &&
    old?.tvReady !== s.tvReady &&
    $("#panel300 h2")
  )
    $("#panel300 h2").textContent = s.tvReady
      ? "TV conectada"
      : "Conecte o palco";
  const songs = s.history.filter((x) => (x.owner === s.me && !x.family) || x.duet === s.me);
  const recent = songs.map((x) => ({
    id: x.id,
    title: x.title,
    room: s.title,
    start: x.start,
    points: x.points,
    cheers: x.cheers,
    partner: x.duet === s.me ? x.name : x.partner,
  }));
  const shows = [
    ...recent,
    ...k.data.shows.filter((x) => !recent.some((y) => y.id === x.id)),
  ].sort((a,b)=>b.start-a.start).slice(0, 400);
  if (
    !privateM &&
    recent.length &&
    JSON.stringify(shows) !== JSON.stringify(k.data.shows)
  )
    save300(k, { shows });
  const p = s.people.find((p) => p.id === s.me);
  if (p && old && p.avatar !== old.people.find((x) => x.id === s.me)?.avatar)
    save300(k, { preferences: { ...k.data.preferences, avatar: p.avatar } });
}
function clearRoom300(k, forget = true) {
  if (k !== k300) return;
  k.dispose?.();
  k.dispose = null;
  k.s = null;
  k.host = null;
  k.controller = null;
  if (forget) localStorage.removeItem(key300(k.id));
  badge300(k);
}
function mount300(k) {
  const host = (k.host = document.createElement("div")),
    shadow = host.attachShadow({ mode: "open" });
  host.className = "room300";
  shadow.innerHTML =
    "<style>" +
    roomCSS300 +
    ' :host{display:block}#tabs{position:static!important;display:flex!important;flex-wrap:wrap;border-radius:18px!important;padding:6px!important;width:100%;box-shadow:none}#tabs button{min-height:40px!important;flex:auto}#tabs button:before{display:none!important}.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}.hero{padding:24px}.hero h1{font-size:clamp(26px,4vw,48px)}#notice{bottom:32vh}#root{--glow:var(--personal)}.hero:has(+ form){display:none} #status{display:none} .card{box-shadow:none} #lights{z-index:2147483646} input{min-width:0}</style><div id="surface"><div id="status"></div><div id="root"></div><div id="notice" role="status"></div></div>';
  const surface = shadow.getElementById("surface");
  surface.addEventListener("keydown", (e) => e.stopPropagation());
  const timers = [],
    identity = ident300();
  const bridge = {notify:toast,
    name: identity.name,
    title: k.draftTitle || "Noite de " + identity.name,
    scheduled: k.schedule || 0,
    code: k.code,
    avatar: Math.max(
      0,
      ["🎤", "🪩", "🎸", "⭐", "🎧", "🎹"].indexOf(
        k.data.preferences.avatar || identity.symbol,
      ),
    ),
    palette: k.data.preferences.palette || "Neon",
    family: me.owner
      ? (me.profiles || [])
          .filter((p) => p.id !== profile.id)
          .map((p) => String(p.name).slice(0, 20))
      : [],
    update: (...args) => {
      if (!bridge.disposed) sync300(k, ...args);
    },
    end: () => {
      if (!bridge.disposed) {
        clearRoom300(k);
        if (view === "karaoke200") go300();
        else toast("Sala encerrada.");
      }
    },
  };
  const store = {
    getItem(key) {
      if (key === "musicBook250") return k.data.book;
      if (key === "karaoke-stars") return JSON.stringify(k.data.stars);
      return localStorage.getItem(key300(k.id) + ":" + key);
    },
    setItem(key, v) {
      if (key === "musicBook250") {
        if (k.data.book !== v) save300(k, { book: v });
        return;
      }
      if (key === "karaoke-stars") {
        save300(k, { stars: JSON.parse(v) });
        return;
      }
      if (key.startsWith("karaoke-user-") || key === "last250") return;
      localStorage.setItem(key300(k.id) + ":" + key, v);
    },
    removeItem: (key) => localStorage.removeItem(key300(k.id) + ":" + key),
  };
  const scope = {
    getElementById: (id) => shadow.getElementById(id),
    querySelector: (q) => shadow.querySelector(q),
    createElement: (tag) => document.createElement(tag),
    body: surface,
    get hidden() {
      return document.hidden;
    },
    addEventListener: (...args) => shadow.addEventListener(...args),
    set onclick(f) {
      surface.onclick = f;
    },
    set onsubmit(f) {
      surface.onsubmit = f;
    },
    set onchange(f) {
      surface.onchange = f;
    },
  };
  const url = new URL(origin300);
  const loc = {
    host: url.host,
    origin: url.origin,
    pathname: "/music",
    search: "",
    replace: bridge.end,
    reload: bridge.end,
  };
  k.controller = installRoom300(
    bridge,
    scope,
    loc,
    store,
    store,
    (path, options) => fetch(origin300 + path, options),
    (fn, ms) => timers.push(setInterval(fn, ms)),
  );
  k.dispose = () => {
    bridge.disposed = true;
    timers.forEach(clearInterval);
    k.controller.stop();
    host.remove();
  };
  return host;
}
function session300(k) {
  try {
    const x = JSON.parse(localStorage.getItem(key300(k.id)));
    return x?.expires > Date.now() ? x : null;
  } catch {
    return null;
  }
}
async function room300(k, mode, session) {
  if (!k.host) {
    if(typeof installRoom300!=='function')await script4000('/music-room4000.js')
    if(k!==k300||view!=='karaoke200'||(k.tab!=='room'&&!session)||k.host)return
    mount300(k);
    try {
      await k.controller.open(mode, session);
      const form=k.host.shadowRoot.querySelector("#create")
      if(form)preview402(form)
    } catch (e) {
      clearRoom300(k, /novamente|encerrada|inexistente/.test(e.message));
      throw e;
    }
  }
  if (k === k300 && k.tab === "room" && view === "karaoke200") {
    const panel = $("#panel300");
    if (!panel) return;
    panel.replaceChildren(k.host);
    if (!k.s)
      panel.insertAdjacentHTML(
        "afterbegin",
        row(
          kb("create", "Criar sala") +
            kb("join", "Entrar com código") +
            kb("import", "Vincular repertório anterior"),
        ),
      );
  }
}
function round2(k){
 const d=modal('<h2>Roteiro da noite</h2><p>Distribua os vídeos desta seleção entre os participantes. Cada pedido só entra na sala quando você o envia.</p><label>Um nome por linha<textarea rows="4" maxlength="700"></textarea></label><button class="hot" data-build>Sortear ordem</button><section class="teams2"></section>')
 const area=d.querySelector('textarea'),box=d.querySelector('.teams2')
 area.value=(k.people2||[]).join('\n')
 d.querySelector('[data-build]').onclick=()=>{
  const people=unique(area.value.split('\n').map(n=>n.trim().slice(0,30)).filter(Boolean)).slice(0,50)
  if(!people.length)return toast('Digite pelo menos um nome.')
  k.people2=people
  const songs=shuffle(unique(k.rows.map(x=>x.video))).map(id=>k.rows.findIndex(x=>x.video===id))
  const order=shuffle([...people])
  box.innerHTML='<small>'+songs.length+' na seleção · '+people.length+' participantes</small>'
  songs.slice(0,50).forEach((index,n)=>{
   const item=k.rows[index]
   const card=document.createElement('article')
   card.innerHTML='<small>'+String(n+1).padStart(2,'0')+' · '+esc(order[n%order.length])+'</small><b>'+esc(item.title)+'</b>'+row(kb('play:'+index,'Ensaiar')+(k.s?kb('send:'+index,'Pedir em meu nome'):'')+'<button data-done aria-pressed="false">Concluir</button>')
   const done=card.querySelector('[data-done]')
   done.onclick=()=>{const checked=done.getAttribute('aria-pressed')!=='true';done.setAttribute('aria-pressed',String(checked));done.textContent=checked?'Concluída ✓':'Concluir'}
   box.append(card)
  })
 }
}
function roulette2000(k,reset=false){
 if(!k.rows?.length)return toast('Escolha um repertório primeiro.')
 const uniqueVideos=new Map()
 k.rows.forEach((x,i)=>{if(x.video)uniqueVideos.set(x.video,i)})
 if(reset||!k.draw2000)k.draw2000=new Set()
 const options=[...uniqueVideos.keys()].filter(id=>!k.draw2000.has(id))
 if(!options.length){
  if(!uniqueVideos.size)return toast('Sem vídeos disponíveis.')
  return modal('<h2>Rodada completa</h2><p>Todos os vídeos desta seleção já saíram.</p>'+kb('restart2000','Começar outra rodada','hot'))
 }
 const video=options[Math.floor(Math.random()*options.length)]
 k.draw2000.add(video)
 const index=uniqueVideos.get(video),track=k.rows[index]
 const d=modal('<small>ROLETA · '+(options.length-1)+' restantes</small><h2>'+esc(track.title)+'</h2><p>'+esc(track.channel||'Karaokê')+'</p>'+row(kb('play:'+index,'Ensaiar','hot')+(k.s?kb('send:'+index,'Adicionar à fila'):'')+kb('draw2000','Sortear novamente')))
 d.addEventListener('click',e=>{if(e.target.closest('[data-v^="send:"]'))d.close()})
}
function cards300(k, items) {
  k.rows = items;
  return (
    (items.length>1?'<div class="draw2000">'+kb('draw2000','Roleta musical')+kb('round2','Roteiro da noite')+'<small>Sem repetir nesta rodada</small></div>':'')+
    '<div class="tiles300">' +
    items
      .map(
        (x, i) =>
          `<article><img src="https://i.ytimg.com/vi/${esc(x.video)}/mqdefault.jpg" loading="lazy" alt=""><b>${esc(x.title)}</b><small>${esc(x.channel || "Karaokê")} ${x.duration ? " · " + fmt(x.duration) : ""}</small>${row(kb("play:" + i, "Ensaiar") + kb("store:" + i, "Opções") + (k.s ? kb("send:" + i, "+ Fila") : ""))}</article>`,
      )
      .join("") +
    "</div>"
  );
}
async function lookup300(k, external = false, more = false, offset = 0) {
  const node = $("#matches300");
  if (!node) return;
  const seq = (k.seq = (k.seq || 0) + 1),
    query = $("#q300")?.value || "";
  node.textContent = "Procurando…";
  try {
    const data = await book300(k, external ? "mySearch" : "myBook", {
      query,
      more,
      offset,
    });
    if (!node.isConnected || seq !== k.seq) return;
    node.innerHTML =
      `<p>${data.source === "catalog" ? "Repertório · " + data.total + " vídeos salvos" : data.source === "cache" ? "YouTube · cache" : "YouTube"}</p>` +
      cards300(k, data.items) +
      (data.items.length
        ? ""
        : "<p>Nenhum resultado. Cole um link ou procure outra versão.</p>") +
      row(
        (offset ? kb("page:" + (offset - 12), "Anterior") : "") +
          (data.more ? kb("page:" + (offset + 12), "Próxima") : "") +
          (external && data.source === "catalog"
            ? kb("other", "Outras versões no YouTube")
            : ""),
      );
  } catch (e) {
    node.textContent = e.message;
  }
}
async function render300(v) {
  const version = ++epoch300;
  const tab = Object.hasOwn(tabs300, v) ? v : "home";
  history.replaceState(history.state, "", "#karaoke=" + tab);
  main.innerHTML = '<div class="k300"><p>Preparando o palco…</p></div>';
  try {
    const k = await init300();
    if (version !== epoch300 || k !== k300) return;
    k.tab = tab;
    if (tab !== "room" && !k.host && session300(k))
      room300(k, "join", session300(k)).catch((e) => toast(e.message));
    const identity = ident300();
    const stageIcon = path => '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    const icons = {
      home:"M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4m-4 0h8",
      songs:"M9 17V5l12-2v12M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 9l12-2",
      stats:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a8 6 0 0 1 16 0v1",
      wake900:"M5 4h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M8 21h8M12 18v3M9 12l3-3 3 3",
      send900:"M12 15V3m-4 4 4-4 4 4M5 11H4v8q0 2 2 2h12q2 0 2-2v-8h-1"
    };
    const stageButton = (id,label,action=false) =>
      '<button type="button" data-a="'+(action?id:"k300")+'" data-v="'+(action?"":id)+'" aria-label="'+label+'" title="'+label+'"'+(tab===id?' aria-current="page"':'')+'>'+
      (icons[id]?stageIcon(icons[id]):'')+'<span>'+label+'</span></button>';
    const actions = ["home","room","tv"].includes(tab)
      ? '<div class="stageTools">'+stageButton("wake900","Tela ativa",true)+stageButton("send900","Compartilhar",true)+'</div>' : '';
    main.innerHTML = '<div class="k300"><div class="stageTop"><div class="khead">'+avatar95(identity)+
      '<div class="stageIdentity"><small>Symples Music <span>·</span> '+esc(identity.name)+'</small><h1>Karaokê</h1></div>'+actions+
      '</div><div role="navigation" class="stageNav" aria-label="Karaokê"><div>'+["home","songs","stats"].map((id,i)=>stageButton(id,["Palco","Repertório","Meu palco"][i])).join("")+
      '</div><div>'+["room","events","tv","lists","practice"].map(id=>stageButton(id,tabs300[id])).join("")+
      '</div></div></div><section id="panel300"></section></div>';
    const panel = $("#panel300"),
      d = k.data;
    badge300(k);
    if (tab === "room") {
      const mode = k.mode || "join",
        resume = k.resume || session300(k);
      k.mode = null;
      k.resume = null;
      return await room300(k, mode, resume);
    }
    if (tab === "home") {
      panel.innerHTML = `<section class="hero300"><small>PALCO • AO VIVO</small><h2>Hoje o palco é seu.</h2><p>Reúna a turma ou ensaie no seu tempo.</p>${row(k.s || session300(k) ? kb("room", "Retomar sala", "hot") : kb("create", "Criar sala", "hot") + kb("join", "Entrar com código"))}</section><div class="ksection"><h2>Mais pedidas</h2>${kb("songs", "Meu repertório")}</div><div id="top300">Carregando repertório…</div><div class="ksection"><h2>Últimas apresentações</h2>${kb("stats", "Histórico de festas")}</div>${recent300(d.shows.slice(0, 3))}`;
      const node = $("#top300");
      const list = await book300(k);
      if (node.isConnected)
        node.innerHTML = list.items.length
          ? cards300(k, list.items.slice(0, 4))
          : row(
              kb("songs", "Adicionar a primeira música") +
                kb("import", "Vincular repertório anterior"),
            );
    } else if (tab === "songs" || tab === "practice") {
      panel.innerHTML =
        "<h2>" +
        (tab === "practice" ? "Ensaio individual" : "Seu repertório") +
        '</h2><div class="find300"><input id="q300" type="search" placeholder="Música, artista ou canal" aria-label="Pesquisar repertório">' +
        kb("search", "Buscar no YouTube") +
        kb("link", "+ Link") +
        '</div><div id="matches300"></div>';
      const linked=d.preferences.versions?.[k.track400]
 if(k.track400&&byId.has(k.track400)){
 const anchor=document.createElement("div")
 anchor.className="anchor400"
 anchor.innerHTML="<b>"+esc(byId.get(k.track400).title)+"</b>"+(linked?kb("linked","Ensaiar versão salva"):"<small>Escolha uma versão em Opções</small>")+kb("unlink400","Sair da seleção")
 panel.prepend(anchor)
 }
 const q = $("#q300");
      q.value = k.query || "";
      k.query = "";
      let delay;
      q.oninput = () => {
        clearTimeout(delay);
        delay = setTimeout(() => {
          if (q.isConnected) lookup300(k);
        }, 240);
      };
      q.onkeydown = (e) => {
        if (e.key === "Enter") lookup300(k);
      };
      await lookup300(k);
    } else if (tab === "lists") {
      panel.innerHTML =
        '<div class="ksection"><h2>Playlists de karaokê</h2>' +
        kb("newlist", "+ Criar") +
        "</div>" +
        row(
          kb("list:-1", "Favoritas · " + d.stars.length) +
            d.lists
              .map((l, i) => kb("list:" + i, l.name + " · " + l.items.length))
              .join(""),
        ) +
        '<div id="list300"></div>';
      list300(k, k.list ?? -1);
    } else if (tab === "events") {
      panel.innerHTML = `<h2>Próximas festas</h2><form id="event300"><label>Nome da festa<input name="title" required maxlength="32" placeholder="Sábado em família"></label><label>Data e horário local<input name="time" required type="datetime-local"></label><label>Tema<select name="palette">${["Neon", "Sunset", "Tropical", "Rock", "Ruby", "Retrô", "Disco", "Midnight"].map((p) => "<option>" + p + "</option>").join("")}</select></label><button class="hot">Agendar festa</button></form><p>Agende com até 30 dias de antecedência. Os convidados entram 30 minutos antes.</p>${d.events
        .filter((e) => e.expires > Date.now())
        .map(
          (e) =>
            '<article class="ksection"><div><b>' +
            esc(e.title) +
            "</b><p>" +
            new Date(e.scheduled).toLocaleString("pt-BR") +
            "</p></div>" +
            row(
              kb("invite:" + e.room, "Compartilhar") +
                kb("event:" + e.room, "Abrir sala")+kb("calendar:"+e.room,"Calendário")+(e.scheduled>Date.now()?kb("change:"+e.room,"Reagendar")+kb("cancel:"+e.room,"Cancelar festa"):""),
            ) +
            "</article>",
        )
        .join("")}`;
      $("#event300").onsubmit = async (e) => {
        e.preventDefault();
        const form = e.target,
          values = Object.fromEntries(new FormData(form)),
          scheduled = Date.parse(values.time);
        if (
          !(scheduled > Date.now() && scheduled <= Date.now() + 30 * 86400000)
        )
          return toast("Escolha uma data nos próximos 30 dias.");
        form.querySelector("button").disabled = true;
        try {
          const result = await book300(k, "create", {
            name: identity.name,
            scheduled,
            palette: values.palette,
            title: values.title,
            auto: true,
            score: true,
            approval: true,
            fair: true,
          });
          const event = {
            title: result.view.title,
            room: result.view.room,
            token: result.token,
            expires: result.view.expires,
            scheduled,
          };
          await save300(k, {
            events: [
              event,
              ...d.events.filter((x) => x.expires > Date.now()),
            ].slice(0, 30),
          });
          if (k === k300) go300("events");
        } catch (err) {
          toast(err.message);
          form.querySelector("button").disabled = false;
        }
      };
    } else if (tab === "stats") {
      const shows = d.shows,
        points = shows.filter((x) => x.points != null),
        best = Math.max(0, ...points.map((x) => x.points));
      const freq = (key) => {
        const m = new Map();
        for (const x of shows)
          if (x[key]) m.set(x[key], (m.get(x[key]) || 0) + 1);
        return esc([...m].sort((a, b) => b[1] - a[1])[0]?.[0] || "—");
      };
      panel.innerHTML =
        '<h2>Meu palco</h2><div class="metrics300">' +
        [
          ["Apresentações", shows.length],
          ["Recorde", points.length ? best : "—"],
          ["Reações", shows.reduce((a, x) => a + x.cheers, 0)],
          ["Dupla favorita", freq("partner")],
          ["Mais cantada", freq("title")],
        ]
          .map(
            ([a, b]) =>
              "<article><small>" + a + "</small><b>" + b + "</b></article>",
          )
          .join("") +
        "</div><h2>Conquistas</h2>" +
        row(
          (shows.length
            ? "🎤 Estreia"
            : "Cante para desbloquear sua primeira conquista.") +
            (best >= 90 ? " · 🏆 Estrela da noite" : "") +
            (shows.some((x) => x.partner) ? " · Dueto" : "") +
            (shows.length >= 10 ? " · Veterano" : ""),
        ) +
        "<h2>Histórico</h2>" +
        recent300(shows.slice(0,k.limit400||12))+(shows.length>(k.limit400||12)?kb("more400","Ver mais apresentações"):"");
    } else if (tab === "tv") {
      panel.innerHTML =
        '<section class="hero300"><small>TRANSMISSÃO</small><h2>' +
        (k.s?.tvReady ? "TV conectada" : "Conecte o palco") +
        "</h2><p>Abra o palco na TV ou em uma segunda janela por HDMI. Na sala, use TV e convite para gerar o PIN. Selecione Ativar som na TV.</p>" +
        row(
          '<a target="_blank" rel="noopener" href="' +
            origin300 +
            "/palco" +
            (k.s ? "?room=" + k.s.room : "") +
            '">Abrir palco ↗</a>' +
            kb("room", "Sala e PIN"),
        ) +
        "</section>";
    }
  } catch (e) {
    if (version === epoch300)
      main.innerHTML =
        "<h2>Karaokê</h2><p>" +
        esc(e.message) +
        "</p>" +
        kb("home", "Tentar novamente");
  }
}
function recent300(shows) {
  return (
    shows
      .map(
        (x) =>
          '<article class="ksection"><div><b>' +
          esc(x.title) +
          "</b><small>" +
          esc(x.room) +
          " · " +
          new Date(x.start).toLocaleDateString("pt-BR") +
          "</small></div><b>" +
          (x.points ?? "—") +
          "</b></article>",
      )
      .join("") || "<p>Suas apresentações aparecerão aqui.</p>"
  );
}
function list300(k, i) {
  const list = k.data.lists[i],
    node = $("#list300");
  k.list = list ? i : -1;
  node.innerHTML =
    '<div class="ksection"><h2>' +
    esc(list?.name || "Favoritas") +
    "</h2>" +
    (list ? row(kb("rename", "Editar") + kb("delete", "Excluir")) : "") +
    "</div>" +
    cards300(k, list?.items || k.data.stars) +
    kb("songs", "Explorar repertório");
}
async function action300(value) {
  const k = await init300();
  if (k !== k300) return;
  const [a, id] = value.split(":"),
    i = Number(id),
    x = k.rows[i],
    d = k.data;
  if(a==='round2')return round2(k)
  if(a==='draw2000'||a==='restart2000')return roulette2000(k,a==='restart2000')
  if (Object.hasOwn(tabs300, a)) return go300(a);
  if(a==="more400"){k.limit400=(k.limit400||12)+12;return go300("stats")}
 if(["calendar","change","cancel"].includes(a)){
 const e=d.events.find(x=>x.room===id)
 if(!e)return
 if(a==="calendar"){
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z"
 const link=document.createElement("a")
 link.href=URL.createObjectURL(new Blob([["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Symples//Music//PT","BEGIN:VEVENT","UID:"+id+"-"+e.scheduled+"@symples","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(e.scheduled),"DURATION:PT2H","SUMMARY:"+e.title.replace(/[\r\n,;\\]/g," "),"URL:"+origin300+"/sala?room="+id,"END:VEVENT","END:VCALENDAR",""].join("\r\n")],{type:"text/calendar"}))
 link.download="karaoke.ics";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return
 }
 const time=new Date(e.scheduled)
 const answer=await ask400(a==="cancel",a==="cancel"?"Cancelar a festa e invalidar o convite?":"Nova data e hora",new Date(+time-time.getTimezoneOffset()*60000).toISOString().slice(0,16),"datetime-local")
 if(!answer||k!==k300)return
 const result=await book300(k,a==="cancel"?"end":"reschedule",{room:id,token:e.token,scheduled:Date.parse(answer)})
 await save300(k,{events:a==="cancel"?d.events.filter(x=>x!==e):d.events.map(x=>x===e?{...x,scheduled:result.view.scheduled,expires:result.view.expires}:x)})
 return go300("events")
 }
 if(a==="bind"&&x&&k.track400){
 await save300(k,{preferences:{...d.preferences,versions:{...d.preferences.versions,[k.track400]:x}}})
 close();toast("Versão vinculada à faixa");return go300("songs")
 }
 if (a === "track") {
 k.track400=value.slice(6);
    const t = byId.get(value.slice(6));
    k.query = [t?.title, t?.artist].filter(Boolean).join(" ");
    return go300("songs");
  }
  if (a === "create" || a === "join" || a === "event") {
    if (
      k.s &&
      (!id || id !== k.s.room) &&
      !(await ask400(true,"Desconectar da sala atual neste aparelho?"))
    )
      return;
    clearRoom300(k);
    k.mode = a;
    k.resume = d.events.find((x) => x.room === id);
    return go300("room");
  }
  if (a === "invite") {
    const url = origin300 + "/sala?room=" + id;
    if (navigator.share)
      await navigator.share({ title: "Symples Karaokê", url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast("Convite copiado");
    }
    return;
  }
  if (a === "search" || a === "other" || a === "page")
    return lookup300(k, a !== "page", a === "other", a === "page" ? i : 0);
  if (a === "import") {
    const book = (await ask400(false,
      "Cole o código privado do repertório anterior. Guarde antes o código atual para poder voltar.",
      d.book,
    ))?.trim();
    if (!book || book === d.book) return;
    if (!/^[a-f0-9-]{36}$/.test(book)) return toast("Código inválido.");
    await save300(k, { book });
    return go300("songs");
  }
  if (a === "link") {
    const link = (await ask400(false,"Link de um vídeo autorizado do YouTube"))?.trim();
    if (!link) return;
    const title = (await ask400(false,"Nome da música"))?.trim();
    if (title) {
      await book300(k, "mySave", { link, title });
      go300("songs");
    }
    return;
  }
  if(a==="unlink400"){k.track400=null;return go300("songs")}
 if(a==="linked"){k.rows.push(d.preferences.versions[k.track400]);return action300("play:"+(k.rows.length-1))}
 if (a === "play" && x) {
    if (k.s?.playing) return toast("Pause a apresentação antes de ensaiar.");
    pause300();
    modal(
      "<h2>" +
        esc(x.title) +
        '</h2><iframe style="border:0;width:100%;aspect-ratio:16/9;min-height:210px" title="Ensaio individual" allowfullscreen allow="fullscreen; encrypted-media" src="https://www.youtube.com/embed/' +
        encodeURIComponent(x.video) +
        '?playsinline=1"></iframe>',
      "practice300",
    );
    return;
  }
  if (a === "send" && x && k.s) {
    if (await k.controller.add(x)) {
      toast("Pedido enviado");
      go300("room");
      k.controller.tab("fila");
    } else go300("room");
    return;
  }
  if (a === "list") return list300(k, i);
  if (["newlist", "rename", "delete", "remove", "append"].includes(a)) {
    const lists = structuredClone(d.lists);
    if (a === "append") {
      const l = lists[+value.split(":")[2]];
      if (!l.items.some((y) => y.video === x.video)) l.items.push(x);
    } else if (a === "remove") lists[k.list].items.splice(i, 1);
    else if (a === "delete") {
      if (!(await ask400(true,"Excluir esta playlist?"))) return;
      lists.splice(k.list, 1);
      k.list = -1;
    } else {
      const name = (await ask400(false,
        "Nome da playlist",
        a === "rename" ? lists[k.list].name : "",
      ))
        ?.trim()
        .slice(0, 60);
      if (!name) return;
      if (a === "newlist") {
        k.list = lists.length;
        lists.push({ name, items: [] });
      } else lists[k.list].name = name;
    }
    await save300(k, { lists });
    close();
    if (k.tab === "lists") go300("lists");
    else toast("Playlist atualizada");
    return;
  }
  if (!x) return;
  const starred = d.stars.some((y) => y.video === x.video);
  if(a==="rate400"){
 const stars=Number(value.split(":")[2])
 await save300(k,{preferences:{...d.preferences,ratings:{...d.preferences.ratings,[x.video]:stars}}})
 close();toast("Sua avaliação foi salva");return
 }
 if (a === "star") {
    await save300(k, {
      stars: starred
        ? d.stars.filter((y) => y.video !== x.video)
        : [x, ...d.stars].slice(0, 100),
    });
    close();
    if (k.tab === "lists") go300("lists");
    else toast("Favoritas atualizadas");
  } else if (a === "store") {
    modal(
      "<h2>" +
        esc(x.title) +
        "</h2><small>Qualidade desta versão</small>" +
        row([1,2,3,4,5].map(n=>kb("rate400:"+i+":"+n,n+" ★",n===d.preferences.ratings?.[x.video]?"hot":"")).join(""))+
        row(
          (k.track400?kb("bind:"+i,"Vincular à faixa"):"")+kb("star:" + i, starred ? "Remover das favoritas" : "Favoritar") +
            kb("save:" + i, "Salvar no repertório") +
            (k.tab === "lists" && k.list >= 0
              ? kb("remove:" + i, "Retirar da playlist")
              : ""),
        ) +
        "<h3>Adicionar à playlist</h3>" +
        row(
          d.lists.map((l, n) => kb("append:" + i + ":" + n, l.name)).join("") +
            kb("newlist", "Criar playlist"),
        ),
    );
  } else if (a === "save") {
    await book300(k, "mySave", {
      link: "https://youtu.be/" + x.video,
      title: x.title,
    });
    close();
    toast("Salva no repertório");
  }
}

function resume300() {
  if (
    !profile?.id ||
    !onlineMode ||
    view === "karaoke200" ||
    !session300({ id: profile.id })
  )
    return;
  init300()
    .then((k) => {
      if (k === k300 && !k.host && session300(k))
        return room300(k, "join", session300(k));
    })
    .catch((e) => toast(e.message));
}
document.addEventListener(
  "play",
  (e) => {
    if (k300?.s?.playing && decks.includes(e.target)) {
      e.target.pause();
      toast("Pause o palco para ouvir sua biblioteca.");
    }
  },
  true,
);
function order400(state){
 const rank=x=>{const n=state.history.findIndex(y=>y.owner===x.owner&&(!x.family&&!y.family||x.name===y.name));return n<0?Infinity:n}
 const q=state.queue.filter(x=>x.ready&&x.approved&&(!x.duet||x.accepted)&&[x.owner,x.duet].filter(Boolean).every(id=>state.people.some(p=>p.id===id&&p.online&&!p.away)))
 return state.fair?q.sort((a,b)=>rank(b)-rank(a)):q
}

function ask400(confirmOnly,title,value="",type="text"){
 return new Promise(resolve=>{
 const dialog=document.createElement("dialog")
 dialog.className="ask400"
 dialog.innerHTML='<form method="dialog"><label><strong></strong><input required></label><footer><button type="button">Voltar</button><button class="hot">Confirmar</button></footer></form>'
 dialog.querySelector("strong").textContent=title
 const input=dialog.querySelector("input")
 input.type=type;input.value=value;input.disabled=input.hidden=confirmOnly
 dialog.querySelector("button").onclick=()=>dialog.close()
 dialog.querySelector("form").onsubmit=e=>{e.preventDefault();dialog.close("yes")}
 dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="yes"?(confirmOnly?true:input.value):null)}
 dialog.onkeydown=e=>e.stopPropagation()
 document.body.append(dialog);dialog.showModal()
 })
}

function preview402(form){
 const grid=form.parentElement
 grid.classList.add("setup402")
 const side=document.createElement("aside")
 side.innerHTML='<div class="box"><small>PRÉVIA DA SALA</small><h2></h2><p></p><div class="metrics"><div>Capacidade<b></b></div><div>Por pessoa<b></b></div></div></div><div class="box stage"><small>PRÉVIA DO PALCO</small><h3></h3><p></p><small>TV + CELULAR</small></div>'
 const preview=document.createElement('details')
 preview.innerHTML='<summary>Ver prévia da sala</summary>'
 preview.append(side)
 grid.append(preview)
 const style=document.createElement("style")
 style.textContent='.grid.setup402{display:grid;grid-template-columns:minmax(0,1fr);max-width:760px;margin-inline:auto;gap:20px;align-items:start;margin-top:18px;container-type:normal}.setup402>.hero{display:none}.setup402 #create,.setup402 .box{padding:clamp(14px,2vw,26px);margin:0;background:#1c1c22;border:1px solid #ffffff12;border-radius:18px;color:#fafafd;min-width:0}.setup402 summary{cursor:pointer;padding:14px 0}.setup402 aside{position:static;transform:none;padding:0;background:none;display:grid;gap:16px;min-width:0}.setup402 h2,.setup402 h3{overflow-wrap:anywhere;margin:10px 0;font-size:clamp(20px,2vw,28px)}.setup402 small{letter-spacing:.14em;font-size:11px;color:#bcbaca}.setup402 p{color:#c1bfca;overflow-wrap:anywhere}.setup402 .metrics,.setup402 .rules{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.setup402 .metrics div,.setup402 .rules label{border:1px solid #ffffff14;border-radius:12px;padding:12px;font-size:13px}.setup402 .metrics b{display:block;font-size:18px;margin-top:8px}.setup402 .stage{background:radial-gradient(ellipse at 100% 0,#452637,transparent 75%),#18181e}.setup402 #create input:not([type=checkbox]),.setup402 select{background:#16161b;border:1px solid #ffffff18;min-height:46px;border-radius:12px;color:white;width:100%;font-size:16px}.setup402 #create .primary{background:white;color:#16161b;border-radius:32px}.setup402 .rules label{margin:0;display:flex;align-items:center;gap:8px;min-height:46px}.setup402 .rules input{accent-color:#ff7967;flex:none}.setup402 .rules label:last-child{grid-column:1/-1}.setup402 .two>*{min-width:0}.setup402 #create>h2{display:flex;justify-content:space-between;align-items:center}.setup402 #create>h2:after{content:"12 H";font:12px monospace;color:#bcbaca}@media(max-width:920px){.grid.setup402{grid-template-columns:minmax(0,1fr)}.setup402 #create .primary{width:100%;margin-top:8px}}@media(max-width:520px){.setup402 .rules{grid-template-columns:1fr}.setup402 .metrics b{font-size:15px}.setup402 #create .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}'
 form.getRootNode().append(style)
 const checks=[...form.querySelectorAll('input[type=checkbox]')].map(x=>x.closest('label'))
 const group=document.createElement('div');group.className='rules'
 checks[0].before(group);group.append(...checks)
 const update=()=>{
 const f=form.elements
 side.querySelector('h2').textContent=f.title.value.trim()||'Nova sala'
 side.querySelector('p').textContent=[f.avatar.selectedOptions[0]?.textContent,f.name.value||'Anfitrião',f.teams.checked?'Equipe '+f.team.value:'Individual'].join(' · ')
 const [limit,max]=side.querySelectorAll('b')
 limit.textContent=f.limit.value+' pessoas'
 max.textContent=f.max.value+(f.max.value==='1'?' faixa':' faixas')
 side.querySelector('h3').textContent=f.score.checked?'A torcida dá a nota':'Palco livre'
 side.querySelector('.stage p').textContent=[f.fair.checked?'Vezes alternadas':'Ordem de chegada',f.approval.checked?'Pedidos com aprovação':'Pedidos livres',f.auto.checked?'Avanço automático':'Avanço manual'].join(' · ')
 }
 form.addEventListener('input',update);form.addEventListener('change',update);update()
}

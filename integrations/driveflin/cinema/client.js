"use strict";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  nav = $("nav"),
  esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (k) => "&#" + k.charCodeAt(0) + ";");
let me,
  profile,
  library,
  timer,
  toastTimer,
  install,
  screen = "";
const label = /TV|SmartTV|Tizen|WebOS/i.test(navigator.userAgent)
  ? "Televisão"
  : /Android|iPhone/i.test(navigator.userAgent)
    ? "Celular ou tablet"
    : "Computador";
let code = location.hash
  .slice(1)
  .replace(/[^0-9a-f]/gi, "")
  .slice(0, 10);
const activating = location.pathname === "/ativar";
function toast(msg) {
  $(".notice").textContent = msg;
  globalThis.SymplesUI?.play($(".notice"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($(".notice").textContent = ""), 6500);
}
async function api(op, data) {
  const r = await fetch(
    "/cinema/" + op,
    data
      ? {
          method: "POST",
          headers: { "X-Cinema": "1", "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const v = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && op !== "login" && op !== "me")
      location.replace("/");
    throw Object.assign(Error(v.error || "Falha ao acessar o cinema. Tente de novo."),{status:r.status});
  }
  return v;
}
const button = (a, title, v = "", style = "") =>
  '<button class="' +
  style +
  '" data-action="' +
  a +
  '" data-value="' +
  esc(v) +
  '">' +
  title +
  "</button>";
function draw(content, links = "") {
  document.body.classList.toggle('economy40',!!profile&&typeof economy40==='function'&&!!economy40())
  if (document.body.classList.contains("watch6")) {
    if (festival9?.queue[0] === $("video")?.dataset.item) festival9 = null;
    sleep9 = false;
  }
  document
    .querySelectorAll("track[data-local]")
    .forEach((t) => URL.revokeObjectURL(t.src));
  cleanup();
  cleanup = () => {};
  clearTimeout(autotrailer);
  $(".brand span").textContent = me?.style?.name || "Symples Play";
  document.documentElement.style.setProperty(
    "--coral",
    me?.style?.color || "#ff905f",
  );
  window.onpagehide = null;
  clearTimeout(timer);
  document.body.classList.remove("watch6");
  main.style.background = "";
  document.body.dataset.shape = me?.style?.shape || "portrait";
  document.body.dataset.motion = me?.style?.motion || "on";
  if (me?.style?.logo) $(".brand img").src = me.style.logo;
  main.innerHTML = content;
  nav.innerHTML = links;
  surface12();
  strips900(main);
  window.scrollTo(0, 0);
  if(!main.querySelector("video"))globalThis.SymplesUI?.play(main.querySelector("h2,.hero .line"),"fade");
}
const landscape =
  '<div class="sun"></div><svg class="land" viewBox="0 0 800 540" preserveAspectRatio="none" style="height:77%" aria-hidden="true"><path fill="#8e4b65" d="M0 94L70 115 138 90 285 170 351 143 460 233 568 191 611 211 800 127V540H0"/><path fill="#512f55" d="M0 126L76 184 168 149 210 172 336 260 395 230 508 267 665 197 712 206 800 139V540H0"/><path fill="#2b2242" d="M0 176L215 243 295 291 390 311 565 302 690 252 800 183V540H0"/><path fill="#16162e" d="M0 237L163 284 362 359 488 352 676 317 800 263V540H0"/><path fill="#0e1022" d="M0 306Q250 426 445 415T800 313V540H0"/></svg>';
const login =
  '<form id="login"><input required name="password" type="password" autocomplete="current-password" placeholder="Senha do administrador" aria-label="Senha do administrador"><button class="hot">Entrar</button></form><small>Use em um aparelho pessoal. Esta sessão poderá autorizar outros dispositivos por 90 dias.</small>';
let cleanup = () => {},
  idle,
  locked = Promise.resolve(),
  autotrailer;
const pref = (k) => "play4-" + profile.id + "-" + k;
const sorted = (items) =>
  items
    .slice()
    .sort(
      (a, b) =>
        a.season - b.season ||
        a.episode - b.episode ||
        String(a.meta?.releaseDate || "").localeCompare(
          b.meta?.releaseDate || "",
        ),
    );
function shelves() {
  const items = library.items,
    byId = (id) => items.find((i) => i.id === id),
    fav = items.filter((i) => i.liked || i.position);
  const rec = [...new Set(fav.flatMap(similar))].filter(
    (i) => !fav.includes(i),
  );
  const short = items.filter(
    (i) =>
      i.meta?.extra?.runtime &&
      i.meta.extra.runtime <= (new Date().getHours() >= 22 ? 95 : 150) &&
      !i.position,
  );
  return (
    row("Para você", rec.slice(0, 10)) +
    row("Top da casa", library.top.map((t) => byId(t.item)).filter(Boolean)) +
    row("Cinema de hoje", short.slice(0, 6))
  );
}
function explore() {
  screen = "explore";
  const seen = library.history.filter((h) =>
    h.day.startsWith(String(new Date().getFullYear())),
  );
  const viewed = library.items
    .map((i) => ({
      i,
      time: seen
        .filter((h) => h.item === i.id)
        .reduce((n, h) => n + h.seconds, 0),
    }))
    .filter((x) => x.time);
  const score = (key) => {
    const count = new Map();
    for (const { i, time } of viewed)
      for (const name of key(i)) count.set(name, (count.get(name) || 0) + time);
    return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const genre = score((i) => i.meta?.genres || []),
    actor = score((i) =>
      (i.meta?.people || [])
        .filter((p) => p.Type === "Actor")
        .map((p) => p.Name),
    );
  const mins = Math.round(seen.reduce((n, h) => n + h.seconds, 0) / 60);
  const groups = new Map();
  for (const i of library.items) {
    const name = i.series || i.meta?.extra?.collection;
    if (name) groups.set(name, [...(groups.get(name) || []), i]);
  }
  const shelves900=topicShelf900("Gêneros",i=>i.meta?.genres,"topic")+
    topicShelf900("Direção",i=>i.meta?.people?.filter(p=>p.Type==="Director").map(p=>p.Name),"actor")+
    topicShelf900("Elenco",i=>i.meta?.people?.filter(p=>p.Type==="Actor").map(p=>p.Name),"actor");
  draw(
    '<section class="stack explore900"><div class="exploreHead900"><h1>Explorar</h1>' +
      button("random", "Surpreenda-me") + '</div>'+shelves900+
      (seen.length ? '<details><summary>Retrospectiva de '+new Date().getFullYear()+' · '+mins+
        ' min</summary><p>'+esc([genre,actor].filter(Boolean).join(" · "))+'</p><p>'+
        new Set(seen.map(h=>h.item)).size+' títulos · '+seen.reduce((n,h)=>n+h.ends,0)+
        ' reproduções concluídas</p></details>' : '') + '</section>'+
      row(
        "Histórico",
        [
          ...new Set(
            library.history.map((h) =>
              library.items.find((i) => i.id === h.item),
            ),
          ),
        ].filter(Boolean),
      ) +
      [...groups].map(([name, items]) => row(name, sorted(items))).join(""),
    links(),
  );
}
function ambient() {
  if (!library?.items.length) return;
  const items = library.items.filter(i=>rating(i)!=="never");if(!items.length)return;
  let weather = "";
  api("weather", {})
    .then(
      (d) =>
        (weather =
          "Carapicuíba · " +
          Math.round(d.temperature_2m) +
          " °C" +
          (d.precipitation ? " · Chuva" : "")),
    )
    .catch(() => {});
  let n = 0;
  const paint = () => {
    const i = items[n++ % items.length];
    main.innerHTML =
      '<div class="ambient art" data-action="home">' +
      artwork(i, true) +
      '<div style="transform:translateY(' +
      (n % 5) * -6 +
      'px)"><span>' +
      new Date().toLocaleTimeString("pt-BR", {
        timeStyle: "short",
        timeZone: "America/Sao_Paulo",
      }) +
      "</span><h2>" +
      title(i) +
      "</h2><p>" +
      esc([i.meta?.releaseDate?.slice(0,4),...(i.meta?.people||[]).filter(p=>p.Type==="Director").map(p=>p.Name),i.meta?.tagline].filter(Boolean).join(" · ")) +
      "</p><small>" +
      esc(weather) +
      " · Toque para voltar</small></div></div>";
    gallery40(main,i,6600);
  };
  screen = "ambient";
  draw("");
  paint();
  timer = setInterval(paint, 20000);
}
function resetIdle() {
  clearTimeout(idle);
  if (
    profile &&
    ["home", "explore", "liked"].includes(screen) &&
    !$("video") &&
    !$("iframe") &&
    localStorage.getItem(pref("idle")) !== "off"
  )
    idle = setTimeout(
      () => {
        if (
          !document.hidden &&
          profile &&
          !$("video") &&
          !$("iframe") &&
          !$("dialog[open]") &&
          ["home", "explore", "liked"].includes(screen)
        )
          ambient();
      },
      (me.style?.idle || 4) * 60000,
    );
}
for (const ev of ["pointermove", "keydown", "click"])
  document.addEventListener(ev, resetIdle);
function dialog(html) {
  const el = document.createElement("dialog");
  el.innerHTML = '<button aria-label="Fechar" class="close">×</button>' + html;
  (document.fullscreenElement || document.body).append(el);
  el.querySelector("button").onclick = () => el.close();
  el.onclick = (e) => {
    if (e.target === el) el.close();
  };
  el.onclose = () => el.remove();
  el.showModal();
  globalThis.SymplesUI?.play(el,"menu");
  return el;
}
function preferences() {
  const el = dialog(
    "<h2>Preferências</h2><p>Salvas para este perfil neste aparelho</p>" +
      ["idle", "trailer", "hide"]
        .map(
          (k, i) =>
            '<p><label><input type="checkbox" id="' +
            k +
            '" ' +
            ((localStorage.getItem(pref(k)) ||
              (k === "idle" ? "on" : "off")) === "on"
              ? "checked"
              : "") +
            ">" +
            [
              "Cinema Particular após " + (me.style?.idle || 4) + " min",
              "Trailers automáticos sem som",
              "Ocultar concluídos nas novidades",
            ][i] +
            "</label></p>",
        )
        .join(""),
  );
  settings12(el);
  settings17(el);
  el.onchange = (e) => {
    localStorage.setItem(pref(e.target.id), e.target.checked ? "on" : "off");
    if(e.target.id==="intro12")localStorage.setItem("symples-motion-play-off",e.target.checked?"0":"1");
    resetIdle();
    surface12();
    savePrefs17();
  };
}
function trailer(i, auto = false) {
  const id = i.meta?.extra?.trailer;
  if (!/^[\w-]{11}$/.test(id || "")) return;
  const embed =
    '<iframe title="Trailer oficial" allow="autoplay; encrypted-media; fullscreen" src="https://www.youtube-nocookie.com/embed/' +
    id +
    "?autoplay=1&mute=" +
    (auto ? 1 : 0) +
    '"></iframe>';
  if (auto && $(".hero")) {
    const target=$(".hero")
    if(document.body.dataset.cinema==="classic"||target.getBoundingClientRect().bottom<100||target.querySelector("iframe"))return
    target.insertAdjacentHTML("afterbegin",embed)
    const frame=target.querySelector("iframe")
    const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting){frame.remove();observer.disconnect()}})
    observer.observe(frame)
  }
  else dialog(embed);
}
function transport(video) {
  const bar = document.createElement("div");
  bar.className = "transport";
  bar.innerHTML =
    '<button aria-label="Reproduzir ou pausar">▶</button><output>00:00</output><div><canvas hidden width="160" height="90"></canvas><input type="range" aria-label="Posição do vídeo" min="0" max="1000" value="0"></div><output>00:00</output><button aria-label="Tela cheia">⛶</button>';
  video.after(bar);
  const [toggle, full] = bar.querySelectorAll("button"),
    [at, end] = bar.querySelectorAll("output"),
    slider = bar.querySelector("input"),
    thumb = bar.querySelector("canvas");
  const frames = new Map(),
    stamp = (s) =>
      new Date(Math.max(0, s || 0) * 1000)
        .toISOString()
        .slice(s >= 3600 ? 11 : 14, 19);
  toggle.onclick = () =>
    video.audioHold930 ? video.pauseIntent930() : video.paused
      ? video.play().catch(() => toast("Reprodução indisponível"))
      : video.pause();
  video.addEventListener("play", () => (toggle.textContent = "Ⅱ"));
  video.addEventListener("pause", () => (toggle.textContent = "▶"));
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (video.parentElement.requestFullscreen)
        await video.parentElement.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch {
      toast("Use o botão de tela cheia do navegador.");
    }
  };
  let previewTime=null,seekTimer
  function commitSeek(){
    clearTimeout(seekTimer)
    if(previewTime!==null&&video.isConnected&&Number.isFinite(video.duration)){
      seekFluid(video,previewTime)
    }
    previewTime=null
  }
  slider.oninput=()=>{
    if(!Number.isFinite(video.duration))return
    previewTime=video.duration*slider.value/1000
    at.textContent=stamp(previewTime)
    clearTimeout(seekTimer)
    if(!slider.matches(":active"))seekTimer=setTimeout(commitSeek,100)
  }
  slider.onchange=commitSeek
  slider.onpointercancel=commitSeek
  video.addEventListener("timeupdate", () => {
    if (previewTime!==null||!Number.isFinite(video.duration)||!video.duration) return;
    const fraction = video.currentTime / video.duration;
    const elapsed=stamp(video.currentTime),duration=stamp(video.duration)
    if(at.textContent!==elapsed)at.textContent=elapsed
    if(end.textContent!==duration)end.textContent=duration
    const progress=Math.round(1000*fraction)
    if(+slider.value!==progress)slider.value=progress
    if(document.hidden||video.seeking)return
    const bin = Math.floor(fraction * 90);
    if (video.readyState >= 2 && !frames.has(bin)) {
      const frame = document.createElement("canvas");
      frame.width = 160;
      frame.height = 90;
      frame.getContext("2d").drawImage(video, 0, 0, 160, 90);
      frames.set(bin, frame);
    }
  });
  const peek = preview9(video, thumb, frames);
  slider.onpointermove = (e) => {
    const fraction = Math.max(0, Math.min(1, e.offsetX / slider.clientWidth));
    const frame = frames.get(Math.floor(fraction * 90));
    peek(frame ? null : fraction);
    thumb.hidden = !frame;
    if (frame) {
      thumb.style.left =
        "clamp(0px,calc(" + fraction * 100 + "% - 80px),max(0px,100% - 160px))";
      thumb.getContext("2d").drawImage(frame, 0, 0);
    }
  };
  slider.onpointerleave = () => {
    peek(null);
    thumb.hidden = true;
  };
  let timeout;
  function reveal() {
    bar.parentElement?.classList.remove("quiet");
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (!video.paused||video.audioHold930) bar.parentElement?.classList.add("quiet");
    }, 3500);
  }
  for (const ev of ["pointermove", "pointerdown", "keydown", "focusin"])
    video.parentElement.addEventListener(ev, reveal);
  video.addEventListener("play", reveal);
  video.addEventListener("pause", reveal);
}

function enhance(video, item) {
  transport(video);
  const stopPreview = cleanup;
  screen = "player";
  const box = video.parentElement;
  const controls = document.createElement("div");
  controls.className = "line tools";
  controls.innerHTML =
    button("back10", "−10 s") +
    button("forward10", "+10 s") +
    button("cinema", "Cinema") +
    button("captions", "Ativar legenda") +
    button("sleep", "Temporizador") +
    button("session", "Sessão por código") +
    button("info", "Estatísticas") +
    '<small id="readout"></small>';
  video.after(controls);
  const releaseCC = subtitles17(video, item.id, apply);
  let seconds = 0,
    last = 0,
    sleep,
    stats,
    room,
    host = false,
    roomTimer,
    active = true;
  const flush = (end) => {
    if (opts(profile).private || (!seconds && !end)) return;
    const n = seconds;
    seconds = 0;
    fetch("/cinema/stats", {
      method: "POST",
      headers: { "X-Cinema": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, seconds: n, end }),
      keepalive: true,
    }).catch(() => {});
  };
  const meter = setInterval(() => {
    if (!video.paused && !video.seeking && video.currentTime !== last)
      seconds++;
    last = video.currentTime;
    if (seconds >= 20) flush(false);
    if (stats)
      $("#readout").textContent =
        video.videoWidth +
        " × " +
        video.videoHeight +
        " · " +
        (video.buffered.length
          ? Math.max(
              0,
              Math.round(
                video.buffered.end(video.buffered.length - 1) -
                  video.currentTime,
              ),
            )
          : 0) +
        " s em buffer · " +
        (video.getVideoPlaybackQuality?.().droppedVideoFrames || 0) +
        " quadros perdidos";
  }, 1000);
  const tick = async () => {
    if (!active || !room) return;
    try {
      const state = await api("room", {
        room,
        id: item.id,
        publish: host,
        time: video.currentTime,
        playing: !video.paused||!!video.audioHold930,
      });
      if (!active || !room) return;
      if (!host) {
        const target =
          state.position +
          (state.playing ? (state.now - state.stamp) / 1000 : 0);
        if (Math.abs(target - video.currentTime) > 1.7)
          video.currentTime = target;
        if (state.playing && video.paused&&!video.audioHold930) await video.play();
        if (!state.playing) video.pauseIntent930?.();
      }
      roomTimer = setTimeout(tick, 4000);
    } catch (e) {
      room = null;
      toast(e.message);
    }
  };
  controls.onclick = async (e) => {
    const a = e.target.dataset.action;
    try {
      if (a === "back10" || a === "forward10")
        skipFluid(video,a==="back10"?-10:10);
      if (a === "cinema") document.body.classList.toggle("theater");
      if (a === "info") {
        stats = !stats;
        $("#readout").textContent = "";
      }
      if (a === "sleep") {
        const mins = prompt(
          "Pausar em quantos minutos? Use 0 para cancelar.",
          "30",
        );
        if (mins === null) return;
        if (!/^\d{1,3}$/.test(mins)) return toast("Minutos inválidos");
        clearTimeout(sleep);
        if (+mins) sleep = setTimeout(() => video.pauseIntent930(), +mins * 60000);
        toast(+mins ? "Pausa em " + mins + " min" : "Temporizador desligado");
      }
      if (a === "session") {
        if (room) {
          clearTimeout(roomTimer);
          room = null;
          e.target.textContent = "Sessão por código";
          return;
        }
        const code = prompt(
          "Para criar uma sessão, deixe vazio. Para entrar, digite o código de quem está assistindo ao mesmo título.",
        );
        if (code === null) return;
        host = !code.trim();
        room = host
          ? (await api("room", { id: item.id, time: video.currentTime })).room
          : code.trim().toUpperCase();
        e.target.textContent = "Sair · " + room;
        tick();
      }
      if (a === "captions") await video.toggleCC();
    } catch (err) {
      toast(err.message);
    }
  };
  function apply() {
    const ms=Number(setting12('delay2000-'+item.id))||0
    if(ms)adjustCues2000(video,ms)
    video.style.setProperty(
      "--cue",
      (cfg32("cc32-"+item.id).cue || localStorage.getItem(pref("cue"))) || "#fff",
    );
    video.style.setProperty(
      "--size",
      ((cfg32("cc32-"+item.id).size || localStorage.getItem(pref("size"))) || 24) + "px",
    );
    for (const track of Array.from(video.textTracks))
      for (const cue of Array.from(track.cues || [])) {
        if(track===video.querySelector('track[data-second]')?.track)continue;
        cue.snapToLines = false;
        cue.line = Number((cfg32("cc32-"+item.id).line || localStorage.getItem(pref("line"))) || 88);
      }
  }
  apply();
  video.addEventListener("loadedmetadata", () => {
    const track = video.audioTracks?.[localStorage.getItem(pref("audio"))];
    if (track) track.enabled = true;
  });
  video.addEventListener("ended", () => flush(true));
  const hide = () => flush(false);
  window.addEventListener("pagehide", hide);
  cleanup = () => {
    releaseCC();
    stopPreview();
    active = false;
    flush(false);
    window.removeEventListener("pagehide", hide);
    clearInterval(meter);
    clearTimeout(sleep);
    clearTimeout(roomTimer);
    document.body.classList.remove("theater");
    if (!video.ended && video.currentTime > 0) video.onpause?.();
    video.onpause = null;
    video.pause();
    video.querySelectorAll("track").forEach((t) => URL.revokeObjectURL(t.src));
  };
}

function start() {
  if (me && !me.owner && location.pathname === "/gestao")
    return draw(
      "<h2>Acesso do responsável</h2>" + login,
      button("profiles", "Perfis"),
    );
  if (me)
    return activating
      ? activate()
      : location.pathname === "/gestao"
        ? manage()
        : resume6();
  draw(
    '<div class="welcome"><div class="art">' +
      landscape +
      '<div class="stack"><span class="tag">Cinema privado</span><h1>A sala é sua.</h1><p>Seus filmes e séries, no seu tempo.</p></div></div><div class="stack">' +
      (activating || location.pathname === "/gestao"
        ? '<span class="tag">Acesso do responsável</span><h2>Entre para continuar</h2>' +
          login
        : '<span class="tag">Boas-vindas</span><h2>Acesse o Symples Play</h2><button data-symples="signin">Entrar com Symples ID</button><div id="pair"><button data-action="pair">Conectar TV ou aparelho por código</button></div><details><summary>Entrar como administrador neste aparelho</summary>' +
          login +
          "</details>") +
      "</div></div>",
  );

}
async function pair() {
  const v = await api("start", { label }),
    url = location.origin + "/ativar#" + v.code;
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  $("#pair").innerHTML =
    '<div class="pair"><div class="qr" aria-label="QR Code de ativação">' +
    qr.createSvgTag({ cellSize: 5, margin: 12, scalable: true }) +
    '</div><div class="stack"><small>No PC, use Convites → Conectar aparelho ou acesse<br>' +
    location.host +
    '/ativar</small><b class="pin">' +
    v.code.slice(0, 5) +
    " " +
    v.code.slice(5) +
    '</b><small id="left">Válido por 5 minutos</small></div></div>';
  const end = Date.now() + 300000;
  async function poll() {
    if (!$("#left")) return;
    const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) {
      $("#pair").innerHTML = button("pair", "Gerar outro código");
      return;
    }
    $("#left").textContent =
      "Expira em " +
      Math.floor(left / 60) +
      ":" +
      String(left % 60).padStart(2, "0");
    try {
      if (!document.hidden && (await api("claim", { code: v.code, label })).ok)
        return location.replace("/");
    } catch (e) {
      toast(e.message);
    }
    timer = setTimeout(poll, 4500);
  }
  timer = setTimeout(poll, 3500);
}
function activate() {
  if (!me.owner) {
    draw("<h2>A autorização exige a senha do administrador.</h2>" + login);
    return;
  }
  draw(
    '<section class="stack"><span class="tag">Pareamento seguro</span><h1>Autorizar tela?</h1><p>Confira o código na TV. Só aprove um aparelho que você reconhece. Ele terá acesso aos perfis e ao acervo por 90 dias.</p><form id="approve"><input id="code" required name="code" placeholder="Código da TV" maxlength="11" aria-label="Código da TV" value="' +
      code +
      '"><button class="hot">Autorizar aparelho</button></form></section>',
    button("profiles", "Voltar"),
  );
}
const colors = [
  "#f29572",
  "#8cd3d5",
  "#b399f3",
  "#df7597",
  "#9dd398",
  "#f4ca73",
];
function avatar(i) {
  return (
    '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="' +
    colors[i] +
    '"/><circle cx="75" cy="8" r="50" fill="white" opacity=".15"/><path fill="#231d35" d="M10 110V59Q10 38 24 32L' +
    (i % 2 ? "18 5 43 24 60 24 85 5 80 36" : "31 20Q50 8 71 23L80 36") +
    'Q90 44 90 62V110Z"/><rect x="19" y="38" width="62" height="42" rx="20" fill="' +
    colors[(i + 2) % 6] +
    '"/><g fill="#21182f"><circle cx="37" cy="57" r="5"/><circle cx="63" cy="57" r="5"/></g><path d="M44 65Q50 72 56 65" fill="none" stroke="#231d35" stroke-width="3" stroke-linecap="round"/></svg>'
  );
}
function profiles() {
  originUI=playingUI=undefined
  clear900();marathon900=null;
  screen = "profiles";
  locked = api("lock", {}).catch(() => {});
  history.replaceState({}, "", "/");
  profile = null;
  draw(
    '<div class="profiles stack"><span class="tag">Symples Play</span><h1>Quem vai assistir?</h1><div class="faces">' +
      me.profiles
        .map((p) =>
          button(
            editMode ? "open6" : "choose",
            portrait(p) +
              esc(p.name) +
              (editMode
                ? " · Editar"
                : opts(p).paused
                  ? " · Suspenso"
                  : p.locked
                    ? " · PIN"
                    : p.kids
                      ? " · Infantil"
                      : ""),
            p.id,
            "face",
          ),
        )
        .join("") +
      "</div>" +
      (me.owner
        ? button("edit6", editMode ? "Concluir edição" : "Gerenciar perfis") +
          (editMode
            ? me.trash
                .map((t) =>
                  button("restore6", "Restaurar " + esc(t.name), t.id),
                )
                .join("")
            : "")
        : "") +
      (me.owner
        ? '<details><summary>Adicionar perfil</summary><form id="profile" style="justify-content:center"><input name="name" maxlength="24" required placeholder="Nome do perfil"><fieldset style="border:0">' +
          colors
            .map(
              (v, i) =>
                '<label><input type="radio" aria-label="Avatar ' +
                (i + 1) +
                '" name="avatar" value="' +
                i +
                '" ' +
                (i === 0 ? "checked" : "") +
                '><span style="color:' +
                v +
                '">●</span></label>',
            )
            .join("") +
          "</fieldset><button>Criar</button></form></details>"
        : "") +
      (me.owner ? '<div class="access502"><button data-symples="admin">Convites</button>'+button("manage","Administração")+'</div>' : "")+
      "</div>",
    (me.owner ? "" : "Tela " + esc(me.id.slice(-6).toUpperCase())) + button("exit", "Sair"),
  );
}
function artwork(item, large = false, rail = false) {
  if(item.kind==="Episode"&&profile&&library&&setting12("spoiler17")!=="off"&&!item.position&&!library.history.some(h=>h.item===item.id&&h.ends)&&noteFor(item.id,'state12')!=='done'){
    const cover=library.items.find(x=>x.series&&x.series===item.series&&x.poster)
    return landscape+(cover?.poster&&/^\/[\w.-]+\.(jpg|webp|png)$/i.test(cover.poster)?'<img class="poster" loading="lazy" alt="" src="https://image.tmdb.org/t/p/w500'+cover.poster+'">':'')
  }
  const src = large
    ? item.backdrop || item.poster
    : item.poster || item.backdrop;
  const path = String(src || "").replace(
    /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+/,
    "",
  );
  return (
    landscape +
    (/^\/[\w.-]+\.(jpg|png|webp)$/i.test(path)
      ? '<img alt="" class="poster" decoding="async" loading="lazy" src="https://image.tmdb.org/t/p/' +
        (rail ? (innerWidth<700||economy40()?"w300":"w780") : large ? (innerWidth<700||economy40()?"w780":innerWidth>=1900&&item.backdrop?"original":"w1280") : (innerWidth<600||economy40()?"w185":"w342")) +
        path +
        '">'
      : "")
  );
}
const title = (i) => esc(i.title.replace(/\.(mp4|mkv|webm|avi)$/i, ""));
const links = nav12;
async function refresh() {
  if(typeof fetchPassport==='function')fetchPassport(profile).catch(()=>{});
  const id = profile.id, t40=performance.now(),
    data = await catalogPage40({ profile: id, pageSize: 100 });data.list40=performance.now()-t40;
  const ids = new Set(data.items.map((i) => i.id));
  const begin=async()=>{
  while (data.next && profile?.id === id && library===data) {
    const part = await catalogPage40({
      profile: id,
      pageSize: 100,
      offset: data.next,
    });
    for (const i of part.items)
      if (!ids.has(i.id)) {
        ids.add(i.id);
        data.items.push(i);
      }
    data.next = part.next;
  }
  };
  if (profile?.id === id) {
    library = data;
    syncPrefs17();
    if(!data.next)return
    data.loading=true
    begin().catch(()=>{data.failed=true}).finally(()=>{
      data.loading=false
      if(library!==data||profile?.id!==id)return
      const hint=$('#loading25')
      if(hint){
       if(data.failed){hint.textContent='Catálogo parcial. ';click25(hint,'Tentar novamente',async()=>{await refresh();home()})}
       else hint.remove()
      }
      if(screen!=='home')return
      const search=$('#search')
      if(search?.value)search.dispatchEvent(new Event('input'))
      else if(!data.failed){
        if(!$('#feature12')&&data.items.length)home()
        else{
          reconcile17('Continue assistindo',queue12(data.items).queue,true)
          reconcile17('Minha lista',data.items.filter(i=>i.liked).slice(0,12))
          arrive25()
        }
      }
    })
  }
}
const tile = (i) =>
  button(
    "detail",
    '<div class="art">' +
      artwork(i) +
      '<span class="quick">' +
      esc(
        [
          i.meta?.releaseDate?.slice(0, 4),
          i.meta?.extra?.runtime ? i.meta.extra.runtime + " min" : "",
          i.meta?.extra?.classification,
          i.position
            ? "Continuar"
            : library.history.some((h) => h.item === i.id && h.ends)
              ? "Assistido"
              : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ) +
      "</span>" +
      "</div><b>" +
      title(i) +
      "</b>" +
      (i.position
        ? '<progress max="' +
          Number(i.duration) +
          '" value="' +
          Number(i.position) +
          '"></progress>'
        : ""),
    i.id,
    "tile",
  );
function row(name, items) {
  return items.length
    ? '<section class="stack"><h2>' +
        esc(name) +
        '</h2><div class="grid">' +
        items.map(tile).join("") +
        "</div></section>"
    : "";
}
function hero(i) {
  const m = i.meta || {},
    year = m.releaseDate?.slice(0, 4);
  const guests = m.people || [];
  const directors = guests
    .filter((p) => p.Type === "Director")
    .map((p) => p.Name);
  const facts = [
    i.kind === "Episode" ? "Série · T" + i.season + " E" + i.episode : "Filme",
    year,
    m.extra?.runtime ? m.extra.runtime + " min" : "",
    m.extra?.classification ? "BR " + m.extra.classification : "",

    ...(m.genres || []).slice(0, 3),
  ].filter(Boolean);
  return (
    '<div class="hero art ' +
    (screen === "detail" ? "full " : "") + tone251(i) +
    '">' +
    artwork(i, true) +
    (/^\/[\w.-]+$/.test(m.extra?.logo || "")
      ? '<img class="wordmark" alt="" src="https://image.tmdb.org/t/p/w500' +
        esc(m.extra.logo) +
        '">'
      : "") +
    '<div class="line">' +
    (m.voteAverage
      ? '<strong class="score">★ ' +
        Number(m.voteAverage).toFixed(1).replace(".", ",") +
        " TMDB</strong>"
      : "") +
    '<span class="tag">' +
    esc(facts.join(" · ")) +
    "</span></div>" +
    "<h1>" +
    title(i) +
    "</h1>" +
    (m.tagline ? "<em>" + esc(m.tagline) + "</em>" : "") +
    "<p>" +
    esc(synopsis17(i)) +
    '</p><div class="line">' +
    (m.extra?.trailer && !profile.kids
      ? button("trailer", "Trailer", i.id)
      : "") +
    button(
      "play",
      icon("play") + (i.position ? "Continuar" : "Assistir"),
      i.id,
      "hot",
    ) +
    button("like", i.liked ? "✓ Na minha lista" : "+ Minha lista", i.id) +
    (screen === "detail"?button("why32","Afinidade",i.id):"")+
    (screen === "detail" ? button("plan251","Agendar",i.id) : button("detail", "Detalhes", i.id)) +
    "</div></div>" +
    (screen === "detail"
      ? '<section class="credits">' +
        (directors.length
          ? "<p>Direção · " + esc(directors.join(", ")) + "</p>"
          : "") +
        (guests.some((p) => p.Type === "Actor")
          ? '<h2>Elenco</h2><div class="cast">' +
            guests
              .filter((p) => p.Type === "Actor")
              .map(
                (p) =>
                  "<div>" +
                  (/^https:\/\/image\.tmdb\.org\/t\/p\/w185\/[\w.-]+$/.test(
                    p.PrimaryImageTag,
                  )
                    ? '<img loading="lazy" alt="" src="' +
                      esc(p.PrimaryImageTag) +
                      '">'
                    : "<span>" + esc(p.Name.slice(0, 1)) + "</span>") +
                  "<b>" +
                  button("actor", esc(p.Name), p.Name) +
                  "</b><small>" +
                  esc(p.Role) +
                  "</small></div>",
              )
              .join("") +
            "</div>"
          : "") +
        "</section>"
      : "")
  );
}
function similar(item) {
  const tags = (m) => [
    ...(m?.genres || []),
    ...(m?.people || []).map((p) => p.Name),
  ];
  const match = new Set(tags(item.meta));
  return library.items
    .filter((i) => i.id !== item.id)
    .map((i) => ({ i, n: tags(i.meta).filter((k) => match.has(k)).length }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n)
    .slice(0, 6)
    .map((x) => x.i);
}
function home(type = "home") {
  if (!["liked", "home", "wish"].includes(type)) type = "home";
  channel6 = null;
  screen = type;
  const list = library.items;
  const content =
    type === "liked"
      ? row(
          "Minha lista",
          list.filter((i) => i.liked),
        ) || "<p>Use + Minha lista para guardar seus favoritos.</p>"
      : type === "wish"
        ? '<h2>Pedidos de conteúdo</h2><p>Os pedidos ficam na fila do administrador para revisão.</p><form id="wish"><input required name="title" maxlength="120" placeholder="Título do filme ou série"><button class="hot">Solicitar</button></form>' +
          library.wishes
            .map((w) => "<p>" + esc(w.title) + " · " + esc(w.status) + "</p>")
            .join("")
        : list.length
          ? landing(
              list.filter((i) => rating(i) !== "never").length
                ? list.filter((i) => rating(i) !== "never")
                : list,
            )
          : "<h2>Sua sala está pronta.</h2><p>O catálogo ainda está vazio. Sincronize uma pasta na gestão do cinema.</p>";
  draw(
    '<input id="search" placeholder="Buscar no cinema" aria-label="Buscar no cinema" style="margin:0 0 18px;width:100%"><div id="content">' +
      content +
      "</div>",
    links(),
  );
  if(type==="home"&&!library.failed)notifyWishes2000()
  if(library.loading||library.failed){
    const hint=document.createElement('div');hint.id='loading25';hint.setAttribute('role','status')
    hint.textContent=library.loading?'Atualizando catálogo…':'Catálogo parcial. '
    if(library.failed)click25(hint,'Tentar novamente',async()=>{await refresh();home()})
    main.append(hint)
  }
  start12();startup900(); if(type==="home")queueMicrotask(()=>{if(screen==='home')arrive25()});
  const normal = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  let searchTimerFluid
  const renderSearchFluid = (e) => {
    if(!e.target.isConnected)return
    document.body.classList.toggle(
      "immersive",
      !e.target.value && screen === "home",
    );
    clearTimeout(autotrailer);
    const q40=normal(e.target.value);const results=e.target.value?list.filter(i=>query40(i).includes(q40)):null;
    search9 = { id: profile.id, type, query: e.target.value, page: 0 };
    if (!results) {
      e.target.classList.remove("open12");
      $("#content").innerHTML = type==="home"&&list.length?landing(list.filter(i=>rating(i)!=="never")):content;
      start12();
    } else pages9(results);
  };
  $("#search").oninput=e=>{
    clearTimeout(searchTimerFluid)
    if(e.isComposing)return
    if(e.type==='input'&&e.target.value&&list.length>180)searchTimerFluid=setTimeout(()=>renderSearchFluid(e),80)
    else renderSearchFluid(e)
  };
}
// Remember the actual rail and artwork, without cloning or snapshotting a video.
let originUI,playingUI
function artworkUI(id,button){
 const el=button?.closest('.tile,.hero')||[...main.querySelectorAll('.tile')].find(x=>x.dataset.value===id)
 const art=el?.matches('.hero')?el:el?.querySelector('.art')
 return globalThis.SymplesUI?.snapshot(art)
}
function leaveUI(video,id){
 const from=playingUI?.id===id&&playingUI.profile===profile?playingUI:null
 if(!from?.direct||from.library!==library)return detail(id)
 const rect=video.getBoundingClientRect()
 // Commit progress before rebuilding the rail. Cleanup also pauses the
 // outgoing video, so release its save handler after this single write.
 if(!video.ended&&video.currentTime>0)video.onpause?.()
 video.onpause=null
 home()
 restore40()
 window.scrollTo({top:from.y,behavior:'instant'})
 const tile=[...main.querySelectorAll('[data-rail="resume"] .tile')].find(b=>b.dataset.value===id)
 if(tile){
  tile.focus({preventScroll:true})
  tile.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  const target=tile.querySelector('.art')
  const cover=globalThis.SymplesUI?.snapshot(target)||from.art
  if(cover)globalThis.SymplesUI?.land({...cover,rect},target,{dissolve:true})
  else globalThis.SymplesUI?.play(tile,'rise')
 }
}
function returnUI(){
 const start=originUI?.profile===profile&&originUI?.library===library?originUI:null
 const photo=globalThis.SymplesUI?.snapshot(main.querySelector('.hero'))
 return ()=>{
  if(!start)return
  const shelf=[...main.querySelectorAll('[data-rail]')].find(s=>s.dataset.rail===start.rail)||main
  const tile=[...shelf.querySelectorAll('.tile')].find(t=>t.dataset.value===start.id)
  if(!tile)return
  tile.focus({preventScroll:true})
  globalThis.SymplesUI?.land(photo,tile.querySelector('.art'))
 }
}
function detail(id,trigger) {
  const photo=trigger?artworkUI(id,trigger):null
  if(trigger&&screen!=='detail')originUI={id,profile,library,rail:trigger.closest('[data-rail]')?.dataset.rail}
  channel6 = null;
  screen = "detail";
  const item = library.items.find((i) => i.id === id),
    matches = similar(item);
  draw(
    button("return6", "← Voltar") +
      hero(item) +
      technical12(item) +
      actions9(item) +
      ratings(item) +
      extras6(item) +
      (item.series
        ? row(
            item.series,
            sorted(
              library.items.filter(
                (x) => x.series === item.series && x.id !== item.id,
              ),
            ),
          )
        : item.meta?.extra?.collection
          ? row(
              item.meta.extra.collection,
              sorted(
                library.items.filter(
                  (x) =>
                    x.meta?.extra?.collection === item.meta.extra.collection &&
                    x.id !== item.id,
                ),
              ),
            )
          : "") +
      (matches.length
        ? row("Por gênero ou equipe em comum", matches)
        : row(
            "Mais na biblioteca",
            library.items.filter((i) => i.id !== id).slice(0, 6),
          )),
    links(),
  );
  connectDetails(item);
  detail900(item);
  const motion=globalThis.SymplesUI
  if(motion){
    motion.land(photo,main.querySelector('.hero'))
    motion.cascade(main.querySelectorAll('.hero.full > :is(.line,.wordmark,p)'))
  }
}
function play(id,trigger) {
  const direct=screen==='home'&&!!trigger?.closest('[data-rail="resume"]')
  if(direct)save40()
  const art=trigger?artworkUI(id,trigger):null
  playingUI={direct,id,profile,library,art,y:scrollY}
  const item = library.items.find((i) => i.id === id),
    p = profile.id;
  draw(
    '<section class="stack"><h2>' +
      title(item) +
      '</h2><video playsinline autoplay src="/cinema/video?id=' +
      encodeURIComponent(id) +
      '"></video><div class="line">' +
      button("speed", "Velocidade · 1×") +
      button("pip", "Janela flutuante") +
      button("detail", "Voltar", id) +
      '</div><p id="videoError"></p></section>',
    links(),
  );
  const video = $("video");
  document.body.classList.add("watch6");
  enhance(video, item);
  deck(video, item);
  if(art?.src){
    video.poster=art.src
    globalThis.SymplesUI?.land(art,video)
    // A real poster stays until decoding starts. No timer delays playback.
    const clear=()=>video.removeAttribute('poster')
    video.addEventListener('playing',clear,{once:true})
    video.addEventListener('error',clear,{once:true})
  }
  comfort2000(video,item);
  player9(video, item);
  player12(video, item);
  player17(video, item);controls25(video,item);cinema900(video,item);sound930(video,item);
  if (!document.pictureInPictureEnabled) $("[data-action=pip]").hidden = true;
  let saved = 0;
  video.onloadedmetadata = () => {
    if (video.videoHeight && video.videoWidth)
      localStorage.setItem(
        "playFormat" + item.id,
        video.videoWidth + " × " + video.videoHeight,
      );

    if (seek6 != null) {
      video.currentTime = seek6 % video.duration;
      seek6 = null;
    } else if (item.position && item.position < video.duration)
      video.currentTime = Math.max(0, item.position - rewind17(item.updated));
    if (opts(profile).lang)
      for (const t of Array.from(video.audioTracks || []))
        if (t.language === opts(profile).lang) t.enabled = true;
  };
  let retried = 0;
  let last32=0,retryTimer,seekTimer,seekRecovered=false
  // Chromium can leave a superseded range pending without raising MediaError.
  function watchSeek(){
    clearTimeout(seekTimer)
    if(video.paused||seekRecovered)return
    const target=video.currentTime
    seekTimer=setTimeout(()=>{
      if(!video.isConnected||video.paused||video.ended||video.error||!navigator.onLine||
        (!video.seeking&&video.readyState>=3)||Math.abs(video.currentTime-target)>.25)return
      seekRecovered=true
      video.recoveriesFluid=(video.recoveriesFluid||0)+1
      reconnect32(target)
    },video.readyState<2 ? 4200 : 6500)
  }
  video.addEventListener('seeking',watchSeek)
  video.addEventListener('play',()=>{if(video.seeking)watchSeek()})
  video.addEventListener('pause',()=>clearTimeout(seekTimer))
  video.addEventListener('playing',()=>{
    if(!video.seeking&&video.readyState>=3){clearTimeout(seekTimer);seekRecovered=false}
  })
  const oldCleanup=cleanup
  const checkpoint=()=>{if(document.hidden&&video.currentTime>0)save()}
  document.addEventListener('visibilitychange',checkpoint)
  cleanup=()=>{
    clearTimeout(retryTimer)
    clearTimeout(seekTimer)
    document.removeEventListener('visibilitychange',checkpoint)
    oldCleanup()
  }
  video.addEventListener("timeupdate",()=>{if(video.currentTime>0)last32=video.currentTime})
  function reconnect32(target){
    if(!video.isConnected)return
    clearTimeout(retryTimer)
    $("#videoError").textContent=""
    seek6=target??(last32||item.position||0)
    video.load()
    video.play().catch(()=>{})
  }
  video.addEventListener('online-retry',()=>{if(video.error?.code===2)reconnect32()})
  video.addEventListener('playing',()=>{clearTimeout(retryTimer);retried=0})
  video.onerror = () => {
    if (!video.isConnected) return;
    if (retried<2 && video.error?.code === 2 && navigator.onLine) {
      retryTimer=setTimeout(reconnect32,1200*++retried);
      return;
    }
    api("fault", { id, code: video.error?.code }).catch(() => {});
    $("#videoError").innerHTML =
      'Verifique a conexão ou o formato do vídeo. <button id="retry6">Tentar de novo</button>';
    $("#retry6").onclick = () => {
      $("#videoError").textContent = "";
      retried=0;reconnect32();
    };
  };
  function save() {
    if (opts(profile).private || !Number.isFinite(video.duration)) return;
    item.position = video.ended ? 0 : video.currentTime;
    item.duration = video.duration;
    item.updated = Date.now();
    sendProgress900({id,profile:p,position:item.position,duration:item.duration,at:item.updated});
  }
  video.onpause = save;
  video.ontimeupdate = () => {
    if (Date.now() - saved > 15000) {
      saved = Date.now();
      save();
    }
  };
  window.onpagehide = save;
  video.onended = () => {
    save();
    if (!opts(profile).private)
      library.history.unshift({
        item: id,
        ends: 1,
        seconds: 0,
        day: new Date().toISOString().slice(0, 10),
      });
    if(guest900)return;
    if(room900?.queue.length)return next900();
    if(item.series&&marathon900===item.series&&episode900(item))return next900();
    if (finish9(item)) return;
    const next = sorted(library.items).find(
      (i) =>
        item.kind === "Episode" &&
        ((i.parent === item.parent &&
          i.parent &&
          i.episode === item.episode + 1) ||
          (i.series &&
            i.series === item.series &&
            i.season === item.season + 1 &&
            i.episode === 1)),
    );
    if (channel6) {
      const { i, t } = channel6.schedule(channel6.items);
      seek6 = t;
      play(i.id);
    } else if (next && opts(profile).next !== false) countdown12(next, item);
    else detail(item.id);
  };
}
async function manage() {
  const m = await api("manage");
  const gb = (n) =>
    (Number(n) / 1073741824).toLocaleString("pt-BR", {
      maximumFractionDigits: 2,
    }) + " GB";
  const requests = (done) => m.requests.filter(w => (w.status === "Concluído") === done)
    .map(w => '<div class="entry502"><div><strong>' + esc(w.title) +
      '</strong><small>' + esc(me.profiles.find(p => p.id === w.profile)?.name || "Perfil removido") +
      '</small></div>' + (done ? "" : button("done", "Concluir", w.id)) + "</div>").join("");
  const historyRows = requests(true);
  const storage = m.storage;
  const panel = '<section class="admin502"><h1>Administração</h1><section><h2>Google Drive</h2>' +
    (storage?.limit ? '<progress aria-label="Espaço usado" value="'+Number(storage.usage)+'" max="'+Number(storage.limit)+'"></progress>' : "") +
    '<p>' + (storage ? gb(storage.usage)+(storage.limit ? " de "+gb(storage.limit) : "")+" usados" : "Espaço indisponível") + '</p>' +
    '<div class="line">'+button("sync","Sincronizar")+button("health1100","Saúde do acervo","0")+
    m.folders.map(f => '<a target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/'+encodeURIComponent(f.FolderId)+'">'+esc(f.Name)+' ↗</a>').join("")+
    '</div><small>TMDB · '+(m.tmdb?"Configurado":"Sem chave")+'</small></section>'+
    '<section><h2>Aparelhos · '+m.devices.length+'</h2>'+button("activate","Autorizar TV")+
    m.devices.map(d => '<div class="entry502"><div><strong>'+esc(d.label)+(d.id===me.id?" · Este aparelho":"")+
      '</strong><small>'+(d.owner?"Administrador":"Espectador")+" · até "+new Date(d.expiry).toLocaleDateString("pt-BR")+" · #"+esc(d.id.slice(-6).toUpperCase())+
      '</small></div>'+(d.id===me.id?"":button("revoke","Remover",d.id))+'</div>').join("")+
    '</section><section><h2>Pedidos</h2>'+(requests(false)||"<p>Nenhum pedido pendente.</p>")+
    (historyRows ? "<details><summary>Concluídos</summary>"+historyRows+"</details>" : "")+"</section></section>";
  draw(panel, button("profiles","Perfis")+button("exit","Sair"));
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const { action: a, value: v } = b.dataset;
  try {
    if (["hide12", "done12", "like", "quick12", "rate6", "forget6"].includes(a))
      hold17 = performance.now() + 12000;
    if (await event12(a, v, b)) return;
    await events6(a, v);
    if (a === "copy9") copy9(v);
    if (a === "shelf9") shelf9(v);
    if (a === "studio9") studio9();
    if (a === "prelude40") prelude40(v);
    if (a === "inspect9") inspect9(v);
    if (a === "map9") map9(v);
    if (a === "season9")
      moreGrid(
        "Temporada " + v,
        sorted(
          library.items.filter(
            (i) => i.series === series9 && String(i.season) === v,
          ),
        ),
      );
    if (a === "extra6") trailer({ meta: { extra: { trailer: v } } });
    if (a === "explore") {
      await refresh();
      explore();
    }
    if (a === "ambient") ambient();
    if (a === "prefs") preferences();
    if (a === "random" && library.items.length)
      detail(
        library.items[Math.floor(Math.random() * library.items.length)].id,
      );
    if (a === "trailer") trailer(library.items.find((i) => i.id === v));
    if (a === "topic" || a === "actor") {
      const found = library.items.filter(
        (i) =>
          i.meta?.genres?.includes(v) ||
          i.meta?.people?.some((p) => p.Name === v),
      );
      const person = found
        .flatMap((i) => i.meta.people || [])
        .find((p) => p.Name === v && p.tmdbId);
      const bio = person
        ? (
            await api("person", {
              id: found[0].id,
              person: person.tmdbId,
            }).catch(() => ({}))
          ).bio
        : "";
      screen = "topic";
      draw(
        "<h1>" +
          esc(v) +
          "</h1><p>" +
          esc(bio) +
          "</p>" +
          row("No acervo", found),
        links(),
      );
    }
    if (a === "activate") location.assign("/ativar");
    if (a === "profiles") {
      search9 = null;
      editMode = false;
      me = await api("me");
      profiles();
    }
    if (a === "pair") await pair();
    if(a==="health1100"){
      const page=Number(v)
      const {rows}=await api("health1100?page="+page)
      draw("<h2>Saúde do acervo</h2>"+rows.slice(0,25).map(({id,title,d})=>'<details><summary>'+esc(title)+' · '+esc(d.codec==="unknown"?"Revisar áudio":d.codec||"Na fila")+'</summary><p>'+esc([d.video,...(d.tracks||[]).map(t=>[t.codec,t.lang,t.channels&&t.channels+" canais"].filter(Boolean).join(" "))].filter(Boolean).join(" · "))+'</p>'+button("redo1100","Reanalisar",id)+'</details>').join("")+(page?button(a,"Anterior",String(page-1)):"")+(rows.length>25?button(a,"Próxima",String(page+1)):""),button("manage","Administração"))
    }
    if(a==="redo1100"){await api("health1100",{id:v});b.disabled=true;b.textContent="Na próxima sincronização"}
    if (a === "manage") await manage();
    if (a === "exit") {
      localStorage.removeItem("playDefault");
      await api("exit", {});
      try{await caches.delete("catalog-40")}catch{}
      location.replace("/");
    }
    if (a === "choose") {
      await locked;
      const chosen = me.profiles.find((p) => p.id === v);
      const pin = chosen.locked
        ? await new Promise((resolve) => {
            const d = dialog(
              '<h2>PIN do perfil</h2><input type="password" inputmode="numeric" maxlength="8"><button id="unlock">Entrar</button>',
            );
            const input = d.querySelector("input");
            input.focus();
            d.querySelector("#unlock").onclick = () => {
              resolve(input.value);
              d.close();
            };
            input.onkeydown = (e) => {
              if (e.key === "Enter") d.querySelector("#unlock").click();
            };
            d.addEventListener("close", () => resolve(null));
          })
        : "";
      if (pin === null) return;
      await api("enter", { profile: v, pin });
      profile = chosen;
      await refresh();
      home();
    }
    if(a==="wish2000"&&!profile.kids)return wishes2000()
    if (["home", "liked", "wish"].includes(a)) home(a);
    if (["home", "profiles", "liked", "wish"].includes(a)) search9 = null;
    if (a === "play") {
      if (noteFor(v, "state12")) record(v, "state12", null).catch(()=>toast("Não foi possível atualizar o histórico."));
      channel6 = null;
      history.pushState({ cinema: "player", id: v }, "", location.pathname);
      play(v,b);
    }
    if (a === "detail") {
      history.pushState({ cinema: "detail", id: v }, "", location.pathname);
      if (!["detail", "player"].includes(screen)) {
        lastBrowse = screen;
        scroll6 = scrollY;save40();
      }
      detail(v,b);
      palette9();
    }
    if (a === "like") { globalThis.SymplesUI?.play(b,"pop"); await like17(v); }
    if (a === "pip") await $("video").requestPictureInPicture();
    if (a === "speed") {
      const t = $("video");
      t.playbackRate = t.playbackRate >= 2 ? 0.5 : t.playbackRate + 0.25;
      b.textContent = t.playbackRate + "×";
    }
    if (a === "install") {
      if(!install)return
      const prompt=install
      install=null
      await prompt.prompt()
      b.remove();
    }
    if (["revoke", "done", "sync"].includes(a)) {
      if (a === "revoke" && !confirm("Remover o acesso deste aparelho?")) return;
      b.disabled = true;
      await api(a, { id: v });
      await manage();
      toast(a === "sync" ? "Sincronização concluída" : "Atualizado");
    }
  } catch (err) {
    b.disabled = false;
    toast(err.message);
  }
});
document.onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    a = form.id,
    data = Object.fromEntries(new FormData(form));
  try {
    await api(a, { ...data, label, profile: profile?.id });
    if (a === "approve") {
      code = "";
      history.replaceState({}, "", "/");
      draw(
        "<h1>Tela autorizada</h1><p>A escolha de perfil aparecerá em alguns segundos no outro aparelho.</p>" +
          button("profiles", "Ver perfis"),
      );
      return;
    }
    if (a === "wish") {
      const title = String(new FormData(e.target).get("title") || "").trim();
      if (!library.wishes.some((w) => w.title === title)) {
        library.wishes.unshift({ title, status: "Pendente" });
        e.target.insertAdjacentHTML(
          "afterend",
          "<p>" + esc(title) + " · Pendente</p>",
        );
      }
      e.target.reset();
      toast("Pedido registrado.");
      return;
    }
    me = await api("me");
    if (a === "profile") profiles();
    else await start();
  } catch (err) {
    toast(err.message);
  }
};
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
document.addEventListener("keydown", (e) => {
  if (screen === "ambient") {
    e.preventDefault();
    home();
    return;
  }
  if (screen === "player" && e.target.matches("input")) return;
  if (!e.key.startsWith("Arrow") || e.target.matches("input,video")) return;
  const els = [
    ...($("dialog[open]") || document).querySelectorAll(
      "a,button,summary,input,video",
    ),
  ].filter((b) => b.offsetWidth && !b.disabled);
  const i = els.indexOf(document.activeElement);
  if (i >= 0) {
    const rect = e.target.getBoundingClientRect(),
      dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0,
      dy = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const best = els
      .map((el) => {
        const r = el.getBoundingClientRect(),
          x = r.left + r.width / 2 - rect.left - rect.width / 2,
          y = r.top + r.height / 2 - rect.top - rect.height / 2;
        return {
          el,
          dist:
            x * dx + y * dy > 3
              ? Math.hypot(x, y) + Math.abs(x * dy + y * dx) * 3
              : Infinity,
        };
      })
      .sort((a, b) => a.dist - b.dist)[0];
    if (best && isFinite(best.dist)) {
      e.preventDefault();
      best.el.focus();
      return;
    }
  }
  e.preventDefault();
  els[
    i < 0
      ? 0
      : (i + (/Right|Down/.test(e.key) ? 1 : -1) + els.length) % els.length
  ]?.focus();
});
window.addEventListener('appinstalled',()=>{
  install=null
  document.querySelectorAll('[data-action="install"],[data-action="help12"]').forEach(b=>b.remove())
  toast('Symples Play instalado.')
})
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/play-sw.js",{updateViaCache:'none'}).then(reg=>{
    let checked=Date.now()
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden&&!reg.waiting&&Date.now()-checked>3600000){
        checked=Date.now()
        reg.update().catch(()=>{})
      }
    })
  }).catch(()=>{});
if(!window.symplesInviteOpen&&!location.hash.startsWith("#phone=")) (async()=>{
 if(typeof bridgeArrival==="function"&&await bridgeArrival())return
 try{me=await api("me")}catch(err){
  if(err.status===401&&typeof bridgeStart==="function"&&await bridgeStart())return
 }
 return start()
})().catch(err=>toast(err.message))


document.addEventListener("visibilitychange",async()=>{
 if(document.hidden||!me||!profile||screen==="watch")return
 const previous=me
 try{
 const fresh=await api("me")
 if(me!==previous||JSON.stringify(me.style)===JSON.stringify(fresh.style))return
 me.style=fresh.style
 if(screen==="home"&&!document.querySelector("dialog[open]")&&!$("#search")?.value)home()
 }catch{}
})

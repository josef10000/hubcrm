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
    throw Error(v.error || "Falha ao acessar o cinema. Tente de novo.");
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
  window.onpagehide = null;
  clearTimeout(timer);
  main.innerHTML = content;
  nav.innerHTML = links + (install ? button("install", "Instalar") : "");
  window.scrollTo(0, 0);
}
const landscape =
  '<div class="sun"></div><svg class="land" viewBox="0 0 800 540" preserveAspectRatio="none" style="height:77%" aria-hidden="true"><path fill="#8e4b65" d="M0 94L70 115 138 90 285 170 351 143 460 233 568 191 611 211 800 127V540H0"/><path fill="#512f55" d="M0 126L76 184 168 149 210 172 336 260 395 230 508 267 665 197 712 206 800 139V540H0"/><path fill="#2b2242" d="M0 176L215 243 295 291 390 311 565 302 690 252 800 183V540H0"/><path fill="#16162e" d="M0 237L163 284 362 359 488 352 676 317 800 263V540H0"/><path fill="#0e1022" d="M0 306Q250 426 445 415T800 313V540H0"/></svg>';
const login =
  '<form id="login"><input required name="password" type="password" autocomplete="current-password" placeholder="Senha do administrador" aria-label="Senha do administrador"><button class="hot">Entrar</button></form><small>Use em um aparelho pessoal. Esta sessão poderá autorizar outros dispositivos por 90 dias.</small>';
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
        : profiles();
  draw(
    '<div class="welcome"><div class="art">' +
      landscape +
      '<div class="stack"><span class="tag">Cinema privado</span><h1>A sala é sua.</h1><p>Seus filmes e séries, no seu tempo.</p></div></div><div class="stack">' +
      (activating || location.pathname === "/gestao"
        ? '<span class="tag">Acesso do responsável</span><h2>Entre para continuar</h2>' +
          login
        : '<span class="tag">Boas-vindas</span><h2>Conecte esta tela</h2><p>Abra a câmera do celular e leia o QR Code para aprovar este aparelho.</p><div id="pair">Gerando código…</div><details><summary>Entrar como administrador neste aparelho</summary>' +
          login +
          "</details>") +
      "</div></div>",
  );
  if ($("#pair")) pair().catch((e) => toast(e.message));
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
    '</div><div class="stack"><small>Ou acesse no celular<br>' +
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
  history.replaceState({}, "", "/");
  profile = null;
  draw(
    '<div class="profiles stack"><span class="tag">Symples Play</span><h1>Quem vai assistir?</h1><div class="faces">' +
      me.profiles
        .map((p) =>
          button("choose", avatar(p.avatar) + esc(p.name), p.id, "face"),
        )
        .join("") +
      "</div>" +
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
      "</div>",
    (me.owner
      ? button("manage", "Gerenciar") + button("activate", "Autorizar TV")
      : "Tela " + esc(me.id.slice(-6).toUpperCase())) + button("exit", "Sair"),
  );
}
function artwork(item, large = false) {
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
      ? '<img alt="" class="poster" loading="lazy" src="https://image.tmdb.org/t/p/' +
        (large ? "w1280" : "w500") +
        path +
        '">'
      : "")
  );
}
const title = (i) => esc(i.title.replace(/\.(mp4|mkv|webm|avi)$/i, ""));
const links = () =>
  button("home", "Início") +
  button("liked", "Minha lista") +
  button("wish", "Pedidos") +
  button("profiles", "◉ " + esc(profile.name));
async function refresh() {
  library = await api("list", { profile: profile.id });
}
const tile = (i) =>
  button(
    "detail",
    '<div class="art">' +
      artwork(i) +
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
    ...(m.genres || []).slice(0, 3),
  ].filter(Boolean);
  return (
    '<div class="hero art ' +
    (screen === "detail" ? "full" : "") +
    '">' +
    artwork(i, true) +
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
    esc(i.info) +
    '</p><div class="line">' +
    button("play", i.position ? "▶ Continuar" : "▶ Assistir", i.id, "hot") +
    button("like", i.liked ? "✓ Na minha lista" : "+ Minha lista", i.id) +
    (screen === "detail" ? "" : button("detail", "Detalhes", i.id)) +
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
                  esc(p.Name) +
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
  screen = type;
  const list = library.items,
    keep = list
      .filter((i) => i.position > 0)
      .sort((a, b) => b.updated - a.updated);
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
          ? hero(keep[0] || list[0]) +
            row("Continuar assistindo", keep) +
            row("Adicionados recentemente", list.slice(0, 6)) +
            row(
              "Filmes",
              list.slice(6).filter((i) => i.kind === "Movie"),
            ) +
            row(
              "Séries",
              list.filter((i) => i.kind === "Episode"),
            )
          : "<h2>Sua sala está pronta.</h2><p>O catálogo ainda está vazio. Sincronize uma pasta na gestão do cinema.</p>";
  draw(
    '<input id="search" placeholder="Buscar no cinema" aria-label="Buscar no cinema" style="margin:0 0 18px;width:100%"><div id="content">' +
      content +
      "</div>",
    links(),
  );
  const normal = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  $("#search").oninput = (e) => {
    $("#content").innerHTML = e.target.value
      ? row(
          "Resultados",
          list.filter((i) =>
            normal(
              [
                i.title,
                i.info,
                ...(i.meta?.genres || []),
                ...(i.meta?.people || []).map((p) => p.Name),
              ].join(" "),
            ).includes(normal(e.target.value)),
          ),
        ) || "<p>Nenhum título encontrado.</p>"
      : content;
  };
}
function detail(id) {
  screen = "detail";
  const item = library.items.find((i) => i.id === id),
    matches = similar(item);
  draw(
    hero(item) +
      (matches.length
        ? row("Por gênero ou equipe em comum", matches)
        : row(
            "Mais na biblioteca",
            library.items.filter((i) => i.id !== id).slice(0, 6),
          )),
    links(),
  );
}
function play(id) {
  const item = library.items.find((i) => i.id === id),
    p = profile.id;
  draw(
    '<section class="stack"><h2>' +
      title(item) +
      '</h2><video playsinline autoplay controls src="/cinema/video?id=' +
      encodeURIComponent(id) +
      '"></video><div class="line">' +
      button("speed", "Velocidade · 1×") +
      button("pip", "Janela flutuante") +
      button("detail", "Voltar", id) +
      '</div><p id="videoError"></p></section>',
    links(),
  );
  const video = $("video");
  if (!document.pictureInPictureEnabled) $("[data-action=pip]").hidden = true;
  let saved = 0;
  video.onloadedmetadata = () => {
    if (item.position && item.position < video.duration)
      video.currentTime = item.position;
  };
  video.onerror = () =>
    ($("#videoError").textContent =
      "Falha na reprodução direta. Confira o acesso ao Drive e o formato do arquivo.");
  function save() {
    if (!Number.isFinite(video.duration)) return;
    item.position = video.ended ? 0 : video.currentTime;
    item.duration = video.duration;
    item.updated = Date.now();
    fetch("/cinema/progress", {
      method: "POST",
      headers: { "X-Cinema": "1", "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        id,
        profile: p,
        position: item.position,
        duration: item.duration,
      }),
    }).catch(() => toast("Progresso não salvo."));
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
    const next = library.items.find(
      (i) =>
        item.kind === "Episode" &&
        i.parent === item.parent &&
        i.parent &&
        i.episode === item.episode + 1,
    );
    if (next) play(next.id);
  };
}
async function manage() {
  const m = await api("manage");
  const gb = (n) =>
    (Number(n) / 1073741824).toLocaleString("pt-BR", {
      maximumFractionDigits: 2,
    }) + " GB";
  draw(
    '<section class="stack"><span class="tag">Administração</span><h1>Minha sala</h1><h2>Google Drive</h2><p>' +
      (m.storage
        ? gb(m.storage.usage) +
          (m.storage.limit ? " de " + gb(m.storage.limit) : "") +
          " usados na conta"
        : "Espaço indisponível") +
      '</p><div class="line">' +
      m.folders
        .map(
          (f) =>
            '<a target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/' +
            encodeURIComponent(f.FolderId) +
            '">Adicionar em ' +
            esc(f.Name) +
            " ↗</a>",
        )
        .join("") +
      button("sync", "Sincronizar agora") +
      (m.tmdb ? "<small>TMDB · chave configurada</small>" : "") +
      "</div><h2>Aparelhos autorizados</h2>" +
      m.devices
        .map(
          (d) =>
            '<div class="line">' +
            esc(d.label) +
            " #" +
            esc(d.id.slice(-6).toUpperCase()) +
            " · " +
            (d.owner ? "Administrador" : "Espectador") +
            " · até " +
            new Date(d.expiry).toLocaleDateString("pt-BR") +
            (d.id === me.id
              ? " · Este aparelho"
              : button("revoke", "Remover", d.id)) +
            "</div>",
        )
        .join("") +
      "<h2>Pedidos</h2>" +
      (m.requests
        .map(
          (w) =>
            '<div class="line">' +
            esc(me.profiles.find((p) => p.id === w.profile)?.name) +
            " · " +
            esc(w.title) +
            (w.status === "Concluído"
              ? " ✓"
              : button("done", "Concluir", w.id)) +
            "</div>",
        )
        .join("") || "<p>Nenhum pedido ainda.</p>") +
      "</section>",
    button("profiles", "Perfis") +
      button("activate", "Autorizar TV") +
      button("exit", "Sair"),
  );
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  const { action: a, value: v } = b.dataset;
  try {
    if (a === "activate") location.assign("/ativar");
    if (a === "profiles") profiles();
    if (a === "pair") await pair();
    if (a === "manage") await manage();
    if (a === "exit") {
      await api("exit", {});
      location.replace("/");
    }
    if (a === "choose") {
      profile = me.profiles.find((p) => p.id === v);
      await refresh();
      home();
    }
    if (["home", "liked", "wish"].includes(a)) home(a);
    if (a === "play") play(v);
    if (a === "detail") detail(v);
    if (a === "like") {
      await api("like", { profile: profile.id, id: v });
      await refresh();
      screen === "detail" ? detail(v) : home(screen);
    }
    if (a === "pip") await $("video").requestPictureInPicture();
    if (a === "speed") {
      const t = $("video");
      t.playbackRate = t.playbackRate >= 2 ? 1 : t.playbackRate + 0.25;
      b.textContent = t.playbackRate + "×";
    }
    if (a === "install") {
      await install.prompt();
      install = null;
      b.remove();
    }
    if (["revoke", "done", "sync"].includes(a)) {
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
      await refresh();
      home("wish");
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
  if (!$("[data-action=install]"))
    nav.insertAdjacentHTML("beforeend", button("install", "Instalar"));
});
document.addEventListener("keydown", (e) => {
  if (!e.key.startsWith("Arrow") || e.target.matches("input,video")) return;
  const els = [
    ...document.querySelectorAll("a,button,summary,input,video"),
  ].filter((b) => b.offsetWidth && !b.disabled);
  const i = els.indexOf(document.activeElement);
  e.preventDefault();
  els[
    i < 0
      ? 0
      : (i + (/Right|Down/.test(e.key) ? 1 : -1) + els.length) % els.length
  ]?.focus();
});
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/play-sw.js").catch(() => {});
api("me")
  .then((v) => {
    me = v;
    return start();
  })
  .catch((err) => (me ? toast(err.message) : start()));

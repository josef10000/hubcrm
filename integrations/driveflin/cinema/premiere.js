let slides12 = [],
  slide12 = 0,
  rotation12,
  paused12 = false,
  weather12,
  forecast12 = 0;
const setting12 = (k) => localStorage.getItem(pref(k));
const reduced12 = () =>
  (profile && economy40()) ||
  matchMedia("(prefers-reduced-motion:reduce)").matches ||
  me.style?.motion === "off";
const icons12 = {
  search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 21h4",
  menu: "M3 6h18M3 12h18M3 18h18",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0",
};
const glyph12 = (k, label) =>
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-label="' +
  label +
  '"><title>' +
  label +
  '</title><path d="' +
  icons12[k] +
  '"/></svg>';
const primary12 = () =>
  button("home", "Início") +
  button("movies", "Filmes") +
  button("series", "Séries") +
  button("tv", "TV") +
  button("hub12", "Explorar ⌄") + button("room900","Sala");
function nav12() {
  return (
    '<span class="primary12">' +
    primary12() +
    "</span>" +
    button("hub12", glyph12("menu", "Menu"), "", "mobile12") +
    button("find12", glyph12("search", "Buscar")) +
    button("news12", glyph12("bell", "Novidades")) +
    button(
      "user12",
      glyph12("user", "Perfil") + "<span>" + esc((typeof passportData==="function"&&passportData(profile)?.name)||profile.name) + "</span>",
      "",
      "who12",
    )
  );
}
function surface12() {
  requestAnimationFrame(railsFit12);
  reflect12();

  const body = document.body;
  if (!document.querySelector(".hero"))
    document.body.style.removeProperty("--dynamic12");
  const active = !!(profile && library && $(".primary12"));
  body.classList.toggle(
    "immersive",
    active && !!$(".hero") && !$("#search")?.value,
  );
  body.classList.toggle("private12", screen === "ambient");
  body.classList.toggle(
    "tv12",
    active &&
      (setting12("big12") === "on" ||
        (label === "Televisão" && setting12("big12") !== "off")),
  );
  body.dataset.skin = active ? setting12("skin12") || "original" : "original";
  const accent=active?((typeof passportData==="function"&&passportData(profile)?.color)||cfg32("identity32").color):null
  if(active&&body.dataset.skin==="original"&&/^#[a-f0-9]{6}$/i.test(accent))body.style.setProperty("--coral",accent)
  else body.style.removeProperty("--coral")
  const rgb=getComputedStyle(body).getPropertyValue("--coral").trim()
  const channels=rgb.match(/^#([a-f0-9]{6})$/i)?.[1]?.match(/../g)?.map(x=>parseInt(x,16))
  body.style.setProperty("--text403",channels&&channels[0]*.299+channels[1]*.587+channels[2]*.114<145?"white":"#151319")
  if (!active) return;
  if (screen !== "home") clearInterval(rotation12);
  if (screen === "detail") tint12();
  paint32();
  nav
    .querySelector(
      '[data-action="' +
        ({ home: "home", tv: "tv", studio: "hub12", explore: "hub12" }[
          screen
        ] || "none") +
        '"]',
    )
    ?.setAttribute("aria-current", "page");
  if (
    nav.querySelector("[data-action=news12]") &&
    setting12("news12") !== newsKey12()
  )
    nav.querySelector("[data-action=news12]").classList.add("unread12");
  if(profile && screen==="home") localStorage.setItem("symples-motion-play-off",setting12("intro12")==="off"||me.style?.motion==="off"?"1":"0");
  if (body.classList.contains("tv12"))
    requestAnimationFrame(() => {
      if (!$("dialog[open]"))
        (
          main.querySelector(".hero .hot,button") || nav.querySelector("button")
        )?.focus({ preventScroll: true });
    });
}
function settings12(el) {
  el.insertAdjacentHTML(
    "beforeend",
    '<h3>Aparência</h3><div class="line">' +
      ["Original", "Noir", "Aurora", "Golden", "Midnight", "Dynamic"]
        .map(
          (t) =>
            '<button data-skin="' + t.toLowerCase() + '">' + t + "</button>",
        )
        .join("") +
      "</div>" +
      [
        ["big12", "Modo televisão"],
        ["autoNight2000","Suavizar a tela das 22h às 6h"],
        ["preview2000","Prévia silenciosa do arquivo ao passar o mouse"],
        ["intro12", "Abertura da marca", true],
        ["blur12", "Preenchimento ambiente", true],
        ["full12", "Tentar tela cheia ao iniciar"],
        ["rotate12", "Alternar destaques", true],
      ]
        .map(
          ([k, t, on]) =>
            '<p><label><input type="checkbox" id="' +
            k +
            '" ' +
            ((setting12(k) ?? (on ? "on" : "off")) === "on" ? "checked" : "") +
            "> " +
            t +
            "</label></p>",
        )
        .join(""),
  );
  el.classList.add("appearance403");
  const paint = () =>
    el.querySelectorAll("[data-skin]").forEach((b) => {
      b.classList.toggle(
        "hot",
        b.dataset.skin === (setting12("skin12") || "original"),
      );
      b.setAttribute("aria-pressed",String(b.classList.contains("hot")));
      b.onclick = () => {
        localStorage.setItem(pref("skin12"), b.dataset.skin);
        savePrefs17();
        surface12();
        paint();
        tint12();
      };
    });
  paint();
}
function tint12(){colors32($(".hero img.poster"))}
function queue12(items) {
  const done = new Set(
    library.history.filter((h) => h.ends).map((h) => h.item),
  );
  const state = new Map(
    library.notes
      .filter((n) => n.kind === "state12")
      .map((n) => [n.item, n.value]),
  );
  const finished = (i) =>
    state.get(i.id) === "done" ||
    (!i.position && done.has(i.id)) ||
    (i.duration > 0 && i.position >= i.duration * 0.97);
  const queue = [],
    series = new Set();
  const episodes = sorted(items.filter((i) => i.series));
  for (const i of [...items].sort((a, b) => b.updated - a.updated)) {
    if (state.get(i.id) === "hide" || (i.series && series.has(i.series)))
      continue;
    let pick = i;
    if (finished(i)) {
      if (!i.series) continue;
      pick = episodes.find(
        (j) =>
          j.series === i.series &&
          (j.season > i.season ||
            (j.season === i.season && j.episode > i.episode)) &&
          !finished(j) &&
          !state.has(j.id),
      );
      if (!pick) continue;
    } else if (
      !(i.position >= Math.max(5, Math.min(30, (i.duration || 600) * 0.05)))
    )
      continue;
    if (i.series) series.add(i.series);
    queue.push(pick);
  }
  return { queue, finished };
}
function rail12(name, items, resume = false) {
  if (!items.length) return "";
  return (
    '<section class="rail12" data-rail="' +
    (resume ? "resume" : esc(name)) +
    '"><div><h2>' +
    esc(name) +
    "</h2>" +
    (name==="Em cartaz"?button("all","Ver catálogo","", "catalog402"):"") + button("left12", "‹", "", "arrow12") +
    button("right12", "›", "", "arrow12") +
    '</div><div class="strip12">' +
    items
      .map(
        (i) =>
          "<article>" +
          button(
            resume ? "play" : "detail",
            '<div class="art">' +
              artwork(i, name!=="Em cartaz", true) +
              (i.position
                ? '<progress value="' +
                  i.position +
                  '" max="' +
                  (i.duration || 1) +
                  '"></progress>'
                : "") +
              '<span class="play12">▶</span></div><b>' +
              title(i) +
              "</b><small>" +
              esc(
                [
                  i.series
                    ? "T" + i.season + " · E" + i.episode
                    : i.meta?.releaseDate?.slice(0, 4),
                  resume
                    ? i.position
                      ? "Restam " +
                        Math.ceil(Math.max(0, i.duration - i.position) / 60) +
                        " min"
                      : "Próximo episódio"
                    : i.meta?.genres?.[0],
                ]
                  .filter(Boolean)
                  .join("　·　 "),
              ) +
              "</small>",
            i.id,
            "tile",
          ) +
          button("quick12", "•••", i.id, "dots12") +
          "</article>",
      )
      .join("") +
    "</div></section>"
  );
}
function landing(items) {
  const { queue, finished } = queue12(items),
    seen = new Set(queue.map((i) => i.id));
  const fresh = items.filter(
    (i) =>
      !seen.has(i.id) && !finished(i) && noteFor(i.id, "state12") !== "hide",
  );
  // The feature uses the catalogue in arrival order, independently of personal progress.
  const pin = items.find((i) => i.id === me.style?.focus);
  const represented = new Set(pin?.series ? [pin.series] : []),
    recent = [];
  for (const i of items) {
    if (i.series && represented.has(i.series)) continue;
    if (i.series) represented.add(i.series);
    recent.push(i);
  }
  const art = recent.filter((i) => i.backdrop || i.poster);
  if(typeof balance32==="function")balance32(art);
  slides12 = [...new Set([pin, ...art, ...recent].filter(Boolean))].slice(0, 5);
  const ranked = typeof rank32==="function"?rank32(fresh):suggestions(fresh);
  slide12 = 0;
  paused12 = false;
  if (slides12.length) seen.add(slides12[0].id);
  const take = (name, arr, n = 10) => {
    const a = arr.filter((i) => i && !seen.has(i.id)).slice(0, n);
    if (!a.length) return "";
    a.forEach((i) => seen.add(i.id));
    return rail12(name, a);
  };
  // Keep the poster shelf independent from watch state, including single-title libraries.
  const posters = recent.filter(i=>i.id!==slides12[0]?.id).slice(0,6);
  if(posters.length<6 && slides12[0])posters.push(slides12[0]);
  posters.forEach(i=>seen.add(i.id));
  let html =
    (slides12.length ? '<div id="feature12">' + stage12() + "</div>" : "") +
    '<div id="rails12">' +
    rail12("Continue assistindo", queue, true) + rail12("Em cartaz", posters) +
    rail12("Minha lista", items.filter((i) => i.liked).slice(0, 12));
  const groups = {
    personal: ["Escolhidos para você", ranked],
    recent: ["Adicionados recentemente", fresh],
    top: [
      "Em alta na sua casa",
      library.top.map((t) => items.find((i) => i.id === t.item)),
    ],
    tonight: [
      "Para hoje",
      fresh.filter((i) => duration9(i) > 0 && duration9(i) <= 5700),
    ],
    series: ["Séries", fresh.filter((i) => i.series)],
  };
  if (items.length >= 8) {
    for (const key of (
      me.style?.rows || "personal,recent,top,tonight,series"
    ).split(","))
      if (Object.hasOwn(groups, key))
        html += take(
          ...groups[key],
          Math.max(3, Math.min(12, Math.floor(items.length / 6))),
        );
    const recentWatch=library.history.find(h=>h.ends)
    const source=recentWatch&&items.find(i=>i.id===recentWatch.item)
    const genre=source?.meta?.genres?.[0]
    if(genre)html+=take("Porque você assistiu "+source.title,fresh.filter(i=>i.meta?.genres?.includes(genre)),6)
    html+=take("Clássicos",fresh.filter(i=>parseInt(i.meta?.releaseDate)<1980),6)
    html+=take("Uma noite de suspense",fresh.filter(i=>i.meta?.genres?.some(g=>["Thriller","Suspense","Mistério"].includes(g))),6)
    html+=take("Vale a pena rever",items.filter(i=>finished(i)&&i.liked),6)
    html+=take("Para assistir em família",fresh.filter(i=>i.meta?.genres?.includes("Família")),6)
    html += take("Descobertas", fresh.slice().reverse(), 8);
  }
  html +=
    take("No seu cinema", fresh, 18) +
    take("Assistir novamente", items.filter(finished), 10) +
    take("Mais títulos", items, 8);
  return (
    html +
    '<div id="mood12"></div>' +
    (items.length > seen.size ? button("all", "Todo o catálogo") : "") +
    "</div>"
  );
}
function recent2000(item){
 const value=Number(item?.added)||Date.parse(item?.added)
 const age=Date.now()-(value<1e11?value*1000:value)
 return age>=0&&age<7*86400000
}
function stage12() {
  const item = slides12[slide12];
  return (
    '<div class="browse402" role="group" aria-label="Catálogo">'+button("home","Início")+button("movies","Filmes")+button("series","Séries")+button("tv","TV")+'</div>'+
    (recent2000(item)?'<span class="premiere2000">Symples Premiere</span>':'')+
    hero(item).replace(
      'loading="lazy"',
      'loading="eager" fetchpriority="high"',
    ) +
    (slides12.length > 1
      ? '<div class="switch12">' +
        slides12
          .map((_, j) =>
            button(
              "goto12",
              "<span> Destaque " + (j + 1) + "</span>",
              j,
              j === slide12 ? "current12" : "",
            ),
          )
          .join("") +
        button("pause12", pauseIcon12()) +
        "</div>"
      : "")
  );
}
function start12() {
  clearInterval(rotation12);
  clearTimeout(autotrailer);
  resetIdle();
  const host = $("#feature12");
  if (!host) return;
  const change = () => {
    reflect12();feature40();
    requestAnimationFrame(railsFit12);
    clearTimeout(autotrailer);
    tint12();
    if (
      !profile.kids &&
      setting12("trailer") === "on" &&
      me.style?.trailers !== false &&
      !reduced12()
    )
      autotrailer = setTimeout(() => {
        if (host.isConnected && !document.hidden && !$("dialog[open]"))
          trailer(slides12[slide12], true);
      }, 5500);
  };
  host.show12 = (index) => {
    slide12 = index;
    swapStage17(host);
    change();
  };
  change();
  rotation12 = setInterval(() => {
    if (!host.isConnected) return clearInterval(rotation12);
    if (
      slides12.length < 2 ||
      paused12 || document.body.dataset.cinema==="classic" ||
      setting12("rotate12") === "off" ||
      document.hidden ||
      reduced12() ||
      $("dialog[open]") ||
      host.querySelector(":focus-visible") ||
      host.querySelector("button:hover") ||
      performance.now() < hold17 ||
      scrollY > 100
    )
      return;
    host.show12((slide12 + 1) % slides12.length);
  }, 12000);
  if (Date.now() - forecast12 > 900000) {
    forecast12 = Date.now();
    api("weather", {})
      .then((d) => {
        weather12 = d;
        mood12();
      })
      .catch(() => {});
  }
  mood12();
  if (library.items.length >= 12)
    $("#mood12")?.insertAdjacentHTML("afterend", roll17(library.items));
}
function mood12() {
  if (!$("#mood12") || !weather12?.precipitation) return;
  requestAnimationFrame(railsFit12);
  const picks = library.items.filter(
    (i) =>
      labels9(i.id).includes("Dia de chuva") ||
      i.meta?.genres?.some((t) => /suspense|mistério|romance/i.test(t)),
  );
  $("#mood12").innerHTML = rail12(
    "Chuva em Carapicuíba · Para ficar em casa",
    picks.slice(0, 6),
  );
}
const newsKey12 = () =>
  [
    library.items.length,
    ...library.items.slice(0, 5).map((i) => i.id),
    ...library.wishes.map((w) => w.status),
  ].join("|");
function pop12(heading, html) {
  const d = dialog(
    "<h2>" + esc(heading) + '</h2><div class="choices12">' + html + "</div>",
  );
  d.classList.add("pop12");
  return d;
}
function technical12(i) {
  const facts = [
    ...(i.meta?.extra?.country || []),
    localStorage.getItem("playFormat" + i.id),
    i.bytes ? Math.ceil(i.bytes / 1048576) + " MB" : "",
  ].filter(Boolean);
  return (
    '<div class="line">' +
    button("quick12", "Mais opções", i.id) +
    (facts.length
      ? "<details><summary>Informações técnicas</summary>" +
        esc(facts.join(" · ")) +
        "</details>"
      : "") +
    "</div>"
  );
}
async function event12(a, v, b) {
  const parent = b.closest(".pop12");
  if (parent) parent.close();
  const item = () => library.items.find((i) => i.id === v);
  switch (a) {
    case "pass25": {
      const e=entries25().find(x=>x.id===v&&x.type==="ticket")
      const movie=e&&library.items.find(i=>i.id===e.item)
      if(movie)ticket17(movie,e)
      break
    }
    case "ticket17":
      ticket17(item());
      break;
    case "world25":club17();$("#filters17").children[1].click();break;
    case "album25":album25();break;
    case "club17":
      club17();
      break;
    case "find12":
      home();
      $("#search").classList.add("open12");
      document.body.classList.remove("immersive");
      $("#search").focus();
      break;
    case "right12":
    case "left12": {
      const rail = b.closest("section").querySelector(".strip12");
      rail.scrollBy({
        left: rail.clientWidth * 0.9 * (a === "left12" ? -1 : 1),
        behavior: reduced12() ? "instant" : "smooth",
      });
      break;
    }
    case "goto12":
      $("#feature12").show12(+v);
      break;
    case "pause12":
      paused12 = !paused12;
      b.innerHTML = pauseIcon12();
      if (!paused12) b.blur();
      if (paused12) {
        clearTimeout(autotrailer);
      }
      if (paused12) $(".hero iframe")?.remove();
      break;
    case "hub12":menu251(false);break;
    case "visitor40":visitor40();break;case "lab40":discovery40();break;case "health40":health40();break;case "pick32":pick32();break;
    case "mem32":mem32();break;
    case "why32":why32(item());break;
    case "identity32":identity32();break;
    case "agenda251":agenda251();break;
    case "plan251":book25(item());break;
    case "backup251":backup25();break;
    case "recap251":recap25();break;
    case "blind12":
      studio9();
      $("#blind9").click();
      break;
    case "user12":menu251(true);break;
    case "help12":
      dialog(
        "<h2>Instalar Symples Play</h2><p>No iPhone ou iPad, abra no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início.</p><p>No Android ou computador, abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial, se disponível.</p>",
      );
      break;
    case "news12": {
      const previous = JSON.parse(setting12("catalog12") || "[]");
      const known = new Set(previous);
      const recent = library.items.filter((i) => !known.has(i.id));
      pop12(
        "Novidades",
        entries25().filter(e=>e.type==='ticket'&&Date.parse(e.date)>Date.now()).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(0,6).map(e=>{
          const movie=library.items.find(i=>i.id===e.item)
          return movie?button('pass25',title(movie)+' · '+esc(new Date(e.date).toLocaleString('pt-BR')),e.id):''
        }).join('')+
        library.notes
          .filter(
            (n) =>
              n.kind === "calendar" &&
              Date.parse(n.value) > Date.now() - 86400000,
          )
          .map((n) => {
            const i = library.items.find((i) => i.id === n.item);
            return i
              ? button(
                  "detail",
                  title(i) + " · " + esc(n.value.replace("T", " ")),
                  i.id,
                )
              : "";
          })
          .join("") +
          library.wishes
            .slice(0, 8)
            .map((w) => button("wish", esc(w.title) + " · " + esc(w.status)))
            .join("") +
          (recent.length
            ? recent
                .slice(0, 12)
                .map((i) =>
                  button(
                    "detail",
                    (i.series ? "Episódio · " : "No acervo · ") + title(i),
                    i.id,
                  ),
                )
                .join("")
            : "<p>Acervo em dia.</p>"),
      );
      localStorage.setItem(
        pref("catalog12"),
        JSON.stringify(library.items.map((i) => i.id)),
      );
      localStorage.setItem(pref("news12"), newsKey12());
      b.classList.remove("unread12");
      break;
    }
    case "quick12": {
      const film=item()
      if(!film)break
      const action=(key,icon,label)=>button(key,icon251(icon)+"<span>"+esc(label)+"</span>",v)
      const progress=Number(film.position)>0
      menu900(b,'<div class="rows403">'+
        button("play",icon("play")+(progress?"Continuar":"Assistir"),v)+
        (progress?button("restart12","↺ Do começo",v):"")+
        action("detail","info","Detalhes")+action("like","heart",film.liked?"Remover da minha lista":"Minha lista")+
        action("shelf9","folder","Listas e ocasiões")+action("done12","check","Marcar como assistido")+
        (progress?action("hide12","hide","Retirar de Continue assistindo"):"")+'</div>',"Opções de "+film.title,"pop12 quick403 anchor501")
      break
    }
    case "restart12":
      record(v, "state12", null).catch(()=>toast("Não foi possível atualizar o histórico."));
      seek6 = 0;
      channel6 = null;
      play(v);
      break;
    case "done12":
    case "hide12":
      await changeQueue17(item(), a === "done12" ? "done" : "hide");
      break;
    default:
      return false;
  }
  return true;
}
function greeting12() {
  const hour = new Date().getHours();
  return hour < 5
    ? "Ainda acordado?"
    : hour < 12
      ? "O que vamos assistir hoje?"
      : hour < 18
        ? "Um filme para esta tarde?"
        : "O que cabe na sua noite?";
}
function sessions12(items) {
  const area = $("#fit9").closest("section");
  const picks = items.filter((i) => i.backdrop || i.poster);
  const banner = (n) =>
    picks.length
      ? '<div class="art scenery12">' +
        artwork(picks[n % picks.length], true) +
        "</div>"
      : "";
  area.insertAdjacentHTML("afterbegin", banner(0));
  const fest = $(".vintage9");
  if (fest) fest.insertAdjacentHTML("afterbegin", banner(1));
  const tools = document.createElement("div");
  tools.className = "experiences12";
  area.after(tools);
  for (const [n, selector, tag] of [
    [0, "#blind9", "Surpresa"],
    [1, "[data-action=roulette]", "Escolha coletiva"],
    [2, "[data-action=tv]", "Ao vivo"],
  ]) {
    const btn = area.querySelector(selector);
    btn.innerHTML =
      banner(n + 1) +
      "<small>" +
      tag +
      "</small><b>" +
      btn.textContent +
      ' <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 16L16 4M4 4H16V16"/></svg></b>';
    tools.append(btn);
  }
}
let marathon2000=0
function countdown12(next, item) {
  const d = dialog(
    "<h2>Próximo episódio</h2><p>" +
      title(next) +
      '</p><button class="hot"></button> <button id="stop12">Parar aqui</button>',
  );
  let t = Number(setting12("countdown2000")||10),
    go = false;
  d.classList.add('episodeUI')
  d.insertAdjacentHTML('afterbegin','<div class="art">'+artwork(next,true,true)+'</div>')
  const motion=globalThis.SymplesUI
  motion?.cascade(d.querySelectorAll('.art,h2,p'))
  const b = d.querySelector(".hot");
  b.onclick = () => {
    go = true;
    d.close();
  };
  $("#stop12").onclick = () => d.close();
  const ask=++marathon2000>=3
  if(ask){marathon2000=0;d.querySelector("h2").textContent="Ainda está assistindo?"}
  b.textContent = ask?"Continuar maratona":"Assistir em "+t+" s";
  if(!ask&&!t)queueMicrotask(()=>b.click())
  const id = setInterval(() => {
    if(ask)return;
    if (!--t) b.click();
    else {b.textContent = "Assistir em " + t + " s";if(t<=3)motion?.play(b,'pop')}
  }, 1000);
  d.addEventListener("close", () => {
    clearInterval(id);
    if (screen === "player") go ? play(next.id) : detail(item.id);
  });
}
function player12(video, item) {
  const box = video.parentElement;
  if (setting12("full12") === "on" && document.fullscreenElement !== box)
    box
      .requestFullscreen?.()
      .catch(() => toast("Use o controle de tela cheia."));
  if (
    setting12("eco17") !== "on" &&
    setting12("blur12") !== "off" &&
    !reduced12()
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 27;
    canvas.className = "fill12";
    box.prepend(canvas);
    box.classList.add("lit12");
    const ctx = canvas.getContext("2d");
    video.addEventListener("timeupdate", () => {
      if (video.readyState >= 2 && !document.hidden)
        ctx.drawImage(video, 0, 0, 48, 27);
    });
  }
  const hidden = document.createElement("button");
  hidden.textContent = "Ocultar controles";
  $(".tools").append(hidden);
  hidden.onclick = () => {
    $(".tools").hidden = true;
    box.classList.add("clean12");
  };
  for (const type of ["pointermove", "keydown", "pointerdown"])
    box.addEventListener(type, () => box.classList.remove("clean12"));
  const volume = document.createElement("output");
  volume.className = "level12";
  volume.hidden = true;
  box.append(volume);
  let delay;
  video.addEventListener("volumechange", () => {
    if (sleep9) return;
    volume.hidden = false;
    volume.textContent =
      "Volume  " + Math.round(video.muted ? 0 : video.volume * 100) + "%";
    clearTimeout(delay);
    delay = setTimeout(() => (volume.hidden = true), 950);
  });
  video.addEventListener("loadedmetadata", () => {
    const chapters = Array.from(video.textTracks).find(
      (t) => t.kind === "chapters",
    );
    if (!chapters) return;
    const ch = document.createElement("button");
    ch.textContent = "Capítulos do arquivo";
    $(".tools").append(ch);
    ch.onclick = () => {
      const d = dialog("<h2>Capítulos</h2>");
      for (const cue of chapters.cues || []) {
        const b = document.createElement("button");
        b.textContent = cue.text;
        b.onclick = () => {
          video.currentTime = cue.startTime;
          d.close();
        };
        d.append(b);
      }
    };
  });
}
document.addEventListener("pointermove", () => {
  if (screen === "ambient") home();
});
window.addEventListener(
  "scroll",
  () => document.body.classList.toggle("scrolled12", scrollY > 48),
  { passive: true },
);
function railsFit12() {
  const sizes=[...document.querySelectorAll(".strip12")].map(strip=>({
    buttons:strip.parentElement.querySelectorAll(".arrow12"),
    hidden:strip.scrollWidth<=strip.clientWidth+1
  }))
  for(const {buttons,hidden} of sizes)buttons.forEach((b,j)=>{
    if(b.hidden!==hidden)b.hidden=hidden
    if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',j?'Próximos títulos':'Títulos anteriores')
  })
}
let resizeFrame17
window.addEventListener("resize",()=>{
 if(!resizeFrame17)resizeFrame17=requestAnimationFrame(()=>{resizeFrame17=0;railsFit12()})
});
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (
      img instanceof HTMLImageElement &&
      img.matches(".hero .poster") &&
      !img.dataset.retried
    ) {
      const id = img.closest(".hero").querySelector("[data-action=like]")
        ?.dataset.value;
      const poster = library?.items.find((i) => i.id === id)?.poster;
      if (/^\/[\w.-]+\.(jpg|png|webp)$/i.test(poster || "")) {
        img.dataset.retried = "1";
        img.src = "https://image.tmdb.org/t/p/w500" + poster;
        return;
      }
    }
    if (img instanceof HTMLImageElement && img.matches(".poster,.wordmark"))
      img.remove();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    $("#search")?.classList.contains("open12") &&
    !$("dialog[open]")
  ) {
    home();
    return;
  }
  if (e.key.startsWith("Arrow") && e.target === document.body) {
    const btn = $("dialog[open] button") || $(".hero .hot") || $("nav button");
    if (btn) {
      e.preventDefault();
      btn.focus();
    }
  }
});
let hover12;
function hoverStart12(e) {
  const el = e.target.closest?.(".tile");
  if (el && e.type === "mouseover" && !el.contains(e.relatedTarget) &&
      matchMedia("(hover:hover) and (pointer:fine)").matches && !economy40()) {
    const src = el.querySelector("img.poster")?.currentSrc;
    if (src?.startsWith("https://image.tmdb.org/"))
      el.style.setProperty("--cover-light", "url(" + JSON.stringify(src) + ")");
    else el.style.removeProperty("--cover-light");
  }
  if (
    !el ||
    el.contains(e.relatedTarget) ||
    !profile ||
    profile.kids ||
    (setting12("trailer") !== "on" && setting12("preview2000")!=="on") ||
    me.style?.trailers === false ||
    reduced12() ||
    !matchMedia("(hover:hover)").matches
  )
    return;
  const item = library.items.find((i) => i.id === el.dataset.value);
  const key = item?.meta?.extra?.trailer;
  const localPreview=item&&setting12("preview2000")==="on"&&!economy40()&&!navigator.connection?.saveData
  if (!localPreview&&!/^[\w-]{11}$/.test(key || "")) return;
  clearTimeout(hover12);
  hover12 = setTimeout(() => {
    if (
      !el.isConnected ||
      document.hidden ||
      $("dialog[open]") ||
      !el.matches(":hover,:focus-visible")
    )
      return;
    document
      .querySelectorAll(".hero iframe,.tile iframe")
      .forEach((x) => x.remove());
    if(localPreview){
      const clip=document.createElement("video")
      clip.className="preview2000";clip.muted=true;clip.playsInline=true
      clip.onloadedmetadata=()=>{if(isFinite(clip.duration))clip.currentTime=Math.min(60,clip.duration*.1)}
      clip.src="/cinema/video?id="+encodeURIComponent(item.id)
      el.querySelector(".art")?.append(clip)
      const stop=()=>{clip.pause();clip.removeAttribute("src");clip.load();clip.remove()}
      const leave=()=>{if(!el.isConnected||document.hidden||!el.matches(":hover,:focus-visible")){clearInterval(watch);stop()}}
      const watch=setInterval(leave,300)
      setTimeout(()=>clearInterval(watch),8600)
      el.addEventListener("mouseleave",stop,{once:true})
      setTimeout(stop,8500)
      clip.play().catch(stop);return
    }
    const f = document.createElement("iframe");
    f.title = "Prévia sem som";
    f.allow = "autoplay";
    f.tabIndex = -1;
    f.src =
      "https://www.youtube-nocookie.com/embed/" +
      key +
      "?autoplay=1&mute=1&controls=0&playsinline=1";
    el.querySelector(".art")?.append(f);
  }, 1300);
}
for (const name of ["mouseover", "focusin"])
  document.addEventListener(name, hoverStart12);
for (const name of ["mouseout", "focusout"])
  document.addEventListener(name, (e) => {
    const el = e.target.closest?.(".tile");
    if (!el || el.contains(e.relatedTarget)) return;
    clearTimeout(hover12);
    el.querySelector("iframe")?.remove();
  });
function occasions12(d) {
  const input = d.querySelector("input"),
    area = document.createElement("div");
  area.className = "line";
  input.closest("label").after(area);
  for (const label of [
    "Sozinho",
    "Em família",
    "Fim de semana",
    "Dia de chuva",
    "Antes de dormir",
    ...me.profiles
      .filter((p) => p.id !== profile.id)
      .map((p) => "Com " + p.name),
  ]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      const names = new Set(
        input.value
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      );
      if (names.has(label)) names.delete(label);
      else names.add(label);
      input.value = [...names].join(", ").slice(0, 200);
      b.classList.toggle("hot", names.has(label));
    };
    area.append(b);
  }
}
function pauseIcon12() {
  return (
    '<svg viewBox="0 0 16 16" aria-label="' +
    (paused12 ? "Retomar destaques" : "Pausar destaques") +
    '"><path d="' +
    (paused12 ? "M4 2L14 8L4 14Z" : "M3 2h4v12H3zM10 2h4v12h-4z") +
    '"/></svg>'
  );
}
function reflect12() {
  const like = $(".hero [data-action=like]");
  if (like) {
    if (!like.firstElementChild) {
      const span = document.createElement("span");
      span.textContent = like.textContent;
      like.replaceChildren(span);
    }
    like.setAttribute("aria-label", like.textContent);
    like.setAttribute("aria-pressed", String(like.textContent.includes("✓")));
  }
  document
    .querySelectorAll(".dots12")
    .forEach((b) =>
      b.setAttribute(
        "aria-label",
        "Opções de " + b.parentElement.querySelector("b").textContent,
      ),
    );
}

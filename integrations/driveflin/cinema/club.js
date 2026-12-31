// Only reconcile the affected rail. Keep the feature, its timer, focus and horizontal scroll.
let hold17 = 0;
const pending17 = new Set();
function insertRail17(name, items, resume) {
  const template = document.createElement("template");
  template.innerHTML = rail12(name, items, resume);
  return template.content.firstElementChild;
}
function reconcile17(name, items, resume = false) {
  const rails = $("#rails12");
  if (!rails) return;
  const old = [...rails.children].find(
    (s) => s.dataset.rail === (resume ? "resume" : name),
  );
  const next = insertRail17(name, items, resume);
  if (!old) {
    if (next)
      rails.insertBefore(next, resume ? rails.firstChild :
        (rails.querySelector('[data-rail="Em cartaz"]') || rails.querySelector('[data-rail="resume"]'))?.nextSibling || null);
  } else if (!next) old.remove();
  else {
    const strip = old.querySelector(".strip12"),
      x = strip.scrollLeft;
    const arrange=globalThis.SymplesUI?.arrange(strip,'article')
    const existing = new Map(
      [...strip.children].map((el) => [
        el.querySelector(".tile").dataset.value,
        el,
      ]),
    );
    const incoming = [...next.querySelector(".strip12").children];
    const wanted = new Set(
      incoming.map((el) => el.querySelector(".tile").dataset.value),
    );
    for (const [id, node] of existing) if (!wanted.has(id)) node.remove();
    incoming.forEach((node, index) => {
      const tile =
        existing.get(node.querySelector(".tile").dataset.value) || node;
      if (strip.children[index] !== tile)
        strip.insertBefore(tile, strip.children[index] || null);
    });
    strip.scrollLeft = x;
    arrange?.();
  }
  railsFit12();
}
async function changeQueue17(i, status) {
  const source = library,
    key = "queue" + i.id;
  if (pending17.has(key)) return;
  pending17.add(key);
  try {
    await api("personal", { profile: profile.id, item: i.id, queue17: status });
    if (source !== library) return;
    i.position = 0;
    i.updated = Date.now();
    source.notes = source.notes.filter(
      (n) => !(n.item === i.id && n.kind === "state12"),
    );
    source.notes.unshift({
      item: i.id,
      kind: "state12",
      value: status,
      stamp: i.updated,
    });
    const { queue } = queue12(source.items);
    reconcile17("Continue assistindo", queue, true);
    for (const el of main.querySelectorAll("[data-action=play],.tile")) {
      if (el.dataset.value !== i.id) continue;
      el.querySelector("progress")?.remove();
      if (el.closest(".hero")) el.innerHTML = icon("play") + "Assistir";
      const badge = el.querySelector(".quick");
      if (badge)
        badge.textContent = badge.textContent.replace(
          "Continuar",
          status === "done" ? "Assistido" : "",
        );
    }
    $("[data-action=forget6]")?.remove();
    toast(
      status === "done"
        ? "Marcado como assistido"
        : "Removido de Continue assistindo",
    );
  } finally {
    pending17.delete(key);
  }
}
// Serialize writes per movie. The last tap wins even on a slow connection.
const movieWrites17=new WeakMap()
function markMovie17(item,liked){
  item.liked=liked
  for(const el of document.querySelectorAll('.hero [data-action=like]')){
    if(el.dataset.value!==item.id)continue
    const text=liked?'✓ Na minha lista':'+ Minha lista'
    const span=el.querySelector('span')||document.createElement('span')
    span.textContent=text
    if(!span.parentNode)el.replaceChildren(span)
    el.setAttribute('aria-pressed',String(liked))
    el.setAttribute('aria-label',text)
  }
}
function renderList17(source,item,settled=true){
  const rails=$('#rails12')
  const anchor=rails&&[...rails.children].find(n=>n.dataset.rail!=='Minha lista'&&n.getBoundingClientRect().bottom>0)
  const top=anchor?.getBoundingClientRect().top
  reconcile17('Minha lista',source.items.filter(t=>t.liked).slice(0,12))
  if(anchor?.isConnected&&scrollY>0){
    const dy=anchor.getBoundingClientRect().top-top
    if(dy)window.scrollBy({top:dy,behavior:'instant'})
  }
  if(settled&&screen==='liked'&&!item.liked&&!$('#search')?.value){
    for(const el of main.querySelectorAll('.tile'))if(el.dataset.value===item.id)el.remove()
    if(!main.querySelector('.tile')&&$('#content'))$('#content').innerHTML='<p>Use + Minha lista para guardar seus favoritos.</p>'
  }
}
async function like17(id){
  const source=library,owner=profile,item=source.items.find(t=>t.id===id)
  if(!item)return
  const running=movieWrites17.get(item)
  const job=running||{saved:!!item.liked}
  markMovie17(item,!item.liked)
  renderList17(source,item,false)
  if(!$(".hero [data-action=like]")||$(".hero [data-action=like]").dataset.value!==id)toast(item.liked?'Adicionando à sua lista…':'Removendo da sua lista…')
  if(running)return running.promise
  movieWrites17.set(item,job)
  job.promise=(async()=>{
    try{
      while(job.saved!==item.liked){
        const wanted=item.liked
        try{
          await api('like',{profile:owner.id,id,liked:wanted})
        }catch(error){
          if(profile===owner&&library===source){
            markMovie17(item,job.saved)
            renderList17(source,item)
            toast('Não foi possível salvar a lista. Tente novamente.')
          }
          return
        }
        if(profile!==owner||library!==source)return
        job.saved=wanted
      }
      if(screen==='liked')renderList17(source,item)
      toast(item.liked?'Adicionado à sua lista':'Removido da sua lista')
    }finally{movieWrites17.delete(item)}
  })()
  return job.promise
}
function swapStage17(host) {
  const old = host.querySelector(".hero");
  if (!old || reduced12()) {
    host.innerHTML = stage12();
    return;
  }
  const snapshot = old.cloneNode(true);
  snapshot.querySelector("iframe")?.remove();
  snapshot.inert = true;
  snapshot.classList.add("fade17");
  host.innerHTML = stage12();
  host.append(snapshot);
  const motion = snapshot.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 520,
    easing: "ease-in-out",
  });
  motion.onfinish = () => snapshot.remove();
}
function rewind17(updated) {
  const hours = (Date.now() - Number(updated || Date.now())) / 3600000;
  return hours >= 168 ? 15 : hours >= 24 ? 10 : hours >= 5 / 60 ? 5 : 0;
}
const prefs17 = [
  "identity32","tastes32","preset32","prelude40",
  "skin12","big12","full12",
  "rotate12",
  "intro12",
  "idle",
  "trailer",
  "hide",
  "oled17",
  "eco17",
  "spoiler17",
  "blur12",
  "size",
  "cue",
  "line",
];
function object17(id, key) {
  try {
    return JSON.parse(noteFor(id, key) || "{}") || {};
  } catch {
    return {};
  }
}
function syncPrefs17() {
  const prefs = object17("settings", "prefs17");
  for (const k of prefs17)
    if (typeof prefs[k] === "string") localStorage.setItem(pref(k), prefs[k]);
  document.body.classList.toggle("eco17", setting12("eco17") === "on");
}
function savePrefs17() {
  const values = Object.fromEntries(prefs17.map((k) => [k, setting12(k)]));
  document.body.classList.toggle("eco17", values.eco17 === "on");
  record("settings", "prefs17", JSON.stringify(values)).catch(() =>
    toast("Preferências salvas apenas neste aparelho."),
  );
}
function settings17(el) {
  el.insertAdjacentHTML(
    "beforeend",
    "<h3>Conforto</h3>" +
      [
        ["eco17", "Modo econômico"],
        ["oled17", "Reduzir brilho ao pausar"],
        ["spoiler17", "Ocultar sinopses de episódios futuros"],
      ]
        .map(
          ([id, t]) =>
            '<p><label><input type="checkbox" id="' +
            id +
            '" ' +
            ((setting12(id) ?? (id === "spoiler17" ? "on" : "off")) === "on"
              ? "checked"
              : "") +
            "> " +
            t +
            "</label></p>",
        )
        .join("") +
      '<button id="backup17">Exportar preferências</button> <label>Restaurar <input id="restore17" type="file" accept=".json"></label>',
  );
  $("#backup17").onclick = () =>
    file17(
      "preferencias.json",
      "application/json",
      JSON.stringify(Object.fromEntries(prefs17.map((k) => [k, setting12(k)]))),
    );
  $("#restore17").onchange = async (e) => {
    e.stopPropagation();
    try {
      const f = e.target.files[0];
      if (!f || f.size > 4096) throw Error();
      const obj = JSON.parse(await f.text());
      for (const key of prefs17) {
        const val = obj[key];
        if (val == null) continue;
        if (
          typeof val !== "string" ||
          !/^(on|off|original|noir|aurora|golden|midnight|dynamic|#[\da-fA-F]{6}|\d{1,2})$/.test(
            val,
          )
        )
          throw Error();
      }
      for (const key of prefs17)
        if (obj[key] != null) localStorage.setItem(pref(key), obj[key]);
      savePrefs17();
      surface12();
      el.close();
      toast("Preferências restauradas");
    } catch {
      toast("Arquivo inválido");
    }
  };
}
function file17(name, type, content) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function roll17(items) {
  const h = new Date(),
    hour = h.getHours();
  const mood =
    hour < 5
      ? ["Depois da meia-noite", /suspense|mistério|drama/i]
      : hour < 12
        ? ["Para começar o dia", /document|anima|comédia/i]
        : hour < 18
          ? ["Uma pausa à tarde", /aventura|comédia|família/i]
          : ["Cinema à noite", /drama|ação|ficção/i];
  const rows = [mood];
  if ([5, 6].includes(h.getDay()))
    rows.push(["Fim de semana", /ação|aventura|fantasia/i]);
  if (h.getDay() === 0) rows.push(["Domingo em família", /família|anima/i]);
  if (h.getMonth() === 11)
    rows.push(["Especial de dezembro", /natal|christmas/i]);
  const viewed = new Set(
    library.history.filter((x) => x.ends).map((x) => x.item),
  );
  const watched = items.find((i) => viewed.has(i.id));
  if (watched) {
    const genres = new Set(watched.meta?.genres || []);
    rows.push([
      "Porque você viu " + watched.title,
      (i) =>
        i.id !== watched.id &&
        !viewed.has(i.id) &&
        i.meta?.genres?.some((g) => genres.has(g)),
    ]);
  }
  rows.push(
    ["Menos de 90 minutos", (i) => duration9(i) > 0 && duration9(i) < 5400],
    [
      "Em alta definição neste aparelho",
      (i) =>
        Number(localStorage.getItem("playFormat" + i.id)?.split("×")[1]) >= 720,
    ],
  );
  const seen = new Set();
  return rows
    .map(([name, f]) => {
      const arr = items
        .filter(
          (i) =>
            !seen.has(i.id) &&
            (typeof f === "function"
              ? f(i)
              : f.test([i.title, ...(i.meta?.genres || [])].join(" "))),
        )
        .slice(0, 8);
      if (arr.length < 3) return "";
      arr.forEach((i) => seen.add(i.id));
      return rail12(name, arr);
    })
    .join("");
}
function club17() {
  screen = "club";
  const ids = new Set(library.history.filter((h) => h.ends).map((h) => h.item));
  for (const n of library.notes)
    if (n.kind === "state12" && n.value === "done") ids.add(n.item);
  const items = library.items,
    done = items.filter((i) => ids.has(i.id));
  const minutes = Math.round(
    library.history.reduce((s, i) => s + Number(i.seconds), 0) / 60,
  );
  const groups = new Map();
  function add(type, tag, i) {
    if (!tag) return;
    const key = type + " · " + tag;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  for (const i of items) {
    const year = parseInt(i.meta?.releaseDate);
    if (year) add("Museu", Math.floor(year / 10) * 10, i);
    for (const c of [i.meta?.extra?.country || []].flat()) add("Passaporte", pt32(c), i);
    for (const genre of i.meta?.genres || []) add("Gênero", genre, i);
    for (const person of i.meta?.people || [])
      if (["Director", "Actor"].includes(person.Type))
        add(person.Type === "Director" ? "Direção" : "Elenco", person.Name, i);
  }
  const entries = [...groups].sort(([a], [b]) => a.localeCompare(b));
  const countries = entries.filter(
    ([k, v]) => k.startsWith("Passaporte") && v.some((i) => ids.has(i.id)),
  ).length;
  const genres = entries
    .filter(([k]) => k.startsWith("Gênero"))
    .map(([k, v]) => [k.split(" · ")[1], v.filter((i) => ids.has(i.id)).length])
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const medals = [
    [done.length >= 1, "Primeira sessão"],
    [minutes >= 6000, "100 horas de cinema"],
    [done.length >= 50, "50 títulos"],
    [countries >= 10, "Explorador mundial"],
  ];
  draw(
    '<section class="club17"><small>SYMPLES PLAY　 /　 CLUBE</small><h1>Seu cinema em números</h1><p>' +
      done.length +
      " títulos concluídos　 ·　 " +
      countries +
      " países　 ·　 " +
      minutes +
      ' min registrados</p><div class="line">' +
      medals
        .filter((x) => x[0])
        .map((x) => "<strong>★ " + x[1] + "</strong>")
        .join("") +
      "</div><h2>DNA cinematográfico</h2>" +
      (genres
        .map(
          ([g, n]) =>
            '<div class="line">' +
            esc(g) +
            ' <progress max="' +
            done.length +
            '" value="' +
            n +
            '"></progress> ' +
            n +
            "</div>",
        )
        .join("") ||
        "<p>Conclua títulos com gêneros identificados para formar seu perfil.</p>") +
      '</section><div class="line" id="filters17">' +
      ["Museu", "Passaporte", "Direção", "Elenco", "Gênero"]
        .map((t) => "<button>" + t + "</button>")
        .join("") +
      '</div><div class="line" id="groups17"></div><div id="pieces17"></div><div class="line">' +button("agenda251","Minha agenda")+button("album25","Festivais e memórias")+'</div>',
    links(),
  );
  for (const b of $("#filters17").children)
    b.onclick = () => {
      for (const x of $("#filters17").children)
        x.classList.toggle("hot", x === b);
      const filtered = entries.filter(([k]) =>
        k.startsWith(b.textContent + " · "),
      );
      const list = $("#groups17");
      list.replaceChildren();list.scrollLeft=0;
      $("#pieces17").textContent = "Sem dados para esta seleção.";
      for (const [k, v] of filtered) {
        const x = document.createElement("button");
        x.textContent =
          k.split(" · ")[1] +
          "　" +
          v.filter((i) => ids.has(i.id)).length +
          "/" +
          v.length;
        x.onclick = () => {
          $("#pieces17").innerHTML = row(k, v.slice(0, 24));
          if (v.length > 24) {
            const all = document.createElement("button");
            all.textContent = "Ver todos";
            all.onclick = () => moreGrid(k, v);
            $("#pieces17").append(all);
          }
        };
        list.append(x);
      }
      list.firstElementChild?.click();
      $('#atlas25')?.remove()
      if(b.textContent==='Passaporte')atlas25(filtered,ids,list).catch(()=>toast('Mapa indisponível. Escolha um país na lista.'))
    };
  $("#filters17 button").click();
}
function ticket17(i,entry=legacy25(i)) {
  const stamp=entry?.date;
  if (!stamp) return;
  const date = new Date(stamp);
  const d = dialog(
    '<section class="ticket17"><small>SYMPLES PLAY　 /　 CINEMA PARTICULAR</small><h2>' +
      title(i) +
      "</h2><p>" +
      esc(profile.name) +
      "　 ·　 " +
      (entry.archive?date.toLocaleDateString("pt-BR"):date.toLocaleString("pt-BR")) +
      '</p><p id="clock17"></p>' +
      button("play", "Assistir", i.id, "hot") +
      ' <button id="ics17">Salvar no calendário</button></section>',
  );
  d.querySelector("[data-action=play]").onclick = () => d.close();
  decorate25(d,i,entry);ticketTools32(d,entry);const tick = () => {
    const left = Math.ceil((date - Date.now()) / 1000);
    d.querySelector("#clock17").textContent = countdown32(date,new Date(),duration9(i));
  };
  tick();
  const interval = setInterval(tick, 1000);
  d.addEventListener("close", () => clearInterval(interval));
  $("#ics17").onclick = () => {
    const iso = (d) =>
      new Date(d)
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d+Z/, "Z");
    file17(
      "sessao.ics",
      "text/calendar",
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Symples//Play//PT",
        "BEGIN:VEVENT",
        "UID:" + entry.id + "@hubsymples.com.br",
        "DTSTAMP:" + iso(Date.now()),
        "DTSTART:" + iso(date),
        "DTEND:" + iso(+date + (duration9(i) || 7200) * 1000),
        "SUMMARY:Symples Play - " + i.title.replace(/[\r\n,;\\]/g, " "),
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
    );
  };
}
function guide17(channels, schedule) {
  if (!channels.size) return;
  const panel = document.createElement("details");
  panel.innerHTML =
    '<summary>Programação de sete dias</summary><select aria-label="Canal"></select><ol></ol>';
  const sel = panel.querySelector("select");
  for (const name of channels.keys()) sel.add(new Option(name, name));
  const day=document.createElement("select");day.setAttribute("aria-label","Dia");sel.after(day)
 for(let j=0;j<7;j++){const dt=new Date();dt.setDate(dt.getDate()+j);day.add(new Option(j?dt.toLocaleDateString("pt-BR"):"Hoje",j))}
 day.onchange=()=>render()
 const render = () => {
    const list = panel.querySelector("ol");
    list.replaceChildren();
    const arr = channels.get(sel.value),
      now = Number(day.value) ? new Date(new Date().setHours(24*Number(day.value),0,0,0)).getTime() : Date.now(),
      until = new Date(new Date(now).setHours(24,0,0,0)).getTime(),
      { i, t } = schedule(arr,now);
    let index = arr.indexOf(i),
      time = now - t * 1000;
    function batch() {
      for (let n = 0; n < 48 && time < until; n++) {
        const it = arr[index++ % arr.length],
          li = document.createElement("li");
        li.innerHTML =
          (time<now?"Em exibição · ":"")+new Date(time).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          }) +
          "　" +
          button("play", title(it), it.id);
        list.append(li);
        time += Math.max(1, it.duration || 60 * it.meta.extra.runtime) * 1000;
      }
      if (time < until) {
        const more = document.createElement("button");
        more.textContent = "Mais horários";
        more.onclick = () => {
          more.remove();
          batch();
        };
        list.append(more);
      }
    }
    batch();
  };
  sel.onchange = render;
  panel.ontoggle = () => {
    if (panel.open) render();
  };
  main.querySelector(".stack").before(panel);
}
function player17(video, item) {
  const box = video.parentElement,
    info = document.createElement("div"),
    skip = document.createElement("button");
  info.className = "pause17";
  skip.className = "skip17";
  skip.hidden = true;
  skip.textContent = "Pular abertura";
  box.append(info, skip);
  let marks = object17(item.id, "markers17"),
    timer;
  const update = () => {
    skip.hidden = !(
      marks.intro > video.currentTime && marks.intro < video.duration
    );
    info.hidden =
      !video.paused || !Number.isFinite(video.duration) || video.ended;
    if (!info.hidden)
      info.textContent =
        "Termina às " +
        new Date(
          Date.now() +
            (1000 * (video.duration - video.currentTime)) / video.playbackRate,
        ).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };
  skip.onclick = (e) => {
    e.stopPropagation();
    video.currentTime = marks.intro;
  };
  for (const k of [
    "play",
    "pause",
    "timeupdate",
    "loadedmetadata",
    "ratechange",
  ])
    video.addEventListener(k, update);
  video.addEventListener("pause", () => {
    if (setting12("oled17") === "on")
      timer = setTimeout(() => {
        if (video.paused && video.isConnected) box.classList.add("dim17");
      }, 30000);
  });
  video.addEventListener("play", () => {
    clearTimeout(timer);
    box.classList.remove("dim17");
  });
  update();
  const btn = document.createElement("button");
  btn.textContent = "Marcações do perfil";
  $(".tools").append(btn);
  btn.onclick = (e) => {
    e.stopPropagation();
    const d = dialog(
      '<h2>Marcações do perfil</h2><p>Use o ponto atual para marcar o vídeo.</p><div class="line"></div><section></section>',
    );
    for (const [key, label] of [
      ["intro", "Fim da abertura"],
      ["chapter", "Novo capítulo"],
      ["reset", "Limpar marcações"],
    ]) {
      const b = document.createElement("button");
      b.textContent = label;
      d.querySelector(".line").append(b);
      b.onclick = async () => {
        const next = { ...marks },
          t = Math.floor(video.currentTime);
        if (key === "intro") next.intro = t;
        if (key === "chapter")
          next.points = [...new Set([...(marks.points || []), t])]
            .sort((a, b) => a - b)
            .slice(0, 40);
        const val = key === "reset" ? {} : next;
        try {
          await record(item.id, "markers17", JSON.stringify(val));if(key==="chapter")snap32(video,item,t);
          marks = val;
          update();
          d.close();
        } catch {
          toast("Falha ao salvar capítulo");
        }
      };
    }
    for (const t of marks.points || []) {
      const b = document.createElement("button");
      b.textContent =
        Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
      b.onclick = () => {
        video.currentTime = t;
        d.close();
      };
      thumb32(b,item,t);d.querySelector("section").append(b);
    }
  };
}
function synopsis17(i) {
  return i.kind === "Episode" &&
    !i.position &&
    noteFor(i.id, "state12") !== "done" &&
    !library.history.some((h) => h.item === i.id && h.ends) &&
    setting12("spoiler17") !== "off"
    ? "Sinopse oculta para evitar spoilers."
    : i.info;
}
function subtitles17(video, id, apply) {
  let pending = false, disposed = false, local;
  const tracks = () => Array.from(video.textTracks).filter(t => ["captions","subtitles"].includes(t.kind));
  const enabled = () => tracks().some(t => t.mode === "showing");
  function render() {
    const on = enabled();
    const label = pending ? "Buscando legenda…" : "Áudio e legendas";
    video.parentElement?.querySelectorAll("#cc,[data-action=captions]").forEach(b => {
      b.title = label;
      b.setAttribute("aria-label", label);
      b.setAttribute("aria-pressed", String(on));
      b.disabled = pending;
      if (b.id === "cc") b.style.color = on ? "var(--coral,coral)" : "";
      else b.textContent = label;
    });
  }
  function remove() {
    if (!local) return;
    local.remove();
    URL.revokeObjectURL(local.src);
    local = null;
  }
  async function load(name) {
    const query = new URLSearchParams({id, subtitles:name});
    const r = await fetch("/cinema/video?" + query, {cache:"no-store",signal:AbortSignal.any([life.signal,AbortSignal.timeout(15000)])});
    if (!r.ok) throw Error();
    return r;
  }
  let menu, names, currentName;
  const rememberKey=pref("captions2000-"+id)
  function select(track,quiet=false) {
    if(!opts(profile).private)localStorage.setItem(rememberKey,track===local?.track&&track?currentName:"")
    for (const t of tracks()) t.mode = t === track ? "showing" : "disabled";
    render();
    if(quiet)return;
    menu?.close();
    toast(track ? "Legenda ativada" : "Legendas desligadas");
  }
  async function choose(name,quiet=false) {
    if (pending || disposed) return;
    if (local && currentName === name) return select(local.track);
    pending = true;
    render();
    const d = menu;
    let next;
    try {
      const raw = (await prepare(name)).replace(/^\uFEFF/,"").replace(/\r/g,"").trim();
      if (disposed || (quiet?menu?.open:!d?.open)) return;
      const text = raw.startsWith("WEBVTT") ? raw : "WEBVTT\n\n" + raw.replace(/(\d+:\d+:\d+),(\d{3})/g,"$1.$2");
      next = document.createElement("track");
      next.kind = "subtitles";
      next.label = inferred.get(name)||unknown;
      next.src = URL.createObjectURL(new Blob([text],{type:"text/vtt"}));
      await new Promise((resolve,reject) => {
        next.onload = resolve;
        next.onerror = reject;
        video.append(next);
        next.track.mode = "hidden";
      });
      if (disposed || (quiet?menu?.open:!d?.open)) return;
      if (!next.track.cues?.length) throw Error();
      remove();
      local = next;
      currentName = name;
      select(local.track,quiet);
      apply();
    } catch {
      if (!disposed && d?.open) d.querySelector("output").textContent = "Falha ao abrir esta legenda. Tente novamente.";
    } finally {
      if (next && next !== local) {
        next.remove();
        URL.revokeObjectURL(next.src);
      }
      pending = false;
      if (!disposed) render();
    }
  }
  const files = new Map(), life = new AbortController();
  const language = code => {
    try {
      const tag = (code || "").replace("_","-").toLowerCase();
      if (!/^[a-z]{2,3}(-[a-z]{2})?$/.test(tag) || ["und","mul","zxx"].includes(tag)) return "";
      const title = new Intl.DisplayNames(["pt-BR"],{type:"language",fallback:"none"}).of(tag);
      return title ? title[0].toUpperCase()+title.slice(1) : "";
    } catch { return ""; }
  };
  function detect(raw) {
    const sample = new Set(raw.slice(0,24000).toLowerCase().match(/[a-zà-ÿ]+/g));
    const groups = {
      en:"the and that this you with your what have are not for was would can here",
      pt:"não você que uma para está isso com por mas muito meu como sim aqui eu",
      es:"que una para está eso con por pero muy mi como aquí yo tengo gracias usted",
      fr:"les une des que avec vous pour dans pas est suis mais mon nous cette comme",
      it:"gli che per sono non una come con questo mio cosa grazie qui tutto lui siamo",
      de:"ich der die das und nicht mit ist ein sie wir sich aber für haben was"
    };
    const scores=Object.entries(groups).map(([k,s])=>[k,s.split(" ").filter(w=>sample.has(w)).length]).sort((a,b)=>b[1]-a[1]);
    return scores[0][1]>=5 && scores[0][1]-scores[1][1]>=3 ? language(scores[0][0]) : "";
  }
  function prepare(name) {
    if (!files.has(name)) files.set(name,load(name).then(r=>r.text()).catch(()=>{files.delete(name);return null}));
    return files.get(name);
  }
  let fetching, audio, failure=false;
  const unknown = "Idioma não identificado";
  async function preload() {
    if (fetching || disposed) return;
    fetching=true;
    failure=false;
    try {
      names=await (await load("list")).json();
      const saved=opts(profile).private?null:localStorage.getItem(rememberKey)
      if(saved&&names.includes(saved)&&!disposed&&!menu&&!enabled())await choose(saved,true)
      for (const name of names) {
        if (disposed) return;
        inferred.set(name,detect(await prepare(name)||""));
        refreshSheet();
      }
    } catch {failure=true}
    finally {fetching=false;refreshSheet()}
  }
  function refreshSheet() {
    const d=menu;
    if (!d?.open || disposed) return;
    const subs=d.querySelector(".ccList"), sound=d.querySelector(".soundList");
    function rows(container, options) {
      const counts=new Map();
      const buttons=options.map(([text,checked,fn],i)=>{
        const n=(counts.get(text)||0)+1;
        counts.set(text,n);
        const label=options.filter(o=>o[0]===text).length>1?text+" · "+n:text;
        const b=container.children[i]||document.createElement("button");
        b.type="button";
        b.textContent=label;
        b.setAttribute("aria-pressed",String(checked));
        b.disabled=!fn;
        b.onclick=fn;
        if(!b.parentNode)container.append(b);
        return b;
      });
      while(container.children.length>buttons.length)container.lastChild.remove();
    }
    const choices=[["Desligadas",!enabled(),()=>select(null)]];
    for(const t of tracks().filter(t=>t!==local?.track && !t.__loading))
      choices.push([language(t.language)||language(t.label)||unknown,t.mode==="showing",()=>select(t)]);
    for(const name of names||[]){
      const tag=name.match(/\.([a-z]{2,3}(?:[-_][a-z]{2})?)(?:\.forced)?\.(srt|vtt)$/i)?.[1];
      const label=(language(tag)||inferred.get(name)||unknown)+(/(?:^|[._ -])(?:forced|for[cç]ad[ao]s?)(?:[._ -]|$)/i.test(name)?" · Forçada":"");
      choices.push([label,currentName===name && local?.track.mode==="showing",()=>choose(name)]);
    }
    rows(subs,choices);
    d.querySelector("output").textContent=failure?"Drive indisponível":!names?"Buscando faixas…":choices.length===1?"Nenhuma legenda disponível":"";
    const native=Array.from(video.audioTracks||[]);
    const active=video.currentAudio930?.();
    const options=native.map((t,i)=>[language(t.language)||unknown,active?active.index===i:t.enabled,()=>{
      video.nativeAudio930?.();
      native.forEach(x=>x.enabled=x===t);
      menu.close();
    }]);
    for(const t of (audio||[]).slice(native.length)){
      options.push([language(t.lang)||unknown,active?active===t:t.index===0,t.ok||t.index===0?()=>{
        if(t.index===0&&!t.ok)video.nativeAudio930();
        else if(active!==t)video.useAudio930(t);
        menu.close();
      }:null]);
    }
    if(!options.length)options.push([audio?unknown:"Verificando…",!!audio,null]);
    rows(sound,options);
  }
  const inferred=new Map();
  video.toggleCC = () => {
    if (disposed || pending) return;
    if (menu?.open) return menu.close();
    menu=dialog('<div class="ccColumns"><section><h3>Áudio</h3><div class="soundList"></div></section><section><h3>Legendas</h3><div class="ccList"></div><output aria-live="polite"></output></section></div>');
    menu.classList.add("ccOptions");
    cueStyle2000(video,id,menu);
    menu.setAttribute("aria-label","Áudio e legendas");
    refreshSheet();
    if(failure)preload();
  };
  preload();
  queueMicrotask(async()=>{
    if(disposed)return;
    try {audio=await video.inspectAudio930()} catch {audio=[]}
    refreshSheet();
  });
  video.addEventListener("loadedmetadata",refreshSheet,{signal:life.signal});
  video.textTracks.addEventListener("change",render);
  queueMicrotask(render);
  return () => {
    disposed = true;
    life.abort();
    files.clear();
    menu?.close();
    video.textTracks.removeEventListener("change",render);
    remove();
  };
}
function double17(available) {
  const movies = available.filter((i) => !i.series && duration9(i) > 0);
  if (movies.length < 2) return;
  const btn = document.createElement("button");
  btn.textContent = "Sessão dupla";
  $("#blind9").after(btn);
  btn.onclick = () => {
    const d = dialog(
      '<h2>Sessão dupla</h2><p>Combine dois filmes e reserve um intervalo.</p><label>Tempo total em minutos <input type="number" min="1" max="720" value="210"></label><p><label>Intervalo em minutos <input type="number" min="0" max="60" value="10"></label></p><section></section>',
    );
    const [limit, gap] = d.querySelectorAll("input");
    const drawPairs = () => {
      const panel = d.querySelector("section");
      panel.replaceChildren();
      const pause = Number(gap.value);
      if (!gap.checkValidity() || !limit.checkValidity()) return;
      const budget = (Number(limit.value) - pause) * 60;
      const sorted = movies
        .filter((i) => duration9(i) < budget)
        .sort((a, b) => duration9(a) - duration9(b));
      let a = 0,
        b = sorted.length - 1;
      while (a < b && panel.children.length < 6) {
        const first = sorted[a],
          last = sorted[b],
          total = duration9(first) + duration9(last);
        if (total > budget) {
          b--;
          continue;
        }
        const pick = document.createElement("button");
        pick.textContent =
          "▶ " +
          first.title +
          " + " +
          last.title +
          " · " +
          (Math.ceil(total / 60) + pause) +
          " min";
        pick.onclick = () => {
          d.close();
          festival9 = {
            profile: profile.id,
            queue: [first.id, last.id],
            pause,
          };
          seek6 = 0;
          play(first.id);
        };
        panel.append(pick);
        a++;
        b--;
      }
      if (!panel.children.length)
        panel.textContent =
          "Aumente o tempo disponível para combinar dois títulos.";
    };
    d.oninput = drawPairs;
    drawPairs();
  };
}
function break17(session) {
  const next = library.items.find((i) => i.id === session.queue[0]);
  const d = dialog(
    "<small>INTERVALO</small><h2>" +
      title(next) +
      '</h2><p></p><button class="hot">Começar agora</button>',
  );
  const end = Date.now() + session.pause * 60000;
  const start = () => {
    d.close();
    if (festival9 === session && profile?.id === session.profile) play(next.id);
  };
  const tick = () => {
    if (!d.isConnected || !d.open || festival9 !== session) {
      clearInterval(t);
      return;
    }
    const secs = Math.ceil((end - Date.now()) / 1000);
    if (secs <= 0) start();
    else d.querySelector("p").textContent = "Próxima sessão em " + clock6(secs);
  };
  const t = setInterval(tick, 1000);
  tick();
  d.querySelector(".hot").onclick = start;
  d.addEventListener("close", () => clearInterval(t));
}

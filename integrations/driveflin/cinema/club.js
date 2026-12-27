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
      rails.insertBefore(next, resume ? rails.firstChild : rails.querySelector('[data-rail="resume"]')?.nextSibling || rails.firstChild);
  } else if (!next) old.remove();
  else {
    const strip = old.querySelector(".strip12"),
      x = strip.scrollLeft;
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
async function like17(id) {
  const source = library,
    i = source.items.find((i) => i.id === id),
    key = "like" + id;
  if (!i || pending17.has(key)) return;
  pending17.add(key);
  try {
    const liked = !i.liked;
    await api("like", { profile: profile.id, id, liked });
    if (source !== library) return;
    i.liked = liked;
    const like = $(".hero [data-action=like]");
    if (like?.dataset.value === id) {
      like.textContent = liked ? "✓ Na minha lista" : "+ Minha lista";
      reflect12();
    }
    reconcile17(
      "Minha lista",
      source.items.filter((i) => i.liked).slice(0, 12),
    );
    if (screen === "liked" && !liked && !$("#search")?.value) {
      for (const el of main.querySelectorAll(".tile"))
        if (el.dataset.value === id) el.remove();
      if (!main.querySelector(".tile"))
        $("#content").innerHTML =
          "<p>Use + Minha lista para guardar seus favoritos.</p>";
    }
    toast(liked ? "Adicionado à sua lista" : "Removido da sua lista");
  } finally {
    pending17.delete(key);
  }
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
  return hours >= 720 ? 60 : hours >= 168 ? 30 : hours >= 24 ? 15 : 5;
}
const prefs17 = [
  "skin12",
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
    for (const c of i.meta?.extra?.country || []) add("Passaporte", c, i);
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
  const tickets = library.notes.filter(
    (n) => n.kind === "calendar" && items.some((i) => i.id === n.item),
  );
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
      '</div><div class="line" id="groups17"></div><div id="pieces17"></div><h2>Ingressos</h2>' +button("album25","Abrir álbum e festivais")+'<div class="line">' +
      entries25().filter(e=>e.type==='ticket').map(e=>{
        const movie=items.find(i=>i.id===e.item)
        return movie?button('pass25',title(movie)+' · '+esc(new Date(e.date).toLocaleDateString('pt-BR')),e.id):''
      }).join('')+
      (tickets
        .map((n) =>
          button("ticket17", title(items.find((i) => i.id === n.item)), n.item),
        )
        .join("") || "") +
      "</div>",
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
      list.replaceChildren();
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
  decorate25(d,i,entry);const tick = () => {
    const left = Math.ceil((date - Date.now()) / 1000);
    d.querySelector("#clock17").textContent =
      left > 0
        ? "Faltam " +
          Math.floor(left / 3600) +
          " h " +
          Math.floor((left % 3600) / 60) +
          " min " +
          (left % 60) +
          " s"
        : "Sala aberta";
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
  btn.textContent = "Capítulos";
  $(".tools").append(btn);
  btn.onclick = (e) => {
    e.stopPropagation();
    const d = dialog(
      '<h2>Capítulos</h2><p>Use o ponto atual para marcar o vídeo.</p><div class="line"></div><section></section>',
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
          await record(item.id, "markers17", JSON.stringify(val));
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
      d.querySelector("section").append(b);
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
function subtitles17(video, el, file) {
  const panel = document.createElement("div");
  file.after(panel);
  const url = new URL(video.src);
  if (url.origin !== location.origin || url.pathname !== "/cinema/video")
    return;
  const load = async (name) => {
    url.searchParams.set("subtitles", name);
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw Error();
    return res;
  };
  panel.textContent = "Procurando legendas na pasta do vídeo…";
  load("list")
    .then((r) => r.json())
    .then((names) => {
      panel.textContent = names.length
        ? "Legendas do Drive "
        : "Nenhuma legenda com o nome deste vídeo na pasta.";
      for (const name of names) {
        const btn = document.createElement("button");
        btn.textContent = name;
        panel.append(btn);
        btn.onclick = async () => {
          try {
            const blob = await (await load(name)).blob();
            if (video.isConnected) await file.onchange(null, blob);
          } catch {
            toast("Falha ao carregar legenda");
          }
        };
      }
    })
    .catch(
      () =>
        (panel.textContent =
          "Consulta ao Drive indisponível. Você pode usar uma legenda local."),
    );
  const offset = document.createElement("div");
  offset.innerHTML =
    "<p>Sincronizar legenda</p><button>−0,5 s</button> <output>0 s</output> <button>+0,5 s</button> <button>Desligar</button>";
  panel.after(offset);
  const out = offset.querySelector("output");
  offset.querySelectorAll("button").forEach(
    (b, n) =>
      (b.onclick = () => {
        const track = video.querySelector("track[data-local]");
        if (!track) return toast("Selecione uma legenda");
        if (n === 2) {
          track.track.mode = "disabled";
          return;
        }
        track.track.mode = "showing";
        const delta = n === 0 ? -0.5 : 0.5;
        track.dataset.offset = Number(track.dataset.offset || 0) + delta;
        for (const cue of Array.from(track.track.cues || [])) {
          cue.startTime += delta;
          cue.endTime += delta;
        }
        out.textContent = track.dataset.offset + " s";
      }),
  );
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

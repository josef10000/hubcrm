const musicOrigin153=location.origin==='https://hubsymples-filmes.vercel.app'?'https://hubsymples-music.vercel.app':'https://music.hubsymples.com.br'
// Local discovery, restricted to the current profile's catalogue.
let search9,
  series9,
  festival9,
  sleep9 = false;
const duration9 = (i) =>
  Number(i.duration) || 60 * Number(i.meta?.extra?.runtime) || 0;
const time9 = (ms) =>
  new Date(ms).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
function pages9(items) {
  const n = search9.page,
    total = Math.ceil(items.length / 48);
  $("#content").innerHTML = items.length
    ? '<div class="line"><button id="prev9" aria-label="Página anterior">←</button><span>' +
      items.length +
      " títulos · " +
      (n + 1) +
      " / " +
      total +
      '</span><button id="next9" aria-label="Próxima página">→</button></div>' +
      row("", items.slice(n * 48, n * 48 + 48))
    : "<p>Nenhum título encontrado.</p>";
  if (!items.length) return;
  for (const [sel, step] of [
    ["#prev9", -1],
    ["#next9", 1],
  ]) {
    $(sel).disabled = n + step < 0 || n + step >= total;
    $(sel).onclick = () => {
      search9.page += step;
      pages9(items);
      $("#search").scrollIntoView();
      $(sel).focus();
    };
  }
}
function restore9() {
  if (!$("#search") || search9?.id !== profile.id || !search9.query) return;
  const { page, query } = search9;
  $("#search").value = query;
  $("#search").dispatchEvent(new Event("input"));
  for (let j = 0; j < page && $("#next9") && !$("#next9").disabled; j++)
    $("#next9").click();
}
function guide9(arr, i, left) {
  let start = Date.now() + left * 1000;
  return [1, 2, 3]
    .map((n) => {
      const next = arr[(arr.indexOf(i) + n) % arr.length],
        text = "<small>" + time9(start) + " · " + title(next) + "</small>";
      start += duration9(next) * 1000;
      return text;
    })
    .join("");
}
function actions9(i) {
  series9 = i.series;
  const seasons = i.series
    ? [
        ...new Set(
          library.items
            .filter((j) => j.series === i.series && j.season != null)
            .map((j) => j.season),
        ),
      ].sort((a, b) => a - b)
    : [];
  return (
    '<div class="line">' +
    button("prelude40","Abrir sessão de cinema",i.id) +
    '<a href="'+musicOrigin153+'/#film='+encodeURIComponent(i.title)+'" target="_blank" rel="noreferrer">Buscar trilha sonora ↗</a>' +
    (me.owner?'<a href="'+musicOrigin153+'/#attach='+encodeURIComponent(i.title)+'" target="_blank" rel="noreferrer">Vincular música ↗</a>':'') +
    button("inspect9", "Verificar reprodução", i.id) +
    button("map9", "Explorar conexões", i.id) +
    button("shelf9", "Organizar em listas", i.id) +
    (me.owner && profile.id === "home"
      ? button("copy9", "Assistir offline", i.id)
      : "") +
    seasons.map((s) => button("season9", "Temporada " + esc(s), s)).join("") +
    "</div>"
  );
}
function map9(id) {
  const tags = (i) =>
    [
      ...(i.meta?.genres || []),
      ...(i.meta?.people || []).map((p) => p.Name),
      i.meta?.extra?.collection,
      i.series,
    ].filter(Boolean);
  const item = library.items.find((i) => i.id === id);
  const groups = [...new Set(tags(item))]
    .map((t) => [
      t,
      library.items.filter((i) => i !== item && tags(i).includes(t)),
    ])
    .filter((x) => x[1].length);
  draw(
    button("detail", "← " + title(item), id) +
      '<h1>Conexões</h1><div class="line" id="tags9">' +
      groups
        .map(
          ([t, arr]) => "<button>" + esc(t) + " · " + arr.length + "</button>",
        )
        .join("") +
      '</div><div id="paths9">Ainda sem relações no acervo.</div>',
    links(),
  );
  $("#tags9")
    .querySelectorAll("button")
    .forEach(
      (b, n) =>
        (b.onclick = () => {
          $("#tags9")
            .querySelectorAll("button")
            .forEach((x) => x.classList.toggle("hot", b === x));
          $("#paths9").innerHTML = row(groups[n][0], groups[n][1].slice(0, 24));
        }),
    );
  $("#tags9 button")?.click();
}
function inspect9(id) {
  const d = dialog(
      "<h2>Teste neste aparelho</h2><p>Verificando leitura e formato…</p>",
    ),
    v = document.createElement("video");
  v.preload = "auto";
  v.muted = true;
  const finish = (msg) => {
    clearTimeout(t);
    d.querySelector("p").textContent = msg;
    v.onerror = v.onloadeddata = v.onseeked = null;
    v.removeAttribute("src");
    v.load();
  };
  const t = setTimeout(
    () => finish("Inconclusivo · tempo de resposta elevado."),
    12000,
  );
  v.onerror = () =>
    finish(
      v.error?.code === 4
        ? "Formato ou fonte indisponível."
        : "Falha ao ler o vídeo. Confira o Drive.",
    );
  v.onloadeddata = () => {
    v.onloadeddata = null;
    v.currentTime = v.duration / 2;
  };
  v.onseeked = () =>
    finish(
      "Leitura e avanço disponíveis · " +
        v.videoWidth +
        " × " +
        v.videoHeight +
        " · " +
        clock6(v.duration) +
        (v.audioTracks
          ? " · " + v.audioTracks.length + " faixas de áudio"
          : " · áudio não verificado"),
    );
  d.addEventListener("close", () => finish(""));
  v.src = "/cinema/video?id=" + encodeURIComponent(id);
}
function studio9() {
  channel6 = null;
  screen = "studio";
  const available = library.items.filter(
    (i) => !["bad", "never"].includes(rating(i)),
  );
  const byYear = (i) =>
    Number(
      i.meta?.releaseDate?.slice(0, 4) ||
        i.title.match(/\b(18|19|20)\d{2}\b/)?.[0],
    );
  const classics = available
    .filter((i) => byYear(i) < 1930 && i.kind === "Movie")
    .sort((a, b) => byYear(a) - byYear(b));
  const year = new Date().getFullYear(),
    hist = library.history.filter((h) => String(h.day).startsWith(year));
  const watched = new Set(hist.map((h) => h.item));
  const top = (type) => {
    const counts = new Map();
    for (const i of library.items.filter((i) => watched.has(i.id))) {
      const tags =
        type === "genre"
          ? i.meta?.genres
          : i.meta?.people?.filter((p) => p.Type === type).map((p) => p.Name);
      for (const tag of tags || []) counts.set(tag, 1 + (counts.get(tag) || 0));
    }
    return esc([...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || "—");
  };
  draw(
    '<section class="salon9"><small>SYMPLES PLAY　 /　 SESSÕES</small><h1>' +
      greeting12() +
      '</h1><div class="line"><label>Terminar até <input type="time" id="until9" value="' +
      time9(Date.now() + 7200000) +
      '"></label><button id="fit9" class="hot">Encontrar títulos</button><button id="blind9">Cinema às cegas</button>' +
      button("roulette", "Em família") +
      button("tv", "Grade da TV") +
      '</div><div id="result9"></div></section>' +
      (classics.length
        ? '<section class="salon9 vintage9"><small>FESTIVAL　 /　 ' +
          byYear(classics[0]) +
          " — " +
          byYear(classics.at(-1)) +
          "</small><h1>As origens do cinema</h1><p>" +
          classics.map((i) => title(i)).join("　 ·　 ") +
          '</p><button id="festival9">Assistir em sequência</button></section>'
        : "") +
      '<section class="salon9"><small>SEU ANO　 /　 ' +
      year +
      "</small><h1>" +
      Math.round(hist.reduce((s, h) => s + h.seconds, 0) / 60) +
      " minutos · " +
      watched.size +
      " títulos</h1><p>Gênero mais visto · " +
      top("genre") +
      "　 Direção · " +
      top("Director") +
      "　 Elenco · " +
      top("Actor") +
      "</p>" +
      recap9(hist) +
      button("diary", "Meu diário") +
      "</section>" +
      shelves9(),
    links(),
  );
  sessions12(available);
  $("#fit9").onclick = () => {
    if (!$("#until9").value) return;
    const [h, m] = $("#until9").value.split(":").map(Number),
      end = new Date();
    end.setHours(h, m, 0, 0);
    if (end <= new Date()) end.setDate(end.getDate() + 1);
    const fit = available.filter(
      (i) => duration9(i) > 0 && duration9(i) * 1000 <= end - Date.now(),
    );
    $("#result9").innerHTML =
      row("Duração estimada · " + fit.length + " opções", fit.slice(0, 24)) ||
      "<p>Nenhum título com duração conhecida cabe nesse horário.</p>";
  };
  $("#blind9").onclick = () => {
    const pool = available.filter(
      (i) => !library.history.some((h) => h.item === i.id && h.ends),
    );
    const i = pool[Math.floor(Math.random() * pool.length)];
    if (!i) return toast("Nenhuma surpresa inédita disponível.");
    const d = dialog(
      "<h2>Uma surpresa para hoje</h2><p>" +
        esc(i.meta?.genres?.join(" · ") || i.kind) +
        (duration9(i) ? " · " + clock6(duration9(i)) : "") +
        "</p>" +
        button("play", "Assistir", i.id, "hot") +
        button("detail", "Revelar título", i.id),
    );
    d.querySelectorAll("[data-action]").forEach(
      (b) => (b.onclick = () => d.close()),
    );
  };
  double17(available);
  if ($("#festival9"))
    $("#festival9").onclick = () => {
      festival9 = { profile: profile.id, queue: classics.map((i) => i.id) };
      seek6 = 0;
      play(classics[0].id);
    };
}
function finish9(item) {
  if (sleep9) {
    sleep9 = false;
    festival9 = null;
    channel6 = null;
    detail(item.id);
    return true;
  }
  if (festival9?.profile === profile.id && festival9.queue[0] === item.id) {
    festival9.queue.shift();
    if (festival9.queue.length) {
      seek6 = 0;
      if (festival9.pause) {
        break17(festival9);
        return true;
      }
      play(festival9.queue[0]);
      return true;
    }
    festival9 = null;
  }
  return false;
}
function player9(video, item) {
  const btn = document.createElement("button");
  btn.textContent = "Descanso";
  $(".tools").append(btn);
  btn.onclick = () => {
    const d = dialog(
      '<h2>Descanso</h2><label><input type="checkbox"> Parar no final deste título</label><p>Escurecer e reduzir o volume nos últimos 60 segundos.</p>',
    );
    const check = d.querySelector("input");
    check.checked = sleep9;
    check.onchange = () => {
      sleep9 = check.checked;
      if (!sleep9) reset();
    };
  };
  let vol;
  function reset() {
    if (vol != null) video.volume = vol;
    vol = null;
    video.style.opacity = "";
  }
  video.addEventListener("timeupdate", () => {
    const remaining = video.duration - video.currentTime;
    if (!sleep9 || !(remaining < 60)) return reset();
    vol ??= video.volume;
    video.volume = vol * Math.max(0, remaining / 60);
    video.style.opacity = String(0.3 + (0.7 * remaining) / 60);
  });
}
function preview9(video, canvas, frames) {
  let ghost,
    task,
    wanted,
    prev = cleanup;
  const cancelPreview=()=>{
    clearTimeout(task)
    canvas.hidden=true
    if(ghost){ghost.onseeked=null;ghost.removeAttribute("src");ghost.load();ghost=null}
  }
  video.addEventListener("seeking",cancelPreview)
  video.addEventListener("waiting",cancelPreview)
  cleanup = () => {
    video.removeEventListener("seeking",cancelPreview)
    video.removeEventListener("waiting",cancelPreview)
    clearTimeout(task);
    if (ghost) {
      ghost.onseeked = null;
      ghost.removeAttribute("src");
      ghost.load();
    }
    prev();
  };
  return (fraction) => {
    clearTimeout(task);
    wanted = fraction;
    if (
      fraction == null ||
      !Number.isFinite(video.duration) ||
      navigator.connection?.saveData
    )
      return;
    task = setTimeout(() => {
      if(document.hidden||video.seeking||video.readyState<3||seekBurstsFluid.has(video)||
         (!video.paused&&video.readyState<4)||/2g|3g/.test(navigator.connection?.effectiveType))return
      if (!ghost) {
        ghost = document.createElement("video");
        ghost.preload = "metadata";
        ghost.muted = true;
        ghost.src = video.src;
        ghost.onseeked = () => {
          if (
            wanted == null ||
            !canvas.isConnected ||
            ghost.readyState < 2 ||
            Math.abs(ghost.currentTime - wanted * video.duration) > 1
          )
            return;
          const frame = document.createElement("canvas");
          frame.width = 160;
          frame.height = 90;
          frame.getContext("2d").drawImage(ghost, 0, 0, 160, 90);
          frames.set(Math.floor(wanted * 90), frame);
          canvas.style.left =
            "clamp(0px,calc(" +
            wanted * 100 +
            "% - 80px),max(0px,100% - 160px))";
          canvas.getContext("2d").drawImage(frame, 0, 0);
          canvas.hidden = false;
        };
      }
      ghost.currentTime = fraction * video.duration;
    }, 450);
  };
}
function palette9() {
  const src = main.querySelector("img.poster")?.src;
  if (!src) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (screen !== "detail" || main.querySelector("img.poster")?.src !== src)
      return;
    const c = document.createElement("canvas").getContext("2d");
    c.drawImage(img, 0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    main.style.background =
      "radial-gradient(ellipse at top right,rgba(" +
      [r, g, b].join(",") +
      ",.42),transparent 68%)";
  };
  img.src = src;
}
function labels9(id) {
  return [
    ...new Set(
      String(noteFor(id, "shelf9") || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
}
function shelf9(id) {
  const d = dialog(
    '<h2>Minhas listas</h2><label>Nomes separados por vírgula<input maxlength="200" placeholder="Para domingo, Favoritos" value="' +
      esc(labels9(id).join(", ")) +
      '"></label><p>Veja as listas em Sessões. Apague o nome para retirar o título.</p><button class="hot">Salvar</button>',
  );
  occasions12(d);
  d.querySelector(".hot").onclick = async () => {
    try {
      await record(id, "shelf9", d.querySelector("input").value.trim() || null);
      d.close();
      toast("Listas atualizadas.");
    } catch (e) {
      toast(e.message);
    }
  };
}
function shelves9() {
  const lists = new Map();
  for (const i of library.items)
    for (const name of labels9(i.id)) {
      if (!lists.has(name)) lists.set(name, []);
      lists.get(name).push(i);
    }
  return [...lists]
    .map(
      ([name, items]) =>
        '<details class="salon9"><summary>' +
        esc(name) +
        " · " +
        items.length +
        "</summary>" +
        row("", items) +
        "</details>",
    )
    .join("");
}
function subtitleSearch9(video, track) {
  $("#findCue9")?.remove();
  const b = document.createElement("button");
  b.id = "findCue9";
  b.textContent = "Buscar fala";
  $(".tools").append(b);
  b.onclick = () => {
    const d = dialog(
      '<h2>Encontrar uma fala</h2><input placeholder="Palavra ou frase" aria-label="Pesquisar na legenda"><div class="stack"></div>',
    );
    const input = d.querySelector("input"),
      box = d.querySelector(".stack");
    input.focus();
    input.oninput = () => {
      const term = input.value.trim().toLowerCase();
      box.replaceChildren();
      if (!term) return;
      for (const cue of Array.from(track.track.cues || [])) {
        if (!cue.text.toLowerCase().includes(term)) continue;
        const result = document.createElement("button");
        result.textContent = clock6(cue.startTime) + " · " + cue.text;
        result.onclick = () => {
          video.currentTime = cue.startTime;
          d.close();
          $(".tools").hidden = true;
        };
        box.append(result);
        if (box.childElementCount >= 40) break;
      }
      if (!box.childElementCount) box.textContent = "Nenhuma fala encontrada.";
    };
  };
}
function copy9(id) {
  const i = library.items.find((x) => x.id === id);
  if (!i || !me.owner || profile.id !== "home") return;
  const d = dialog(
    "<h2>Assistir sem conexão</h2><p>" +
      title(i) +
      " · " +
      (i.bytes
        ? Math.ceil(i.bytes / 1048576) + " MB"
        : "tamanho desconhecido") +
      "</p><p>Salve apenas arquivos autorizados em um dispositivo pessoal. A cópia pode ser aberta fora do Symples Play e permanece após sair do perfil.</p><a>Salvar vídeo no aparelho</a>",
  );
  const link = d.querySelector("a");
  link.download = i.title.replace(/[\\/:*?"<>|]/g, "-").replace(/\.$/, "");
  link.href = "/cinema/video?copy=1&id=" + encodeURIComponent(id);
}
function recap9(hist) {
  const days = new Map(),
    months = new Map();
  for (const h of hist) {
    const month = h.day.slice(0, 7);
    days.set(h.day, (days.get(h.day) || 0) + Number(h.seconds));
    months.set(month, (months.get(month) || 0) + Number(h.seconds));
  }
  const peak = [...days].sort((a, b) => b[1] - a[1])[0];
  if (!peak) return "";
  const maximum = Math.max(1, ...months.values());
  return (
    "<details><summary>" +
    days.size +
    (days.size === 1 ? " dia" : " dias") +
    " de cinema · maior tempo em um dia " +
    Math.round(peak[1] / 60) +
    " min</summary>" +
    [...months]
      .sort()
      .map(
        ([date, seconds]) =>
          "<p>" +
          esc(date.split("-").reverse().join("/")) +
          '　 <progress max="' +
          maximum +
          '" value="' +
          seconds +
          '"></progress>　 ' +
          Math.round(seconds / 60) +
          " min</p>",
      )
      .join("") +
    "</details>"
  );
}

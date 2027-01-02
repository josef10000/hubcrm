const symbols = {
  play: "M6 4l14 8-14 8Z",
  pause: "M8 5v14M16 5v14",
  back: "M20 12H4m7-7-7 7 7 7",
  full: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  sound: "M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6",
  sliders: "M3 7h5m4 0h9M3 17h11m4 0h3M8 4h4v6H8ZM14 14h4v6h-4Z",
  cc: "M3 5h18v14H3ZM6 12h3m3 0h6M6 15h6m3 0h3",
  mark: "M6 3h12v18l-6-5-6 5Z",
  lock: "M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3",
  more: "M5 12h.2m6.8 0h.2m6.8 0h.2",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" width="23" height="23" fill="' +
  (k === "play" ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="' +
  (k === "pause" ? 4 : 2) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  symbols[k] +
  '"/></svg>';
const ib = (name, k, label) =>
  '<button type="button" class="ico" id="' +
  name +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(k) +
  "</button>";
const opts = (p) => {
  try {
    return JSON.parse(p?.options || "{}");
  } catch {
    return {};
  }
};
const noteFor = (item, kind) => lookup40(item,kind);
async function record(item, kind, value) {
  const source = library;
  await api("personal", { profile: profile.id, item, kind, value });
  if (source !== library) return;
  library.notes = library.notes.filter(
    (n) => n.item !== item || n.kind !== kind,
  );
  if (value != null)
    library.notes.unshift({ item, kind, value, stamp: Date.now() });
}
const seekBurstsFluid=new WeakMap()
function skipFluid(video,delta){
  seekFluid(video,(seekBurstsFluid.get(video)?.target ?? video.currentTime)+delta)
}
function seekFluid(video,seconds){
  if(!Number.isFinite(video.duration)||!Number.isFinite(seconds))return
  const pending=seekBurstsFluid.get(video)
  clearTimeout(pending?.timer)
  const target=Math.max(0,Math.min(video.duration,seconds))
  const commit=()=>{
    seekBurstsFluid.delete(video)
    if(video.isConnected&&Number.isFinite(video.duration)&&Math.abs(video.currentTime-target)>.03)
      video.currentTime=Math.min(video.duration,target)
  }
  // Cached positions need no new Drive request.
  for(let i=0;i<video.buffered.length;i++)
    if(video.buffered.start(i)<=target&&target<video.buffered.end(i))return commit()
  seekBurstsFluid.set(video,{target,timer:setTimeout(commit,165)})
}
function skipIconFluid(forward){
  return '<svg aria-hidden="true" viewBox="0 0 36 36" fill="none">'+
    '<path transform="'+(forward?'translate(36 0) scale(-1 1)':'translate(0 0)')+
    '" d="M11 7.6A13 13 0 1 1 5 19M11 2.8v5.5h5.5" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<text x="18" y="23.5" fill="currentColor" text-anchor="middle" font-size="12.5" font-weight="650" font-family="system-ui,sans-serif">10</text></svg>'
}
function deck(video, item) {
  video.dataset.item = item.id;
  const box = video.parentElement,
    bar = $(".transport"),
    tools = $(".tools");
  box.className = "deck";
  const buttons = bar.querySelectorAll("button"),
    toggle = buttons[0],
    full = buttons[1];
  full.innerHTML = icon("full");
  const paint = () => {
    const paused=video.paused&&!video.audioHold930
    for(const control of [toggle,box.querySelector('#central')]){
      if(!control)continue
      control.innerHTML=icon(paused?'play':'pause')
      control.setAttribute('aria-label',paused?'Reproduzir':'Pausar')
    }
  }
  video.addEventListener("play", paint);
  video.addEventListener("pause", paint);
  video.addEventListener("intent930",paint)
  const line = box.querySelector(".line:not(.tools)");
  tools.append(...line.children);
  line.remove();
  tools.querySelector("[data-action=detail]").remove();
  tools.insertAdjacentHTML(
    "beforeend",
    '<button id="zoom">Imagem · Ajustar</button><button id="glow">Luz ambiente</button><button id="low">Áudio noturno</button><button id="comfort">Conforto visual</button><button id="touch">Bloquear toque</button>',
  );
  tools.hidden = true;
  box.insertAdjacentHTML(
    "afterbegin",
    '<div class="decktop">' +
      ib("leave", "back", "Voltar ao filme") +
      "<div><small>SYMPLES PLAY</small><b>" +
      title(item) +
      "</b></div>" +
      ib("saveScene", "mark", "Salvar cena") +
      '</div><div class="mid"><button id="less" aria-label="Voltar 10 segundos">' + skipIconFluid(false) + '</button><button id="central" aria-label="Reproduzir">' +
      icon("play") +
      '</button><button id="plus" aria-label="Avançar 10 segundos">' + skipIconFluid(true) + '</button></div><div id="xray"></div>',
  );
  bar.insertBefore(
    document
      .createRange()
      .createContextualFragment(
        ib("mute", "sound", "Som") +
          '<input aria-label="Volume" id="vol" type="range" step=".01" min="0" max="1" value="1">',
      ),
    bar.querySelector("output"),
  );
  full.insertAdjacentHTML(
    "beforebegin",
    ib("cc", "cc", "Ativar legenda") + ib("gear", "sliders", "Opções"),
  );
  $("#leave").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    leaveUI(video,item.id);
  };
  $("#gear").onclick = () => {
    tools.hidden = !tools.hidden;
    if(!tools.hidden)globalThis.SymplesUI?.play(tools);
  };
  $("#cc").onclick = () =>
    tools.querySelector("[data-action=captions]").click();
  for(const [id,seconds] of [['less',-10],['plus',10]]){
    const control=box.querySelector('#'+id)
    control.onclick=()=>{
      clearTimeout(tap)
      skipFluid(video,seconds)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        control.querySelector('svg').animate?.([{transform:'rotate('+Math.sign(seconds)*24+'deg)'},{transform:'rotate(0)'}],{duration:240,easing:'ease-out'})
    }
  }
  paint();
  $("#central").onclick = () => {clearTimeout(tap);toggle.click()};
  $("#mute").onclick = () => (video.muted = !video.muted);
  $("#vol").oninput = (e) => {
    video.muted = false;
    video.volume = Number(e.target.value);
  };
  const volumeKey=pref("volume1100");if(localStorage.getItem(volumeKey)!==null)video.volume=Math.min(1,Math.max(0,Number(localStorage.getItem(volumeKey))||0));$("#vol").value=video.volume
  video.onvolumechange = () => {
    if(!video.muted)localStorage.setItem(volumeKey,String(video.volume));
    if (!box.isConnected) return;
    $("#mute").innerHTML = icon(
      video.muted || !video.volume ? "mute" : "sound",
    );
    $("#vol").value = video.muted ? 0 : video.volume;
  };
  const showPause = () => {
    box.classList.toggle("paused", video.paused&&!video.audioHold930);
    if (box.isConnected)
      $("#xray").textContent = video.paused&&!video.audioHold930
        ? (item.meta?.people || [])
            .slice(0, 4)
            .map((p) => p.Name)
            .join("   ·   ")
        : "";
  };
  video.addEventListener("intent930",showPause);
  showPause();
  video.addEventListener("play", showPause);
  video.addEventListener("pause", showPause);
  let tap,
    lastTap = 0,
    locked = false,
    ctx,
    compressor,
    gain,
    light,
    fmt = 0;
  video.onpointerup = (e) => {
    if (locked) return;
    tools.hidden = true;
    if (performance.now() - lastTap < 320) {
      clearTimeout(tap);
      lastTap = 0;
      if (e.pointerType === "touch" || Math.abs(e.clientX-innerWidth/2)>innerWidth/6)
        (e.clientX < innerWidth / 2 ? $("#less") : $("#plus")).click();
      else full.click();
    } else {
      lastTap = performance.now();
      tap = setTimeout(() => {
        if (video.paused || e.pointerType !== "touch") toggle.click();
      }, 325);
    }
  };
  box.addEventListener("pointerdown", (e) => {
    if (!tools.contains(e.target) && !e.target.closest("#gear"))
      tools.hidden = true;
  });
  $("#touch").onclick = () => {
    locked = true;
    tools.hidden = true;
    box.classList.add("touchLock");
    const unlock = document.createElement("button");
    unlock.className = "unlock";
    unlock.innerHTML = icon("lock") + " Desbloquear";
    box.append(unlock);
    unlock.onclick = () => {
      locked = false;
      box.classList.remove("touchLock");
      unlock.remove();
    };
  };
  $("#zoom").onclick = (e) => {
    fmt = (fmt + 1) % 3;
    video.style.objectFit = ["contain", "cover", "contain"][fmt];
    video.style.scale=fmt===2?"1.2":"1";
    e.target.textContent =
      "Imagem · " + ["Ajustar", "Preencher", "Zoom 1,2×"][fmt];
  };
  $("#comfort").onclick = () => box.classList.toggle("warm");
  video.graph930=()=>{
      if (!ctx) {
        ctx = new AudioContext();
        const source = ctx.createMediaElementSource(video);
        compressor = ctx.createDynamicsCompressor();
        gain = ctx.createGain();
        const tone=ctx.createBiquadFilter();tone.type="peaking";tone.frequency.value=2300;video.tone900=tone;
        video.comp1100=compressor;video.bass1100=ctx.createBiquadFilter();video.bass1100.type="lowshelf";video.bass1100.frequency.value=180;video.bass1100.gain.value=0;video.native930=ctx.createGain();source.connect(video.native930).connect(tone).connect(video.bass1100).connect(compressor).connect(gain).connect(ctx.destination);
        compressor.ratio.value = 1;
      }
      return ctx;
  };
  $("#low").onclick=async(e)=>{
    try {
      video.graph930();
      await ctx.resume();
      const enable = compressor.ratio.value === 1;
      compressor.ratio.value = enable ? 9 : 1;
      gain.gain.value = enable ? 1.2 : 1;
      e.target.textContent = "Áudio noturno · " + (enable ? "Sim" : "Não");
    } catch {
      toast("Áudio noturno indisponível neste aparelho.");
    }
  };
  const ambientButton=$("#glow")
  function ambientLevel(level){
    clearInterval(light);box.style.boxShadow=""
    ambientButton.textContent="Luz ambiente · "+["Desligada","Suave","Cinema"][level]
    if(!level)return
    const c=document.createElement("canvas");c.width=4;c.height=2
    const pen=c.getContext("2d",{willReadFrequently:true})
    light=setInterval(()=>{
      if(!video.isConnected){clearInterval(light);return}
      if(document.hidden||video.paused||video.readyState<2||video.seeking)return
      try{
        pen.drawImage(video,0,0,4,2)
        const pixels=pen.getImageData(0,0,4,2).data
        const glow=(i,x)=>x+"px 0 120px 40px rgba("+[0,1,2].map(k=>(pixels[i+k]+pixels[i+16+k])>>1).join(",")+","+(level===1?.28:.64)+")"
        box.style.boxShadow=glow(0,-36)+","+glow(12,36)
      }catch{ambientLevel(0)}
    },850)
  }
  let level=Number(setting12("ambient2000"))||0
  ambientLevel(level)
  ambientButton.onclick=()=>{level=(level+1)%3;localStorage.setItem(pref("ambient2000"),level);ambientLevel(level)}
  $("#saveScene").onclick = () => {
    const time = Math.floor(video.currentTime),
      d = dialog(
        "<h2>Salvar cena</h2><p>" +
          title(item) +
          " · " +
          clock6(time) +
          '</p><input maxlength="120" placeholder="Minha anotação"><button class="hot">Salvar</button>',
      );
    d.querySelector(".hot").onclick = async () => {
      try {
        await record(
          item.id + "@" + time,
          "bookmark",
          d.querySelector("input").value || "Cena favorita",
        );
        d.close();
        snap32(video,item,time);toast("Cena salva no diário.");
      } catch (e) {
        toast(e.message);
      }
    };
  };
  const keys = (e) => {
    if ($("dialog[open]") || e.target.matches("input") || locked) return;
    const action = {
      ArrowRight: $("#plus"),
      ArrowLeft: $("#less"),
      " ": toggle,
      f: full,
      m: $("#mute"),
      Escape: $("#leave"),
    }[e.key];
    if (action) {
      e.preventDefault();
      e.stopImmediatePropagation();
      action.click();
      box.classList.remove("quiet");
    }
  };
  document.addEventListener("keydown", keys, true);
  const lockScroll = () => {
    if (document.activeElement === video) video.blur();
  };
  video.addEventListener("focus", lockScroll);
  const before = cleanup;
  cleanup = () => {
    clearTimeout(tap);
    clearInterval(light);
    ctx?.close();
    document.removeEventListener("keydown", keys, true);
    before();
  };
}
let editMode = false;
const faces = [
  "🌙",
  "🪐",
  "🦊",
  "🐼",
  "🐳",
  "🦉",
  "🐯",
  "🐸",
  "🐙",
  "🦖",
  "🐲",
  "🦄",
  "🤖",
  "👾",
  "🛸",
  "🚀",
  "👨‍🚀",
  "🧑‍🎤",
  "🥷",
  "🎬",
  "🍿",
  "🎧",
  "🎮",
  "🏆",
  "🌵",
  "🍒",
  "🌊",
  "🔥",
  "💎",
  "⚡",
  "☀️",
  "🌈",
];
function portrait(p) {
  if(typeof passportData==='function'&&passportData(p)?.revision)p={...p,photo:passportData(p).photo};
  const o = opts(p);
  return p.photo
    ? '<img class="portrait" src="' + esc(p.photo) + '" alt="">'
    : faces.includes(o.face)
      ? '<span class="portrait" style="background:' +
        colors[p.avatar] +
        '">' +
        o.face +
        "</span>"
      : avatar(p.avatar);
}
function editProfile(p) {
  let photo = p.photo || "",
    o = opts(p);
  const d = dialog(
    '<h2>Editar perfil</h2><div class="edit6"><label>Nome<input id="nick" maxlength="24" value="' +
      esc(p.name) +
      '"></label><label>Foto pessoal<input id="photo" type="file" accept="image/*"></label><div class="facepick">' +
      faces
        .map((f) => '<button aria-label="' + f + '">' + f + "</button>")
        .join("") +
      '</div><div id="sample">' +
      portrait(p) +
      '</div><div class="hues">' +
      colors
        .map(
          (c, i) =>
            '<button title="Cor ' +
            (i + 1) +
            '" style="background:' +
            c +
            '"></button>',
        )
        .join("") +
      '</div><label>PIN de 4 a 8 dígitos<input type="password" inputmode="numeric" maxlength="8" id="newpin" placeholder="' +
      (p.locked ? "Manter PIN atual" : "Opcional") +
      '"></label>' +
      [
        ["clearPin", "Remover PIN", false],
        ["kid", "Infantil · só vídeos liberados", p.kids],
        ["autoNext", "Reproduzir próximo episódio", o.next !== false],
        ["private6", "Não registrar histórico nem progresso", o.private],
        [
          "default6",
          "Entrar automaticamente neste aparelho",
          localStorage.getItem("playDefault") === p.id,
        ],
        ["pause6", "Suspender temporariamente", o.paused],
      ]
        .filter((x) => x[0] !== "pause6" || p.id !== "home")
        .map(
          ([id, t, b]) =>
            '<label><input type="checkbox" id="' +
            id +
            '" ' +
            (b ? "checked" : "") +
            ">" +
            t +
            "</label>",
        )
        .join("") +
      '<label>Classificação máxima para filmes com classificação brasileira<select id="age">' +
      [0, 10, 12, 14, 16, 18]
        .map(
          (n) =>
            "<option " +
            (Number(o.age ?? 18) === n ? "selected" : "") +
            ' value="' +
            n +
            '">' +
            (n || "Livre") +
            "</option>",
        )
        .join("") +
      '</select></label><label>Idioma preferido para áudio e legendas<input id="lang" maxlength="10" placeholder="pt-BR" value="' +
      esc(o.lang || "") +
      '"></label><div class="line"><button class="hot" id="saveP">Salvar perfil</button>' +
      (p.id !== "home" ? '<button id="deleteP">Excluir perfil</button>' : "") +
      '</div><div id="feedback" role="alert"></div><details><summary>Copiar para outro perfil</summary>' +
      me.profiles
        .filter((v) => v.id !== p.id)
        .map(
          (v) =>
            "<div>" +
            esc(v.name) +
            button("clone6", "Aparência e preferências", v.id) +
            button("transfer6", "Favoritos", v.id) +
            "</div>",
        )
        .join("") +
      "</details></div>",
  );
  d.classList.add("admin502");
  if (!p.locked) d.querySelector("#clearPin").closest("label").hidden=true;
  if (me.profiles.length < 2) d.querySelector(".edit6 details").remove();
  const avatarOptions=document.createElement("details");
  avatarOptions.innerHTML="<summary>Foto, avatar e cor</summary>";
  const photoLabel=d.querySelector("#photo").closest("label");
  photoLabel.before(avatarOptions);
  avatarOptions.append(photoLabel,d.querySelector(".facepick"),d.querySelector(".hues"));
  let hue = p.avatar;
  const preview = () =>
    ($("#sample").innerHTML = portrait({
      avatar: hue,
      options: JSON.stringify(o),
      photo,
    }));
  d.querySelectorAll(".facepick button").forEach(
    (b) =>
      (b.onclick = () => {
        photo = "";
        o.face = b.textContent;
        preview();
      }),
  );
  d.querySelectorAll(".hues button").forEach(
    (b, i) =>
      (b.onclick = () => {
        hue = i;
        preview();
      }),
  );
  $("#photo").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const img = await createImageBitmap(file),
        c = document.createElement("canvas");
      c.width = c.height = 144;
      const w = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(
        img,
        (img.width - w) / 2,
        (img.height - w) / 2,
        w,
        w,
        0,
        0,
        144,
        144,
      );
      img.close();
      photo = c.toDataURL("image/jpeg", 0.76);
      preview();
    } catch {
      $("#feedback").textContent = "Escolha uma foto válida.";
    }
  };
  async function submit(action, data) {
    try {
      await api(action, data);
      if(action==="remove")forgetLocalProfile(data.id);
      me = await api("me");
      d.close();
      profiles();
    } catch (e) {
      $("#feedback").textContent = e.message;
    }
  }
  $("#saveP").insertAdjacentHTML(
    "beforebegin",
    '<label>Gêneros favoritos<input id="genres9" maxlength="160" placeholder="Aventura, comédia" value="' +
      esc(o.genres || "") +
      '"></label>',
  );
  $("#saveP").onclick = () => {
    o = {
      ...o,
      genres: $("#genres9").value,
      lang: $("#lang").value,
      age: +$("#age").value,
      next: $("#autoNext").checked,
      private: $("#private6").checked,
      paused: !!$("#pause6")?.checked,
    };
    if ($("#default6").checked) localStorage.setItem("playDefault", p.id);
    else if (localStorage.getItem("playDefault") === p.id)
      localStorage.removeItem("playDefault");
    submit("edit", {
      id: p.id,
      name: $("#nick").value,
      photo,
      options: o,
      avatar: hue,
      pin: $("#newpin").value,
      clear: $("#clearPin").checked,
      kids: $("#kid").checked,
    });
  };
  if ($("#deleteP"))
    $("#deleteP").onclick = () => {
      if (confirm("Excluir definitivamente " + p.name + " do Music e do Play? Isso apaga histórico, listas, imagens e convites e encerra as sessões vinculadas. Sem recuperação."))
        submit("remove", { id: p.id, name:p.name, permanent:true });
    };
  d.querySelectorAll("[data-action]").forEach(
    (b) =>
      (b.onclick = () =>
        submit("copy", {
          src: p.id,
          dest: b.dataset.value,
          likes: b.dataset.action === "transfer6",
        })),
  );
}
async function resume6() {
  const active = me.profiles.find((p) => p.id === me.active);
  const target =
    active ||
    me.profiles.find(
      (p) =>
        p.id === localStorage.getItem("playDefault") &&
        !p.locked &&
        !opts(p).paused,
    );
  if (!target) return profiles();
  try {
    if (!active) await api("enter", { profile: target.id });
    profile = target;
    await refresh();
    home();
  } catch (e) {
    profiles();
    toast(e.message);
  }
}
$(".brand").onclick = (e) => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  if (profile && library) {
    history.replaceState({ cinema: "home" }, "", "/");
    home();
    return;
  }
  if (me) profiles();
};
let lastBrowse,
  scroll6 = 0,
  results6 = [],
  seek6,
  channel6;
function rating(i) {
  return noteFor(i.id, "rating");
}
function suggestions(items) {
  const weights = new Map();
  const favorite = String(opts(profile).genres || "")
    .toLowerCase()
    .split(",")
    .map((t) => t.trim());
  for (const tag of new Set(items.flatMap((i) => i.meta?.genres || [])))
    if (favorite.includes(tag.toLowerCase())) weights.set(tag, 6);
  const tags = (i) => [
    ...(i.meta?.genres || []),
    ...(i.meta?.people || []).map((p) => p.Name),
  ];
  for (const i of items) {
    const score =
      (i.position > 0 &&
      i.duration &&
      i.position / i.duration < 0.15 &&
      Date.now() - i.updated > 14 * 86400000
        ? -1
        : 0) +
      ({ love: 5, like: 3, bad: -3, never: -5 }[rating(i)] || 0) +
      (i.liked ? 2 : 0) +
      (library.history.some((h) => h.item === i.id && h.ends) ? 2 : 0);
    for (const t of tags(i)) weights.set(t, (weights.get(t) || 0) + score);
  }
  return items
    .filter((i) => !["bad", "never"].includes(rating(i)))
    .map((i) => ({
      i,
      score: tags(i).reduce((s, t) => s + (weights.get(t) || 0), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.i);
}
function moreGrid(label, list) {
  screen = "browse";
  draw(
    "<h1>" +
      esc(label) +
      '</h1><div id="pages"></div>' +
      button("more6", "Mostrar mais"),
    links(),
  );
  let count = 0;
  const more = $("[data-action=more6]");
  more.onclick = () => {
    $("#pages").insertAdjacentHTML(
      "beforeend",
      row("", list.slice(count, count + 48)),
    );
    count += 48;
    more.hidden = count >= list.length;
  };
  more.click();
  if (!list.length) $("#pages").textContent = "Nenhum título nesta seleção.";
}
async function discover(mode = "trending", term = "", ref = "", page = 1) {
  screen = "discover";
  const types = {
    trending: "Tendências",
    new: "Estreias",
    popular: "Populares",
    series: "Séries",
    best: "Bem avaliados",
    soon: "Em breve",
  };
  draw(
    '<section class="stack"><span class="tag">TMDB · além do acervo</span><h1>Descobrir</h1><form id="finder"><input name="term" required aria-label="Buscar no TMDB" placeholder="Filme, série, ator ou diretor" value="' +
      esc(term) +
      '"><button class="hot">Buscar</button><button value="franchise">Franquias</button></form><div class="line">' +
      Object.entries(types)
        .map(([k, v]) => button("mode6", v, k, k === mode ? "hot" : ""))
        .join("") +
      '</div><div id="remote">Consultando o TMDB…</div></section>',
    links(),
  );
  const target = $("#remote");
  $("#finder").onsubmit = (e) => {
    e.stopPropagation();
    e.preventDefault();
    discover(
      e.submitter?.value || "search",
      new FormData(e.target).get("term"),
    );
  };
  try {
    const d = await api("discover", { mode, term, ref, page });
    if (!target.isConnected) return;
    if(mode==="collection")d.results.sort((a,b)=>String(a.date||"9999").localeCompare(b.date||"9999"))
    results6 = d.results;
    target.innerHTML =
      '<div class="grid">' +
      d.results
        .map((x, i) =>
          button(
            "remote6",
            '<div class="art">' +
              artwork(x) +
              "</div><b>" +
              esc(x.title) +
              "</b><small>" +
              esc(x.date?.slice(0, 4) || "") +
              " · " +
              (x.kind === "person"
                ? "Pessoa"
                : x.kind === "collection"
                  ? "Coleção"
                  : owned(x)
                    ? "No acervo"
                    : requested(x)
                      ? "Solicitado"
                      : "Descobrir") +
              "</small>",
            i,
            "tile",
          ),
        )
        .join("") +
      '</div><div class="line">' +
      (page > 1 ? button("prior6", "Anterior") : "") +
      (page < Math.min(100, d.pages) ? button("after6", "Próxima") : "") +
      "</div>";
    if(mode==="collection"&&d.results.length){
      const ownedCount=d.results.filter(owned).length
      const summary=document.createElement("p")
      summary.textContent=term+" · "+ownedCount+" no acervo · "+(d.results.length-ownedCount)+" faltando · ordem de lançamento"
      target.prepend(summary)
    }
    if (!d.results.length) target.textContent = "Nenhum resultado encontrado.";
    target.onclick = (e) => {
      const a = e.target.closest("button")?.dataset.action;
      if (["prior6", "after6"].includes(a))
        discover(mode, term, ref, page + (a === "prior6" ? -1 : 1));
    };
  } catch (e) {
    target.textContent = e.message;
  }
}
const owned = (x) =>
  library.items.find(
    (i) =>
      Number(i.meta?.id || i.tmdbId) === x.id &&
      (i.kind === "Episode") === (x.kind === "tv"),
  );
const remoteTitle = (x) =>
  x.title + (x.date ? " (" + x.date.slice(0, 4) + ")" : "");
const requested = (x) => library.wishes.some((w) => w.title === remoteTitle(x));
function openRemote(x) {
  if (["collection", "person"].includes(x.kind))
    return discover(x.kind, x.title, x.id);
  const local = owned(x);
  if (local) return detail(local.id);
  const key = "tmdb-" + x.kind + x.id;
  const d = dialog(
    '<div class="remoteInfo"><h2>' +
      esc(remoteTitle(x)) +
      "</h2><p>" +
      esc(synopsis17(x) || "Sinopse indisponível.") +
      "</p><p>" +
      esc(x.date) +
      ' · Fora do acervo</p><div class="line">' +
      (requested(x)
        ? "Pedido enviado"
        : '<button class="hot" id="order6">Solicitar</button>') +
      '<button id="later6">Quero assistir</button></div></div>',
  );
  if ($("#order6"))
    $("#order6").onclick = async () => {
      try {
        await api("wish", { profile: profile.id, title: remoteTitle(x) });
        library.wishes.unshift({ title: remoteTitle(x), status: "Pendente" });
        d.close();
        toast("Pedido enviado para o Hub.");
      } catch (e) {
        d.close();
        toast(e.message);
      }
    };
  $("#later6").onclick = async () => {
    await record(key, "later", remoteTitle(x) + " · " + (x.date || "sem data"));
    d.close();
    toast("Salvo em Quero assistir.");
  };
}
function diary() {
  screen = "diary";
  const hist = library.history,
    days = new Set(hist.map((h) => h.day)),
    n = new Set(hist.map((h) => h.item)).size;
  const feats = [
    n && "Primeiro título",
    n >= 100 && "Cem títulos",
    days.size >= 7 && "Sete dias de cinema",
    hist.some((h) => h.seconds >= 10800) && "Maratona",
  ].filter(Boolean);
  const notes = library.notes.filter(
    (x) =>
      !["state12", "shelf9"].includes(x.kind) &&
      !x.kind.endsWith("17") &&
      x.kind !== "rating" &&
      x.kind !== "avoid",
  );
  draw(
    '<div class="stack"><span class="tag">Sua história</span><h1>Diário e calendário</h1><p>' +
      feats.join(" · ") +
      "</p>" +
      notes
        .map((x, i) => {
          const [id, t] = x.item.split("@"),
            item = library.items.find((i) => i.id === id);
          return (
            '<div class="line">' +
            (item
              ? button(
                  t ? "jump6" : "detail",
                  title(item) + (t ? " · " + clock6(+t) : ""),
                  x.item,
                )
              : "") +
            esc(x.value) +
            button("erase6", "Remover", i) +
            "</div>"
          );
        })
        .join("") +
      hist
        .slice(0, 60)
        .map(
          (h) =>
            "<p>" +
            esc(h.day) +
            " · " +
            esc(
              library.items.find((i) => i.id === h.item)?.title ||
                "Indisponível",
            ) +
            " · " +
            Math.round(h.seconds / 60) +
            " min</p>",
        )
        .join("") +
      '<div class="line">' +
      button("clear6", "Limpar histórico", "history") +
      button("clear6", "Redefinir avaliações", "ratings") +
      "</div></div>",
    links(),
  );
  main.querySelectorAll("[data-action=erase6]").forEach(
    (b) =>
      (b.onclick = async () => {
        const x = notes[b.dataset.value];
        await record(x.item, x.kind, null);
        diary();
      }),
  );
}
function pick6() {
  const genres = [
    ...new Set(library.items.flatMap((i) => i.meta?.genres || [])),
  ];
  const d = dialog(
    '<h2>Roleta de cinema</h2><p>O que combina com hoje?</p><select id="mood"><option value="">Qualquer gênero</option>' +
      genres.map((g) => "<option>" + esc(g) + "</option>").join("") +
      '</select><select id="kind"><option value="">Filmes e séries</option><option value="Movie">Filmes</option><option value="Episode">Episódios</option></select><input id="mins" type="number" min="1" placeholder="Tempo disponível em minutos"><label><input id="unseen" type="checkbox"> Só inéditos</label><p>Sessão em família</p>' +
      me.profiles
        .filter((p) => p.id !== profile.id)
        .map(
          (p) =>
            '<label><input type="checkbox" name="family6" value="' +
            esc(p.id) +
            '">' +
            esc(p.name) +
            "</label>",
        )
        .join("") +
      '<button id="spin" class="hot">Sortear</button><p id="spinResult"></p>',
  );
  $("#spin").onclick = async () => {
    const ids = [...d.querySelectorAll("[name=family6]:checked")].map(
      (i) => i.value,
    );
    const group = ids.length ? await api("family6", { ids, unseen40:$("#unseen").checked }) : null,
      allowed = group?.ids;
    const items = library.items.filter(
      (i) =>
        (!allowed || allowed.includes(i.id)) &&
        (!$("#mood").value || i.meta?.genres?.includes($("#mood").value)) &&
        (!$("#kind").value || i.kind === $("#kind").value) &&
        (!$("#mins").value ||
          (duration9(i) > 0 &&
            duration9(i) <= 60 * Number($("#mins").value))) &&
        (!$("#unseen").checked ||
          !library.history.some((h) => h.item === i.id && h.ends)) &&
        !["bad", "never"].includes(rating(i)),
    );
    if (!items.length) {
      $("#spinResult").textContent =
        "Nenhum título atende aos filtros com os dados disponíveis.";
      return;
    }
    if (group) {
      const picks = items
        .sort((a, b) => (group.votes[b.id] || 0) - (group.votes[a.id] || 0))
        .slice(0, 3);
      $("#spinResult").innerHTML =
        "Sem vetos · perfis privados ou protegidos não compartilham o histórico" +
        picks.map((i) => button("detail", title(i), i.id)).join("");
      $("#spinResult").onclick = () => d.close();
      return;
    }
    const item = items[Math.floor(Math.random() * items.length)];
    $("#spinResult").textContent = "Escolhendo…";
    setTimeout(() => {
      if (d.open) {
        d.close();
        detail(item.id);
      }
    }, 480);
  };
}
const clock6 = (s) =>
  new Date(Math.floor(s || 0) * 1000).toISOString().slice(11, 19);
function television() {
  screen = "tv";
  const channels = new Map();
  for (const i of sorted(library.items)) {
    if (!i.duration && !i.meta?.extra?.runtime) continue;
    for (const label of [
      i.kind === "Episode" ? "Séries" : "Cinema",
      ...(i.liked ? ["Minha lista"] : []),
      ...labels9(i.id).map((name) => "Lista · " + name),
      ...(parseInt(i.meta?.releaseDate) < 1960 ? ["Clássicos"] : []),
      ...(i.meta?.genres || []),
    ]) {
      if (!channels.has(label)) channels.set(label, []);
      channels.get(label).push(i);
    }
  }
  mix40(channels);customTV25(channels);const schedule = (arr,at=Date.now()) => {
    const seconds = (i) => i.duration || 60 * i.meta.extra.runtime;
    let t =
      Math.floor(at / 1000) % arr.reduce((n, i) => n + seconds(i), 0);
    for (const i of arr) {
      if (t < seconds(i)) return { i, t, total: seconds(i) };
      t -= seconds(i);
    }
  };
  draw(
    '<span class="tag">Programação virtual · horário local</span><h1>Symples TV</h1><div class="stack">' +
      ([...channels]
        .map(([label, arr], idx) => {
          const { i, t, total } = schedule(arr);
          return button(
            "live6",
            "<small>CANAL " +
              (idx + 1) +
              " · " +
              esc(label) +
              "</small><h2>" +
              title(i) +
              '</h2><progress max="' +
              total +
              '" value="' +
              t +
              '"></progress> Agora · ' +
              clock6(t) +
              guide9(arr, i, total - t),
            label,
            "channel",
          );
        })
        .join("") ||
        "<p>Inicie um vídeo para registrar sua duração e montar a programação.</p>") +
      "</div>",
    links(),
  );
  guide17(channels, schedule);trackTV40(channels,schedule);
  main.querySelectorAll(".channel").forEach(
    (b) =>
      (b.onclick = () => {
        channel6 = { schedule, items: channels.get(b.dataset.value) };
        const { i, t } = schedule(channel6.items);
        seek6 = t;
        play(i.id);
      }),
  );
}
function ratings(item) {
  return (
    '<section class="stack"><h2>Sua avaliação</h2><div class="line">' +
    Object.entries({
      bad: "Não gostei",
      like: "Gostei",
      love: "Adorei",
      never: "Não recomendar",
    })
      .map(([v, label]) =>
        button("rate6", label, v, rating(item) === v ? "hot" : ""),
      )
      .join("") +
    button("memo6", "Anotar") +

    (item.position ? button("forget6", "Remover de continuar") : "") +
    "</div></section>"
  );
}
function connectDetails(item) {
  main
    .querySelectorAll(
      "[data-action=rate6],[data-action=memo6],[data-action=date6],[data-action=forget6]",
    )
    .forEach(
      (b) =>
        (b.onclick = async () => {
          const a = b.dataset.action;
          if (a === "rate6") {
            await record(item.id, "rating", b.dataset.value);
            main
              .querySelectorAll("[data-action=rate6]")
              .forEach((x) => x.classList.toggle("hot", x === b));
          }
          if (a === "forget6") {
            await changeQueue17(item, "hide");
          }
          if(a==="date6")return book25(item);
          if (a === "memo6") {
            const d = dialog(
              "<h2>" +
                title(item) +
                '</h2><input type="' +
                "text" +
                '" placeholder="Anotação"><button class="hot">Salvar no diário</button>',
            );
            d.querySelector(".hot").onclick = async () => {
              const value = d.querySelector("input").value;
              if (value)
                await record(
                  item.id,
                  "memo",
                  value,
                );
              d.close();
              
            };
          }
        }),
    );
}
async function events6(a, v) {
  if (a === "edit6") {
    editMode = !editMode;
    profiles();
  }
  if (a === "open6") editProfile(me.profiles.find((p) => p.id === v));
  if (a === "restore6") {
    await api("restore", { id: v });
    me = await api("me");
    profiles();
  }
  if (a === "discover") discover();
  if (a === "mode6") discover(v);
  if (a === "remote6") openRemote(results6[+v]);
  if (a === "diary") diary();
  if (a === "tv") television();

  if (a === "roulette") pick6();
  if (a === "all") moreGrid("Acervo", library.items);
  if (a === "movies" || a === "series")
    moreGrid(
      a === "movies" ? "Filmes" : "Séries",
      library.items.filter(
        (i) => i.kind === (a === "movies" ? "Movie" : "Episode"),
      ),
    );
  if (a === "clear6" && confirm("Confirmar a limpeza deste perfil?")) {
    await api("personal", { clear: v });
    await refresh();
    diary();
  }
  if (a === "jump6") {
    const [id, t] = v.split("@");
    seek6 = Number(t);
    play(id);
  }
  if (a === "return6") {
    const settle=returnUI()
    if (lastBrowse === "studio") studio9();
    else if (lastBrowse === "explore") explore();
    else if (lastBrowse === "discover") discover();
    else home(lastBrowse === "liked" ? "liked" : "home");
    restore9();
    window.scrollTo({top:scroll6,behavior:"instant"});restore40();settle();
  }
  if (a === "about")
    dialog(
      '<h2>Sobre o Symples Play</h2><p>Versão 40.0</p><a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p><p>Clima · Open-Meteo</p>',
    );
}

window.addEventListener("popstate", (e) => {
  if (!profile || !library) return;
  if (screen === "player") {
    const id = $("video")?.dataset.item;
    if (id) {
      leaveUI($("video"),id);
      return;
    }
  }
  if (
    e.state?.cinema === "detail" &&
    library.items.some((i) => i.id === e.state.id)
  )
    return detail(e.state.id);
  const settle=returnUI()
  if (lastBrowse === "studio") studio9();
  else {
    home();
    restore9();
  }
  window.scrollTo({top:scroll6,behavior:"instant"});restore40();settle();
});
window.addEventListener("offline", () =>
  toast("Sem conexão. O conteúdo em memória continua disponível."),
);
window.addEventListener("online", () => {
  if (document.body.classList.contains('watch6')) {
    $("video")?.dispatchEvent(new Event('online-retry'))
  } else if (profile) refresh().catch(() => {});
});

function extras6(item) {
  const m = item.meta || {};
  const paths = (m.extra?.gallery || []).filter((x) => /^\/[\w.-]+$/.test(x));
  const clips = profile.kids
    ? []
    : (m.extra?.extras || []).filter((x) => /^[a-zA-Z0-9_-]{11}$/.test(x.key));
  const studios = (m.studios || []).map((x) => x.Name).filter(Boolean);
  const related = (m.genres || [])
    .map((g) => button("topic", esc(g), g))
    .join("");
  return (
    (studios.length
      ? "<p>Produção · " + esc(studios.join(" · ")) + "</p>"
      : "") +
    '<div class="line">' +
    related +
    "</div>" +
    (paths.length
      ? '<h2>Galeria</h2><div class="stills">' +
        paths
          .map(
            (x) =>
              '<img loading="lazy" src="https://image.tmdb.org/t/p/w780' +
              x +
              '" alt="Cena promocional">',
          )
          .join("") +
        "</div>"
      : "") +
    (clips.length
      ? '<h2>Extras oficiais</h2><div class="line">' +
        clips.map((x) => button("extra6", esc(x.name), x.key)).join("") +
        "</div>"
      : "")
  );
}

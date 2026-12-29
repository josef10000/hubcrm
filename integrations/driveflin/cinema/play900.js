// Symples Play · Sala 900
let room900 = null,
  guest900 = null,
  marathon900 = null;
const params900 = new URLSearchParams(location.hash.slice(1));
const film900 = () => document.querySelector(".deck > video");
const name900 = (i) => i.title.replace(/\.(mp4|mkv|webm|avi)$/i, "");
const call900 = (cine, fields = {}) =>
  api("personal", { profile: profile?.id, cine, ...fields });
function tap900(el, text, fn, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  b.onclick = async (e) => {
    e.stopPropagation();
    if (b.disabled) return;
    b.disabled = true;
    try {
      await fn(b);
    } catch (err) {
      toast(err.message || "Operação indisponível.");
    } finally {
      b.disabled = false;
    }
  };
  el.append(b);
  return b;
}
function snapshot900() {
  const v = film900(),
    i = library?.items.find((x) => x.id === v?.dataset.item);
  if (!i) return { paused: true, name: "Escolhendo o filme" };
  return {
    id: i.id,
    name: name900(i),
    duration: v.duration || 0,
    time: v.currentTime,
    paused: v.paused || v.readyState < 3,
    volume: v.muted ? 0 : v.volume,
    rate: v.playbackRate,
  };
}
function episode900(item) {
  if (!item?.series) return;
  const list = sorted(library.items.filter((x) => x.series === item.series));
  return list[list.indexOf(item) + 1];
}
function next900() {
  const v = film900(),
    i = library.items.find((x) => x.id === v?.dataset.item);
  const next = room900?.queue.shift() || episode900(i);
  if (next) play(next.id);
  else toast("Fim da seleção.");
}
function captions900(v) {
  const tracks = Array.from(v.textTracks);
  if (!tracks.length) return toast("Carregue uma legenda em Legendas e áudio.");
  const current = tracks.findIndex((t) => t.mode === "showing");
  tracks.forEach(
    (t, i) => (t.mode = i === current + 1 ? "showing" : "disabled"),
  );
}
async function command900(r, { cmd, n }) {
  const v = film900(),
    i = r.items[n];
  if (cmd === "queue" && i && r.queue.length < 50) {
    r.queue.push(i);
    toast("Na fila · " + name900(i));
    return;
  }
  if (cmd === "pick" && i) {
    play(i.id);
    return;
  }
  if (!v) return;
  if (cmd === "play")
    await v.play().catch(() => toast("Clique no player para liberar o áudio."));
  if (cmd === "pause") v.pause();
  if (cmd === "next") next900();
  if (cmd === "cc") captions900(v);
  if (cmd === "seek" && isFinite(v.duration))
    v.currentTime = Math.min(n, v.duration);
  if (cmd === "rate") v.playbackRate = n;
  if (cmd === "vol") {
    v.volume = n;
    v.muted = !n;
    if ($("#vol")) $("#vol").value = n;
  }
}
function clear900() {
  for (const r of [room900, guest900]) if (r) clearTimeout(r.timer);
  room900 = guest900 = null;
  $("#watchPanel900")?.remove();
}
async function host900(r) {
  if (room900 !== r) return;
  if (
    r.owner !== profile?.id ||
    Date.now() > r.expires ||
    opts(profile).private
  )
    return clear900();
  try {
    const data = await call900("host", {
      room: r.room,
      snapshot: snapshot900(),
    });
    if (room900 !== r) return;
    for (const ev of data.events) await command900(r, ev);
    const pending = data.members.filter((x) => !x.ok && !x.blocked);
    if (pending.length > r.pending)
      toast("Pedido de entrada · Abra a sala para aprovar.");
    r.pending = pending.length;
    r.members = data.members;
    r.chat = data.chat;
    r.errors = 0;
    renderRoom900(r);
  } catch (e) {
    if (++r.errors === 3) toast("Tentando reconectar o controle.");
    if (r.errors > 9) return clear900();
  }
  if (r === room900)
    r.timer = setTimeout(() => host900(r), r.errors ? 7000 : 2000);
}
async function showInvite900(role) {
  if (!room900) {
    if (profile.kids || opts(profile).private)
      throw Error("Use um perfil adulto fora do modo privado.");
    const items = [
      ...new Set([
        library.items.find((i) => i.id === film900()?.dataset.item),
        ...library.items,
      ]),
    ]
      .filter(Boolean)
      .slice(0, 150);
    const data = await call900("create", {
      choices: items.map((i) => name900(i).slice(0, 120)),
      snapshot: snapshot900(),
    });
    room900 = {
      ...data,
      owner: profile.id,
      items,
      queue: [],
      members: [],
      chat: [],
      pending: 0,
      errors: 0,
    };
    host900(room900);
  }
  const r = room900,
    remote = role === "phone";
  const url = location.origin + "/#" + role + "=" + r[role];
  const d = dialog(
    "<h2>" +
      (remote ? "Controle pelo celular" : "Assistir juntos") +
      "</h2><p>" +
      (remote
        ? "Quem receber este link poderá controlar a reprodução e ver até 150 títulos. O link não libera os vídeos."
        : "Cada pessoa entra com seu perfil e precisa ter acesso ao título. Aprove os pedidos em Participantes.") +
      '</p><div class="qr900"></div><input readonly aria-label="Link da sala" value="' +
      esc(url) +
      '"><div class="line"></div><small>Expira às ' +
      new Date(r.expires).toLocaleTimeString("pt-BR") +
      "</small>",
  );
  d.classList.add("pair900");
  const a = d.querySelector(".line");
  tap900(
    a,
    "Copiar link",
    async () => {
      await navigator.clipboard.writeText(url);
      toast("Link copiado.");
    },
    "hot",
  );
  if (navigator.share)
    tap900(a, "Compartilhar", () =>
      navigator.share({ title: "Symples Play", url }),
    );
  tap900(a, "Participantes", () => {
    d.close();
    roomPanel900();
  });
  tap900(a, "Encerrar", () => end900(d));
  if (!window.qrcode)
    await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "/play-qr.js";
      s.onload = ok;
      s.onerror = () => no(Error("QR indisponível. Use o link."));
      document.head.append(s);
    });
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  d.querySelector(".qr900").innerHTML = qr.createImgTag(5, 12);
}
async function end900(d) {
  if (room900) await call900("end", { room: room900.room });
  clear900();
  d?.close();
  toast("Conexão encerrada.");
}
function roomPanel900() {
  const r = room900 || guest900;
  if (!r && (profile.kids || opts(profile).private))
    return toast("Use um perfil adulto fora do modo privado.");
  const d = dialog(
    '<h2>Sala de cinema</h2><div class="line"></div><section id="people900"></section><div id="messages900" aria-live="polite"></div>',
  );
  d.id = "watchPanel900";
  const actions = d.querySelector(".line");
  if (film900() && !guest900)
    tap900(actions, "Configurar reprodução", () => {
      d.close();
      film900()?.settings900();
    });
  if (!guest900) {
    for (const [role, label] of [
      ["phone", "Controle remoto"],
      ["invite", "Assistir juntos"],
    ])
      tap900(
        actions,
        label,
        () => {
          d.close();
          return showInvite900(role);
        },
        role === "phone" ? "hot" : "",
      );
  }
  if (!r) return;
  tap900(actions, room900 ? "Encerrar sala" : "Sair da sala", () => end900(d));
  const form = document.createElement("form");
  form.innerHTML =
    '<input aria-label="Mensagem" placeholder="Mensagem para a sala" maxlength="175" required><button>Enviar</button>';
  d.append(form);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const field = form.querySelector("input");
    if (!field.value.trim()) return;
    try {
      await call900(room900 ? "host" : "join", {
        room: r.room,
        token: r.token,
        snapshot: snapshot900(),
        message: field.value,
        chatOnly: true,
      });
      field.value = "";
    } catch (err) {
      toast(err.message);
    }
  };
  for (const text of ["👏", "❤️", "😂"])
    tap900(d, text, () => {
      form.querySelector("input").value = text;
      form.requestSubmit();
    });
  renderRoom900(r);
}
function renderRoom900(r) {
  const people = $("#people900"),
    chat = $("#messages900");
  if (!people || !chat) return;
  const markup = JSON.stringify([r.members, r.queue?.length]);
  if (people.dataset.version !== markup) {
    people.dataset.version = markup;
    people.innerHTML = "<h3>Participantes</h3>";
    for (const member of r.members || []) {
      if (member.blocked) continue;
      const el = document.createElement("div");
      el.className = "line";
      el.textContent = member.name || member;
      if (room900) {
        const decide = (admit) => async () => {
          await call900("host", {
            room: r.room,
            member: member.key,
            admit,
            snapshot: snapshot900(),
            chatOnly: true,
          });
          el.remove();
        };
        if (!member.ok) tap900(el, "Aprovar", decide(true), "hot");
        tap900(el, member.ok ? "Remover" : "Recusar", decide(false));
      }
      people.append(el);
    }
    if (room900 && r.queue.length)
      people.insertAdjacentHTML(
        "beforeend",
        "<p>Fila · " + r.queue.map((i) => title(i)).join(" → ") + "</p>",
      );
  }
  const text = (r.chat || [])
    .map((m) => "<p><b>" + esc(m.name) + "</b> " + esc(m.text) + "</p>")
    .join("");
  if (chat.innerHTML !== text) {
    chat.innerHTML = text;
    chat.scrollTop = chat.scrollHeight;
  }
}
async function join900(r) {
  if (guest900 !== r) return;
  if (r.owner !== profile?.id || opts(profile).private) return clear900();
  try {
    const data = await call900("join", {
      token: r.token,
      request: true,
      name: profile.name,
    });
    if (guest900 !== r) return;
    if (data.blocked) throw Error("Participação encerrada.");
    if (data.waiting) {
      if (!r.waiting) {
        r.waiting = true;
        toast("Aguardando aprovação do anfitrião.");
      }
    } else {
      r.members = data.members;
      r.chat = data.chat;
      renderRoom900(r);
      const s = data.state;
      if (!s.id || data.now - s.stamp > 42000) {
        film900()?.pause();
        if (!r.away) toast("Aguardando o anfitrião.");
        r.away = true;
      } else if (library.items.some((i) => i.id === s.id)) {
        r.away = false;
        const t =
          s.time +
          (s.paused ? 0 : (Math.max(0, data.now - s.stamp) * s.rate) / 1000);
        if (film900()?.dataset.item !== s.id) {
          seek6 = t;
          play(s.id);
          if (s.paused) film900()?.pause();
        }
        const v = film900();
        if (v && v.readyState >= 1) {
          if (Math.abs(v.currentTime - t) > 1.8)
            v.currentTime = Math.min(t, v.duration);
          v.playbackRate = s.rate;
          if (s.paused && !v.paused) v.pause();
          else if (!s.paused && v.paused && !v.ended)
            await v.play().catch(() => {
              if (!r.warned) toast("Clique no player para iniciar.");
              r.warned = true;
            });
        }
      } else if (s.id && !library.loading)
        throw Error("Este título não está disponível no seu perfil.");
    }
    r.errors = 0;
  } catch (e) {
    if (++r.errors >= 3 || /encerrada|perfil/.test(e.message)) {
      clear900();
      toast(e.message);
      return;
    }
  }
  if (guest900 === r) r.timer = setTimeout(() => join900(r), 2500);
}
function startup900() {
  if (profile) {
    document.body.dataset.cinema =
      localStorage.getItem(pref("mode900")) || "cinema";
    const host = $("#feature12");
    if (host && !$(".options900")) {
      const bar = document.createElement("div");
      bar.className = "options900";
      host.after(bar);
      tap900(bar, "Escolher agora", discover900);
      tap900(bar, "Sala", roomPanel900);
      tap900(bar, "Visual", (b) =>
        menu900(
          b,
          ["classic", "cinema", "immersive"]
            .map((m, j) =>
              button("mode900", ["Clássico", "Cinema", "Imersivo"][j], m),
            )
            .join(""),
          "Visual",
        ),
      );
    }
  }
  if (!profile || !library) return;
  syncProgress900();
  if (params900.has("invite") && !guest900) {
    const token = params900.get("invite");
    params900.delete("invite");
    history.replaceState({}, "", location.pathname);
    const d = dialog(
      "<h2>Assistir juntos</h2><p>Ao entrar, seu nome ficará visível na sala e a reprodução seguirá o anfitrião.</p>",
    );
    tap900(
      d,
      "Solicitar entrada",
      () => {
        d.close();
        guest900 = { token, errors: 0, owner: profile.id };
        join900(guest900);
      },
      "hot",
    );
  }
  const id = params900.get("scene");
  if (id && library.items.some((i) => i.id === id)) {
    params900.delete("scene");
    const d = dialog("<h2>Momento compartilhado</h2>");
    tap900(
      d,
      "Assistir cena",
      () => {
        d.close();
        seek6 = Math.max(0, +params900.get("at") || 0);
        play(id);
      },
      "hot",
    );
  }
}
async function phone900(token) {
  document.body.classList.add("phone900");
  main.innerHTML =
    '<section class="hand900"><small>SYMPLES PLAY　 /　 CONTROLE</small><h1>Conectando…</h1><output aria-live="polite"></output><input id="pos900" type="range" min="0" max="1" aria-label="Posição"><div class="keys900"></div><label>Volume<input type="range" id="vol900" aria-label="Volume" min="0" max="1" step=".01"></label><div class="line"></div><input type="search" placeholder="Buscar no catálogo da sessão" aria-label="Buscar filme"><section id="choices900"></section></section>';
  let state = {},
    choices = [],
    timer,
    busy = 0,
    stamp = 0;
  const output = main.querySelector("output"),
    slider = $("#pos900"),
    volume = $("#vol900");
  async function send(cmd, n) {
    const seq = ++busy;
    try {
      const data = await api("personal", {
        cine: "phone",
        token,
        cmd,
        n,
        list: !choices.length,
      });
      if (seq < stamp) return;
      stamp = seq;
      state = data;
      if (data.choices) {
        choices = data.choices;
        drawChoices();
      }
      main.querySelector("h1").textContent = data.name;
      output.textContent =
        clock6(data.time || 0) +
        " / " +
        clock6(data.duration || 0) +
        " · " +
        data.rate +
        "×" +
        (data.now - data.stamp > 35000
          ? " · Aguardando tela"
          : cmd
            ? " · Enviado"
            : "");
      slider.max = data.duration || 1;
      if (!slider.matches(":active")) slider.value = data.time || 0;
      if (!volume.matches(":active")) volume.value = data.volume || 0;
      toggle.textContent = data.paused ? "Reproduzir" : "Pausar";
    } catch (e) {
      output.textContent = e.message;
      if (/encerrado/.test(e.message)) {
        clearInterval(timer);
        main
          .querySelectorAll("button,input")
          .forEach((el) => (el.disabled = true));
      }
    }
  }
  const keys = $(".keys900");
  tap900(keys, "−10 s", () => send("seek", Math.max(0, state.time - 10)));
  const toggle = tap900(
    keys,
    "Reproduzir",
    () => send(state.paused ? "play" : "pause"),
    "hot",
  );
  tap900(keys, "+10 s", () =>
    send("seek", Math.min(state.duration, state.time + 10)),
  );
  slider.onchange = () => send("seek", +slider.value);
  volume.onchange = () => send("vol", +volume.value);
  tap900(main.querySelector(".line"), "Legendas", () => send("cc"));
  tap900(main.querySelector(".line"), "Próximo", () => send("next"));
  tap900(main.querySelector(".line"), "Velocidade", () =>
    send("rate", state.rate === 1 ? 1.25 : state.rate === 1.25 ? 1.5 : 1),
  );
  const search = main.querySelector("[type=search]");
  function drawChoices() {
    const target = $("#choices900");
    target.replaceChildren();
    choices.forEach((label, n) => {
      if (!region25(label).includes(region25(search.value))) return;
      const row = document.createElement("div");
      tap900(row, label, () => send("pick", n));
      tap900(row, "+ Fila", () => send("queue", n));
      target.append(row);
    });
  }
  search.oninput = drawChoices;
  timer = setInterval(() => {
    if (!document.hidden) send();
  }, 4000);
  await send();
}

function detail900(item) {
  const hero = main.querySelector(".hero");
  if (!hero) return;
  const bar = document.createElement("section");
  bar.className = "line bar900";
  hero.after(bar);
  const cast = item.meta?.people || [];
  if (cast.length)
    tap900(bar, "Elenco e equipe", () => {
      const d = dialog("<h2>Elenco e equipe</h2>");
      for (const p of cast.filter((x) => x.Name).slice(0, 40)) {
        const list = library.items.filter((i) =>
          i.meta?.people?.some((x) => x.Name === p.Name),
        );
        tap900(
          d,
          p.Name + (p.Role ? " · " + p.Role : "") + "  ›",
          () => {
            d.close();
            const titles = dialog("<h2>" + esc(p.Name) + "</h2>");
            list.forEach((i) =>
              tap900(
                titles,
                name900(i),
                () => {
                  titles.close();
                  detail(i.id);
                },
                "row900",
              ),
            );
          },
          "row900",
        );
      }
    });
  if (item.series) {
    const episodes = sorted(
      library.items.filter((i) => i.series === item.series),
    );
    tap900(bar, "Temporadas · " + episodes.length + " episódios", () => {
      const d = dialog(
        "<h2>" +
          esc(item.series) +
          '</h2><div class="line"></div><section></section>',
      );
      const show = (s) => {
        const list = d.querySelector("section");
        list.replaceChildren();
        for (const i of episodes.filter((x) => x.season === s)) {
          const seen = library.history.some((h) => h.item === i.id && h.ends);
          tap900(
            list,
            "T" +
              (s || 1) +
              " · E" +
              i.episode +
              (seen ? "  ✓" : i.position ? "  ↻" : "") +
              (seen || setting12("spoiler17") === "off"
                ? "  " + name900(i)
                : ""),
            () => {
              d.close();
              play(i.id);
            },
            "row900",
          );
        }
      };
      for (const s of new Set(episodes.map((i) => i.season)))
        tap900(d.querySelector(".line"), "T" + (s || 1), () => show(s));
      show(item.season);
    });
    tap900(
      bar,
      marathon900 === item.series ? "Parar maratona" : "Maratona daqui",
      (b) => {
        marathon900 = marathon900 === item.series ? null : item.series;
        if (marathon900) play(item.id);
        else b.textContent = "Maratona daqui";
      },
    );
  }
  tap900(bar, "Sala de cinema", roomPanel900);
}
function discover900() {
  const d = dialog(
    '<h2>O que cabe hoje?</h2><label>Tempo disponível <select><option value="45">45 min</option><option value="90">1h30</option><option value="120">2 horas</option><option value="999">Sem limite</option></select></label><div class="line"></div><section></section>',
  );
  const select = d.querySelector("select"),
    list = d.querySelector("section");
  let genre = "";
  function drawList() {
    const candidates = library.items.filter((i) => {
      const time = duration9(i) || i.meta?.extra?.runtime * 60;
      return (
        (!genre || i.meta?.genres?.includes(genre)) &&
        (+select.value === 999 ||
          (time && time - (+i.position || 0) <= +select.value * 60))
      );
    });
    list.textContent = candidates.length
      ? ""
      : "Nenhum título para este filtro.";
    candidates.slice(0, 40).forEach((i) =>
      tap900(
        list,
        name900(i) + (i.position ? "  ·  Continuar" : ""),
        () => {
          d.close();
          detail(i.id);
        },
        "row900",
      ),
    );
  }
  select.onchange = drawList;
  for (const g of [
    "",
    ...new Set(library.items.flatMap((i) => i.meta?.genres || [])),
  ].slice(0, 14))
    tap900(d.querySelector(".line"), g || "Todos", (b) => {
      genre = g;
      d.querySelectorAll(".line button").forEach((x) =>
        x.classList.toggle("hot", x === b),
      );
      drawList();
    });
  drawList();
}
function cues900(text) {
  const stamp = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((s, x) => 60 * s + Number(x), 0);
  return text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split("\n"),
        n = lines.findIndex((l) => l.includes("-->"));
      if (n < 0) return null;
      const [a, b] = lines[n].trim().split(/\s+-->\s+/);
      if (!b) return null;
      return {
        start: stamp(a),
        end: stamp(b.split(" ")[0]),
        text: lines
          .slice(n + 1)
          .join("\n")
          .replace(/<[^>]*>/g, ""),
      };
    })
    .filter((c) => c && c.end > c.start)
    .sort((a, b) => a.start - b.start);
}
function cinema900(v, i) {
  const box = v.parentElement,
    life = new AbortController(),
    key = pref("sections900:" + i.id);
  const store = opts(profile).private
    ? {}
    : JSON.parse(localStorage.getItem(key) || "{}");
  const second = document.createElement("div");
  second.className = "sub900";
  box.append(second);
  let cues = [],
    offset = 0,
    skip;
  function update() {
    const time = v.currentTime - offset;
    let a = 0,
      b = cues.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (cues[m].start <= time) a = m + 1;
      else b = m;
    }
    const line = a && cues[a - 1].end > time ? cues[a - 1].text : "";
    if (line !== second.textContent) second.textContent = line;
    const intro = store.intro && v.currentTime < store.intro;
    const end =
      store.credits && v.currentTime >= store.credits && episode900(i);
    skip.hidden = !(intro || end);
    skip.textContent = intro ? "Pular abertura" : "Próximo episódio";
  }
  skip = tap900(
    box,
    "Pular abertura",
    () => {
      if (v.currentTime < store.intro) v.currentTime = store.intro;
      else next900();
    },
    "skip900",
  );
  skip.hidden = true;
  v.addEventListener("timeupdate", update);
  function panel() {
    const d = dialog(
      '<h2>Sala e reprodução</h2><div class="line"></div><h3>Segunda legenda</h3><input aria-label="Legenda SRT ou VTT" type="file" accept=".srt,.vtt"><label>Atraso em segundos <input type="number" min="-60" max="60" step=".1" value="' +
        offset +
        '"></label><h3>Marcar no ponto atual</h3><section class="line"></section><p>← → 5 s · J/L 10 s · 0–9 posição · Espaço pausa · F tela cheia · M som · C legendas · P janela · T cinema · S salvar cena · N próximo · ? atalhos</p>',
    );
    const top = d.querySelector("div.line");
    tap900(
      top,
      "Controle e sala",
      () => {
        d.close();
        roomPanel900();
      },
      "hot",
    );
    tap900(top, "Modo cinema", () => box.classList.toggle("theater900"));
    tap900(top, "Salvar quadro", () => {
      const canvas = document.createElement("canvas");
      if (!v.videoWidth) return toast("Aguarde o vídeo.");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d").drawImage(v, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (!blob) return toast("Não foi possível salvar este quadro.");
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "cena-" + Math.floor(v.currentTime) + ".jpg";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        },
        "image/jpeg",
        0.92,
      );
    });
    tap900(top, "Realçar vozes", async (b) => {
      if (!v.tone900) {
        await $("#low").onclick({ target: $("#low") });
        if (v.tone900) await $("#low").onclick({ target: $("#low") });
      }
      if (v.tone900) {
        v.tone900.gain.value = v.tone900.gain.value ? 0 : 5;
        b.textContent = v.tone900.gain.value
          ? "Vozes · +5 dB"
          : "Realçar vozes";
      }
    });
    tap900(top, "Copiar link da cena", async () => {
      await navigator.clipboard.writeText(
        location.origin +
          "/#scene=" +
          encodeURIComponent(i.id) +
          "&at=" +
          Math.floor(v.currentTime),
      );
      toast("Link copiado. Requer acesso ao filme.");
    });
    const file = d.querySelector("[type=file]");
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 2000000) return toast("Limite de 2 MB.");
      cues = cues900(await f.text());
      update();
      toast(cues.length ? "Legenda carregada." : "Sem marcações válidas.");
    };
    d.querySelector("[type=number]").oninput = (e) => {
      offset = Math.min(60, Math.max(-60, +e.target.value || 0));
      update();
    };
    tap900(d, "Desligar segunda legenda", () => {
      cues = [];
      file.value = "";
      update();
    });
    for (const [id, label] of [
      ["intro", "Fim da abertura"],
      ["credits", "Início dos créditos"],
    ]) {
      tap900(
        d.querySelector("section"),
        label + (store[id] ? " · " + clock6(store[id]) : ""),
        () => {
          if (store[id]) delete store[id];
          else store[id] = v.currentTime;
          if (!opts(profile).private)
            localStorage.setItem(key, JSON.stringify(store));
          update();
          d.close();
        },
      );
    }
  }
  v.settings900 = panel;
  tap900($(".decktop"), "Sala", roomPanel900, "roomkey900");
  tap900($(".tools"), "Sala e reprodução · ?", panel);
  window.addEventListener(
    "online",
    () => {
      if (v.error?.code === 2) $("#retry6")?.click();
    },
    { signal: life.signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        $("dialog[open]") ||
        box.classList.contains("touchLock") ||
        e.target.closest?.("input,textarea,select,[contenteditable]")
      )
        return;
      const key = e.key.toLowerCase();
      const jump = (s) => {
        if (isFinite(v.duration))
          v.currentTime = Math.max(0, Math.min(v.duration, s));
      };
      const cmd = {
        arrowleft: () => jump(v.currentTime - 5),
        arrowright: () => jump(v.currentTime + 5),
        j: () => jump(v.currentTime - 10),
        l: () => jump(v.currentTime + 10),
        c: () => captions900(v),
        p: () => $("[data-action=pip]")?.click(),
        s: () => $("#saveScene")?.click(),
        n: next900,
        t: () => box.classList.toggle("theater900"),
        "?": panel,
      }[key];
      if (typeof cmd !== "function" && !/^\d$/.test(key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (cmd) cmd();
      else jump((v.duration * +key) / 10);
      box.classList.remove("quiet");
    },
    { capture: true, signal: life.signal },
  );
  const before = cleanup;
  cleanup = () => {
    life.abort();
    before();
  };
}
document.addEventListener(
  "click",
  (e) => {
    const b = e.target.closest(
      '[data-action="room900"],[data-action="discover900"]',
    );
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    b.closest("dialog")?.close();
    if (b.dataset.action === "room900") roomPanel900();
    else discover900();
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    const m = e.target.closest("[data-action=mode900]")?.dataset.value;
    if (m) {
      e.stopImmediatePropagation();
      document.body.dataset.cinema = m;
      localStorage.setItem(pref("mode900"), m);
    }
  },
  true,
);
if (params900.has("phone")) phone900(params900.get("phone"));

// Keep only failed positions. The server rejects retries older than another device's save.
const pending900 = new Set();
async function sendProgress900(data) {
  const key = "play900:pending:" + data.profile + ":" + data.id;
  try {
    const res = await fetch("/cinema/progress", {
      method: "POST",
      headers: { "X-Cinema": "1", "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify(data),
    });
    if (!res.ok && res.status >= 500) throw Error();
    const old = JSON.parse(localStorage.getItem(key) || "null");
    if (old && old.at <= data.at) localStorage.removeItem(key);
    if (!res.ok) toast("Não foi possível salvar o progresso.");
  } catch {
    if (profile?.id !== data.profile || opts(profile).private) return;
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      if (!old || old.at < data.at)
        localStorage.setItem(key, JSON.stringify(data));
    } catch {
      toast("Progresso indisponível neste aparelho.");
    }
  }
}
async function syncProgress900() {
  if (!navigator.onLine || !profile || opts(profile).private) return;
  const prefix = "play900:pending:" + profile.id + ":";
  for (const k of Object.keys(localStorage).filter((k) =>
    k.startsWith(prefix),
  )) {
    if (pending900.has(k)) continue;
    pending900.add(k);
    try {
      const data = JSON.parse(localStorage.getItem(k));
      if (data?.profile !== profile?.id || opts(profile).private) return;
      if (Date.now() - data.at > 7 * 86400000) localStorage.removeItem(k);
      else await sendProgress900({ ...data, retry900: true });
    } catch {
    } finally {
      pending900.delete(k);
    }
  }
}
window.addEventListener("online", syncProgress900);

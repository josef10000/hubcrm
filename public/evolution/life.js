const labels = {
  marco: "Momento",
  capitulo: "Capítulo",
  pessoa: "Pessoa",
  decisao: "Decisão",
  sonho: "Sonho",
  carta: "Cápsula",
  carreira: "Carreira",
  estudo: "Aprendizado",
  cultura: "Cultura",
  diario: "Diário",
  galeria: "Foto",
  vestir: "Look",
  livro: "Livro",
  leitura: "Leitura",
  corpo: "Corpo",
  treino: "Treino",
  metas: "Meta",
  rotina: "Rotina",
  conhecimento: "Conhecimento",
  sono: "Sono",
  agua: "Água",
  alimentacao: "Alimentação",
};
export const types = Object.keys(labels).slice(0, 9);
const br = (d) => d.split("-").reverse().join("/");
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const shift = (d, n) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
const choices = (s) => s.split("|").map((x) => [x, x]);
const option = (e, list) =>
  list
    .map(([k, v]) => '<option value="' + e(k) + '">' + e(v) + "</option>")
    .join("");
const sealed = (x, t) => x.type === "carta" && x.openOn > t;
const text = (x) => x.notes || x.texto || x.ideia || x.event || "";
let stopFilm;
export function releaseLife() {
  stopFilm?.();
  stopFilm = null;
}
function edit(ctx, type, old = {}) {
  const { rows, form, today } = ctx;
  const relation = (k) =>
    rows
      .filter((r) => r.type === k && r.id !== old.id)
      .map((r) => [r.id, r.title]);
  const extra = {
    marco: [
      [
        "kind",
        "Experiência",
        choices(
          "Momento|Nascimento|Conquista|Gratidão|Reflexão|Dificuldade|Aprendizado|Primeira vez|Mudança|Cabelo e barba|Postura|Mobilidade|Saúde bucal|Cuidados",
        ),
      ],
      ["feeling", "Como me senti"],
      ["lesson", "O que aprendi", "textarea"],
    ],
    capitulo: [
      ["until", "Fim do capítulo", "date"],
      ["lesson", "O que mudou", "textarea"],
    ],
    pessoa: [
      ["relation", "Vínculo"],
      ["birthday", "Aniversário", "date"],
      ["parent", "Familiar de referência", relation("pessoa")],
      ["lesson", "O que aprendi com essa pessoa", "textarea"],
    ],
    decisao: [
      ["options", "Alternativas", "textarea"],
      ["reason", "Por que escolhi esse caminho", "textarea"],
      ["expect", "O que eu esperava", "textarea"],
      ["review", "Revisar em", "date"],
      ["result", "O que aconteceu", "textarea"],
    ],
    sonho: [
      ["targetDate", "Quero realizar até", "date"],
      ["achieved", "Realizado em", "date"],
      ["result", "Como foi", "textarea"],
    ],
    carta: [["openOn", "Abrir em", "date", true]],
    carreira: [
      [
        "kind",
        "Marco profissional",
        choices(
          "Emprego|Cargo|Empresa|Projeto|Lançamento|Cliente|Certificação|Finanças|Encerramento",
        ),
      ],
      ["org", "Organização ou projeto"],
      ["lesson", "Aprendizado", "textarea"],
    ],
    estudo: [
      [
        "kind",
        "Formato",
        choices(
          "Curso|Idioma|Habilidade|Certificado|Podcast|Documentário|Artigo",
        ),
      ],
      ["topic", "Área de conhecimento"],
      ["lesson", "Como apliquei", "textarea"],
    ],
    cultura: [
      [
        "kind",
        "Origem",
        choices("Symples Music|Symples Play|Hub Central|Symples Sorte|Outra"),
      ],
      ["author", "Artista, autor ou projeto"],
    ],
  };
  const fields = [
    [
      "title",
      type === "carta" ? "Título visível no envelope" : "Título",
      "text",
      true,
    ],
    [
      "date",
      {
        pessoa: "Quando nos conhecemos",
        capitulo: "Início do capítulo",
        carta: "Escrita em",
      }[type] || "Data",
      "date",
      true,
    ],
    [
      "notes",
      type === "carta" ? "Carta para mim" : "Minha história",
      "textarea",
      type === "carta",
    ],
    ...extra[type],
  ];
  if (type !== "carta") {
    fields.push(["precision", "Precisão da data", choices("Exata|Aproximada")]);
    if (type !== "pessoa" && relation("pessoa").length)
      fields.push(["person", "Com quem", relation("pessoa")]);
    if (type !== "capitulo" && relation("capitulo").length)
      fields.push(["chapter", "Capítulo", relation("capitulo")]);
    fields.push(["url", "Documento, vídeo ou referência", "url"]);
  }
  if (["marco", "capitulo"].includes(type))
    fields.push(["cover", "Usar foto na abertura", choices("Não|Sim")]);
  fields.push(
    ["photo", "Fotografia", "photo"],
    ["voice", "Áudio curto · até 250 KB", "audio"],
  );
  form(
    (old.id ? "Editar · " : "Novo registro · ") + labels[type],
    type,
    fields,
    old,
    (r) => {
      if (r.date > today) return "Use uma data de registro até hoje.";
      for (const k of ["until", "achieved", "review", "openOn"])
        if (r[k] && r[k] < r.date) return "Confira a ordem das datas.";
      if (r.achieved > today) return "A realização deve ser até hoje.";
      if (type === "carta" && !old.id && r.openOn <= today)
        return "Escolha uma data futura para abrir.";
      if (r.parent) {
        let id = r.parent;
        const seen = new Set([old.id]);
        while (id) {
          if (seen.has(id)) return "O vínculo formaria um ciclo.";
          seen.add(id);
          id = rows.find((x) => x.id === id)?.parent;
        }
      }
      if (new Blob([JSON.stringify(r)]).size > 955000)
        return "Reduza o áudio ou a foto para caber neste registro.";
    },
  );
}
function reminders(rows, today) {
  return rows.filter(
    (x) =>
      (x.type === "decisao" && x.review && x.review <= today && !x.result) ||
      (x.type === "carta" && x.openOn <= today && !x.read) ||
      (x.type === "pessoa" && x.birthday?.slice(5) === today.slice(5)) ||
      (x.type === "sonho" &&
        !x.achieved &&
        x.targetDate &&
        x.targetDate <= today),
  );
}
export function welcome(ctx) {
  const { rows, today, action: a, go, esc: e, photo } = ctx;
  const visible = rows.filter((r) => r.date <= today && !sealed(r, today));
  const born = visible.find(
    (x) => x.type === "marco" && x.kind === "Nascimento",
  );
  const phase = visible.find(
    (r) => r.type === "capitulo" && (!r.until || r.until >= today),
  );
  const anniversary = visible.find(
    (r) =>
      r.date < today &&
      r.date.slice(5) === today.slice(5) &&
      (types.includes(r.type) || r.type === "diario" || r.photo),
  );
  const cover = [anniversary, phase, ...visible].find(
    (r) =>
      r?.photo && r.cover === "Sim" && ["marco", "capitulo"].includes(r.type),
  );
  const goal = visible.find(
    (x) => x.type === "metas" && x.status !== "Concluída" && x.title,
  );
  const h = new Date().getHours(),
    due = reminders(rows, today);
  const prompt =
    h < 12
      ? "O que merece sua atenção hoje?"
      : h < 18
        ? "Qual momento você quer guardar?"
        : "O que vale lembrar deste dia?";
  return (
    '<section class="lifeWelcome">' +
    (cover && !document.body.classList.contains("discreet")
      ? photo(cover)
      : "") +
    "<div><small>" +
    (born
      ? (days(born.date, today) + 1).toLocaleString("pt-BR") +
        " dias de história"
      : "SYMPLES EVOLUTION") +
    "</small><h1>" +
    (h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite") +
    "</h1><p>" +
    e(phase?.title || (goal ? "Em foco · " + goal.title : prompt)) +
    "</p><div class=actions>" +
    a("Minha História", () => go("vida"), "primary") +
    a("Guardar momento", () => edit(ctx, "marco")) +
    "</div></div></section>" +
    (anniversary
      ? "<div class=echo>" +
        a(
          "Neste dia em " +
            anniversary.date.slice(0, 4) +
            " · " +
            (anniversary.title || labels[anniversary.type] || "Memória"),
          () => {
            go("vida");
            queueMicrotask(() => filterDate(anniversary.date));
          },
        ) +
        "</div>"
      : "") +
    (due.length
      ? "<div class=echo>" +
        a("Para rever hoje · " + due.length, () => {
          go("vida");
          queueMicrotask(() => document.querySelector("#onlyDue")?.click());
        }) +
        "</div>"
      : "")
  );
}
function filterDate(d) {
  const f = document.querySelector("#storyFilters");
  f.elements.from.value = f.elements.to.value = d;
  f.requestSubmit();
}
export function life(ctx) {
  const { rows, today, esc: e, action: a, go, save, photo, view, trash } = ctx;
  const byId = new Map(rows.map((x) => [x.id, x]));
  const valid = rows.filter((r) => r.date <= today);
  const birth = valid.find(
    (x) => x.kind === "Nascimento" && x.type === "marco",
  );
  const first = birth?.date || valid.at(-1)?.date || today;
  const due = reminders(valid, today);
  const options = (k) =>
    option(
      e,
      valid.filter((x) => x.type === k).map((x) => [x.id, x.title]),
    );
  const title = (x) => x.title || labels[x.type] || x.type;
  const typeName = (x) => x.kind || labels[x.type] || x.type;
  const link = (x, k) => byId.get(x[k])?.title || "";
  const film = async () => {
    const host = document.querySelector("#lifeFilm");
    if (!host || host.dataset.pending) return;
    const items = filtered.filter((r) => !sealed(r, today));
    if (!items.length) {
      host.textContent = "Escolha um período com registros disponíveis.";
      return;
    }
    releaseLife();
    host.dataset.pending = "1";
    host.textContent = "Preparando o Replay…";
    try {
      const photos =
        document.querySelector("#lifePhotos").checked &&
        !document.body.classList.contains("discreet");
      const { show } = await import("./movie.js?v=10000");
      if (!host.isConnected || !host.dataset.pending) return;
      stopFilm = show(
        host,
        items
          .slice()
          .reverse()
          .map((x) => ({
            ...x,
            storyLabel: typeName(x),
            storyTitle: title(x),
            storyText: text(x),
            photo: photos ? x.photo : undefined,
          })),
        null,
        {
          life: true,
          soundtrack: document.querySelector("#lifeAudio").files[0],
          format: document.querySelector("#lifeFormat").value,
        },
      );
      requestAnimationFrame(() =>
        requestAnimationFrame(() => host.scrollIntoView({ block: "center" })),
      );
    } catch {
      host.textContent = "Não foi possível abrir o filme. Confira a conexão.";
    } finally {
      delete host.dataset.pending;
    }
  };
  let filtered = valid;
  const rowsByWeek = new Map();
  for (const x of valid) {
    let n = Math.floor(days(first, x.date) / 7);
    rowsByWeek.set(n, (rowsByWeek.get(n) || 0) + 1);
  }
  const calendar = () => {
    const count = Math.max(
      0,
      Math.min(10400, Math.floor(days(first, today) / 7) + 1),
    );
    return (
      "<p>Desde " +
      br(first) +
      (birth ? " · nascimento" : " · primeiro registro") +
      ". Cada ponto representa sete dias. Selecione uma semana marcada.</p><div class=lifeWeeks>" +
      Array.from({ length: count }, (_, i) => {
        let n = rowsByWeek.get(i);
        if (!n) return "<i></i>";
        const d = shift(first, i * 7);
        return (
          '<button title="' +
          br(d) +
          " · " +
          n +
          '" aria-label="Semana de ' +
          br(d) +
          '" data-week="' +
          d +
          '" style="opacity:' +
          Math.min(1, 0.5 + n * 0.12) +
          '"></button>'
        );
      }).join("") +
      "</div>"
    );
  };
  const nDays = new Set(valid.map((x) => x.date)).size,
    nChapters = valid.filter((r) => r.type === "capitulo").length;
  const head =
    "<section class=lifeHead><small>VIDA &nbsp; / &nbsp; " +
    first.slice(0, 4) +
    " — " +
    today.slice(0, 4) +
    "</small><h1>Minha História</h1><p>" +
    (nDays
      ? nDays +
        (nDays === 1 ? " dia registrado" : " dias registrados") +
        " · " +
        nChapters +
        (nChapters === 1 ? " capítulo" : " capítulos")
      : "Comece com uma lembrança ou registre seu nascimento para contar os dias da sua vida.") +
    "</p><div class=actions>" +
    (valid.length ? a("Assistir minha história", film, "primary") : "") +
    a("Novo momento", () => edit(ctx, "marco")) +
    '<select id=lifeAdd aria-label="Adicionar à história"><option value="">Adicionar…</option>' +
    option(
      e,
      types.slice(1).map((t) => [t, labels[t]]),
    ) +
    "</select></div></section>";
  const body =
    '<form id=storyFilters><div class=lifeTools><select name="period" aria-label="Período">' +
    option(e, [
      ["0", "Toda a vida"],
      ["7", "7 dias"],
      ["30", "30 dias"],
      ["90", "90 dias"],
      ["180", "180 dias"],
      ["365", "365 dias"],
      ["5y", "5 anos"],
      ["10y", "10 anos"],
      ["manual", "Personalizado"],
    ]) +
    '</select><input type=search name=q placeholder="Buscar na história" aria-label="Buscar na história"><select name=type aria-label="Tipo de registro"><option value="">Tudo</option>' +
    option(
      e,
      [...new Set(valid.map((x) => x.type))].map((k) => [k, labels[k] || k]),
    ) +
    '</select></div><details><summary>Datas, pessoas, capítulos e trilha</summary><div class=lifeTools><input type=date aria-label="De" name=from><input type=date aria-label="Até" name=to><select name=person aria-label="Pessoa"><option value="">Todas as pessoas</option>' +
    options("pessoa") +
    '</select><select name=chapter aria-label="Capítulo"><option value="">Todos os capítulos</option>' +
    options("capitulo") +
    '</select><label>Trilha própria para este filme<input id=lifeAudio type=file accept="audio/*"></label></div></details><div class=lifeTools><label><input type=checkbox id=lifePhotos ' +
    (document.body.classList.contains("discreet") ? "disabled" : "") +
    '> Fotos no filme</label><select id=lifeFormat aria-label="Formato">' +
    option(e, choices("Automático|Vertical|Horizontal")) +
    "</select><button type=reset>Limpar</button></div></form><div id=lifeFilm></div>" +
    "<details id=lifePatterns><summary>Meu ritmo e minhas conexões</summary><div></div></details><details id=weekPanel><summary>Minha vida em semanas</summary><div></div></details><details><summary>Como funcionam as cápsulas</summary><p>O conteúdo fica oculto na interface até a data escolhida. O backup e os dados da conta incluem a carta. A data não é uma trava criptográfica.</p></details>" +
    "<div class=lifeTools><strong role=status id=lifeCount></strong><button id=onlyDue>Para rever · " +
    due.length +
    "</button><button id=lifePDF>Imprimir / PDF</button></div><div id=lifeList></div><button id=lifeNext>Mostrar mais</button>";
  const item = (x) => {
    const blocked = sealed(x, today);
    const tools = types.includes(x.type);
    const relations =
      x.type === "pessoa"
        ? valid.filter((y) => y.parent === x.id).map(title)
        : [];
    const meta = [
      link(x, "chapter"),
      link(x, "person"),
      x.relation,
      link(x, "parent"),
      x.org,
      x.author,
      x.topic,
    ].filter(Boolean);
    const fields = {
      options: "Alternativas",
      reason: "Motivo",
      expect: "Expectativa",
      result: "Resultado",
      lesson: "Aprendizado",
      feeling: "Sentimento",
      birthday: "Aniversário",
      review: "Revisão",
      until: "Fim",
      achieved: "Realização",
      targetDate: "Meta",
    };
    const notes = Object.entries(fields)
      .filter(([k]) => x[k])
      .map(
        ([k, l]) =>
          "<p><b>" +
          l +
          "</b> · " +
          e(/^\d{4}-\d\d-\d\d$/.test(x[k]) ? br(x[k]) : x[k]) +
          "</p>",
      )
      .join("");
    return (
      '<article class=lifeItem data-id="' +
      e(x.id) +
      '"><time>' +
      (x.precision === "Aproximada" ? "≈ " : "") +
      br(x.date) +
      "</time><div><small>" +
      e(typeName(x)) +
      "</small><h3>" +
      e(title(x)) +
      "</h3>" +
      (x.review || x.openOn || x.targetDate
        ? "<button data-do=remind>Adicionar ao calendário</button>"
        : "") +
      (blocked
        ? "<p>Envelope fechado · abre em " + e(br(x.openOn)) + "</p>"
        : (meta.length ? "<small>" + e(meta.join(" · ")) + "</small>" : "") +
          (text(x) ? "<p>" + e(text(x)) + "</p>" : "") +
          notes +
          (relations.length
            ? "<p>Vínculos · " + e(relations.join(", ")) + "</p>"
            : "") +
          (/^https?:\/\//i.test(x.url)
            ? '<a href="' +
              e(x.url) +
              '" target=_blank rel="noopener noreferrer">Abrir referência ↗</a>'
            : "") +
          (/^data:audio\/[a-z0-9.+-]+;base64,/i.test(x.voice)
            ? '<audio controls preload=none src="' + e(x.voice) + '"></audio>'
            : "") +
          (!document.body.classList.contains("discreet") ? photo(x) : "") +
          (x.type === "pessoa" || x.type === "capitulo"
            ? "<button data-do=related>" +
              (x.type === "pessoa" ? "Nossa história" : "Ver capítulo") +
              "</button>"
            : "") +
          (x.type === "carta" && !x.read
            ? "<button data-do=read>Marcar como lida</button>"
            : "") +
          (tools
            ? "<details><summary>Opções</summary><button data-do=edit>Editar</button><button data-do=trash>Mover para a lixeira</button></details>"
            : "")) +
      "</div></article>"
    );
  };
  queueMicrotask(() => {
    const $ = (id) => document.getElementById(id),
      f = $("storyFilters");
    if (!f) return;
    const els = f.elements,
      list = $("lifeList"),
      next = $("lifeNext");
    let limit = 20,
      only = false;
    const draw = () => {
      const part = filtered.slice(0, limit);
      list.innerHTML =
        part.map(item).join("") ||
        "<p>Nenhum registro aqui. Guarde um momento ou ajuste os filtros.</p>";
      next.hidden = limit >= filtered.length;
      $("lifeCount").textContent =
        filtered.length === 1 ? "1 registro" : filtered.length + " registros";
    };
    function update() {
      releaseLife();
      delete $("lifeFilm").dataset.pending;
      $("lifeFilm").replaceChildren();
      const { q, from, to, type, person, chapter } = els;
      const fold = (s) =>
        s
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
      const phase = byId.get(chapter.value);
      filtered = valid.filter(
        (x) =>
          (!only || due.includes(x)) &&
          (!type.value || x.type === type.value) &&
          (!from.value || x.date >= from.value) &&
          (!to.value || x.date <= to.value) &&
          (!person.value ||
            [x.id, x.person, x.parent].includes(person.value)) &&
          (!phase ||
            x.chapter === phase.id ||
            x.id === phase.id ||
            (!x.chapter &&
              x.date >= phase.date &&
              x.date <= (phase.until || today))) &&
          (!q.value ||
            fold(
              [
                title(x),
                typeName(x),
                sealed(x, today) ? "" : text(x),
                x.topic,
                x.org,
                x.author,
                link(x, "person"),
              ].join(" "),
            ).includes(fold(q.value.trim()))),
      );
      limit = 20;
      draw();
    }
    f.onsubmit = (ev) => {
      ev.preventDefault();
      update();
    };
    f.oninput = (ev) => {
      const { period, from, to } = els;
      if (ev.target === period && period.value !== "manual") {
        const n = period.value;
        if (n.endsWith("y")) {
          const d = new Date(today);
          d.setUTCFullYear(d.getUTCFullYear() - parseInt(n));
          from.value = d.toISOString().slice(0, 10);
        } else from.value = +n ? shift(today, 1 - Number(n)) : "";
        to.value = "";
      } else if ([from, to].includes(ev.target)) period.value = "manual";
      update();
    };
    f.onreset = () => {
      only = false;
      $("onlyDue").setAttribute("aria-pressed", "false");
      queueMicrotask(update);
    };
    $("lifeAdd").onchange = (ev) => {
      const k = ev.target.value;
      ev.target.value = "";
      if (types.includes(k)) edit(ctx, k);
    };
    $("onlyDue").onclick = () => {
      only = !only;
      $("onlyDue").setAttribute("aria-pressed", String(only));
      update();
    };
    $("lifePDF").onclick = () => {
      limit = filtered.length;
      draw();
      window.print();
    };
    $("lifePatterns").ontoggle = (ev) => {
      if (ev.target.open)
        ev.target.querySelector("div").innerHTML =
          patterns(valid, today, e) + tree(valid, e);
    };
    $("lifePatterns").onclick = (ev) => {
      if (ev.target.dataset.who) {
        f.reset();
        els.person.value = ev.target.dataset.who;
        f.querySelector("details").open = true;
        $("lifePatterns").open = false;
        update();
      }
    };
    $("weekPanel").ontoggle = (ev) => {
      if (ev.target.open && !ev.target.querySelector("button"))
        ev.target.querySelector("div").innerHTML = calendar();
    };
    $("weekPanel").onclick = (ev) => {
      const d = ev.target.dataset.week;
      if (d) {
        f.reset();
        els.from.value = d;
        els.to.value = shift(d, 6);
        els.period.value = "manual";
        $("weekPanel").open = false;
        update();
      }
    };
    next.onclick = () => {
      limit += 20;
      draw();
    };
    list.onclick = async (ev) => {
      const op = ev.target.dataset.do;
      if (!op) return;
      const x = byId.get(ev.target.closest("article").dataset.id);
      if (op === "remind") reminder(x);
      if (op === "edit") edit(ctx, x.type, x);
      if (op === "related") {
        f.reset();
        els[x.type === "pessoa" ? "person" : "chapter"].value = x.id;
        f.querySelector("details").open = true;
        update();
        f.scrollIntoView();
      }
      try {
        if (op === "trash" && confirm("Mover este registro para a lixeira?"))
          await save({ ...x, trashed: today });
        if (op === "read") await save({ ...x, read: true });
      } catch (err) {
        alert(err.message);
      }
    };
    update();
  });
  return (
    "<div class=life>" +
    head +
    body +
    "<details><summary>Lixeira da história · " +
    trash.length +
    "</summary>" +
    trash
      .map(
        (x) =>
          "<p>" +
          e(title(x)) +
          "</p>" +
          a("Restaurar", () => save({ ...x, trashed: "" })) +
          a("Excluir definitivamente", () => {
            if (confirm("Excluir definitivamente este registro?"))
              return save(x, true);
          }),
      )
      .join("") +
    "</details></div>"
  );
}

function patterns(rows, today, e) {
  const now = shift(today, -29),
    previous = shift(today, -59);
  const bars = [
    ["Leitura", "leitura", "paginas", "pág."],
    ["Treinos", "treino", null, "sessões"],
    ["Diário", "diario", null, "textos"],
    ["Estilo", "vestir", null, "looks"],
  ]
    .map(([name, type, k, u]) => {
      const data = rows.filter(
        (x) =>
          x.type === type &&
          x.date >= previous &&
          x.date <= today &&
          (!k || +x[k] > 0),
      );
      if (!data.length) return "";
      const total = (items) =>
        items.length ? items.reduce((s, x) => s + (k ? +x[k] : 1), 0) : null;
      const a = total(data.filter((x) => x.date < now)),
        b = total(data.filter((x) => x.date >= now)),
        max = Math.max(a, b, 1);
      return (
        "<div class=lifeBar><b>" +
        name +
        "</b><span>" +
        (a ?? "—") +
        " → " +
        (b ?? "—") +
        " " +
        u +
        '</span><i style="width:' +
        (100 * a) / max +
        '%"></i><i style="width:' +
        (100 * b) / max +
        '%"></i></div>'
      );
    })
    .join("");
  const weekdays = [
    "domingo",
    "segunda",
    "terça",
    "quarta",
    "quinta",
    "sexta",
    "sábado",
  ];
  const train = rows.filter(
    (r) => r.type === "treino" && r.date >= now && r.date <= today,
  );
  const counts = weekdays.map(
      (_, i) => train.filter((x) => new Date(x.date).getUTCDay() === i).length,
    ),
    peak = Math.max(...counts);
  const mood = rows.filter(
    (x) => x.type === "diario" && x.humor && x.date >= now,
  );
  const positive = new Set(
    mood
      .filter((x) => ["Radiante", "Bem", "Tranquilo"].includes(x.humor))
      .map((x) => x.date),
  );
  const insights = [
    train.length >= 5 && counts.filter((x) => x === peak).length === 1
      ? "Mais treinos registrados na " +
        weekdays[counts.indexOf(peak)] +
        " · " +
        peak +
        " de " +
        train.length +
        "."
      : "",
    positive.size >= 5
      ? "Em " +
        new Set(train.filter((x) => positive.has(x.date)).map((x) => x.date))
          .size +
        " dos " +
        positive.size +
        " dias com humor positivo houve registro de treino. A coincidência não indica causa."
      : "",
  ];
  return (
    "<h3>Últimos 30 dias</h3><p>Os 30 dias anteriores aparecem em cinza. O traço indica falta de registros.</p>" +
    (bars || "<p>Ainda sem dados suficientes para comparar os períodos.</p>") +
    insights.map((t) => (t ? "<p>" + t + "</p>" : "")).join("")
  );
}
function tree(rows, e) {
  const people = rows.filter((x) => x.type === "pessoa");
  const topics = rows.filter((x) =>
    ["livro", "conhecimento", "estudo", "carreira"].includes(x.type),
  );
  const visited = new Set();
  const draw = (x, depth = 0) => {
    if (visited.has(x.id) || depth > 24) return "";
    visited.add(x.id);
    const children = people.filter((r) => r.parent === x.id);
    return (
      '<li><button data-who="' +
      e(x.id) +
      '">' +
      e(x.title) +
      "</button> " +
      e(x.relation) +
      (children.length
        ? "<ul>" + children.map((c) => draw(c, depth + 1)).join("") + "</ul>"
        : "") +
      "</li>"
    );
  };
  const all = people
    .filter((x) => !people.some((p) => p.id === x.parent))
    .concat(people)
    .map((x) => draw(x))
    .join("");
  const groups = new Map();
  for (const r of topics) {
    const key =
      r.topic ||
      r.tema ||
      r.org ||
      rows.find((x) => x.id === r.livro)?.title ||
      labels[r.type];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r.title || typeLabel(r));
  }
  function typeLabel(r) {
    return labels[r.type] || r.type;
  }
  return (
    "<h3>Pessoas e vínculos</h3><ul>" +
    all +
    "</ul>" +
    (all
      ? ""
      : "<p>Cadastre uma pessoa e escolha um familiar de referência para ligar os perfis.</p>") +
    "<h3>Conhecimento e projetos</h3>" +
    ([...groups]
      .map(
        ([k, items]) =>
          "<details><summary>" +
          e(k) +
          " · " +
          items.length +
          "</summary><ul>" +
          items.map((t) => "<li>" + e(t) + "</li>").join("") +
          "</ul></details>",
      )
      .join("") ||
      "<p>Adicione aprendizados ou livros para iniciar a árvore.</p>")
  );
}
function reminder(x) {
  const date = x.review || x.openOn || x.targetDate;
  if (!date) return;
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const value = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Symples//Evolution//PT",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@symples-evolution",
    "DTSTAMP:" + stamp,
    "DTSTART;VALUE=DATE:" + date.replaceAll("-", ""),
    "SUMMARY:Rever " + labels[x.type] + " no Symples Evolution",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT9H",
    "DESCRIPTION:Abrir Symples Evolution",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([value], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "Evolution.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

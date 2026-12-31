import { atlas, journal, syncDate } from "./atlas.js";
import { reading } from "./reading.js";
import { health } from "./health.js";
import { shop } from "./shop.js";
import { current, unlock, write } from "./vault.js";
const main = document.querySelector("main"),
  modal = document.querySelector("dialog"),
  intro = document.querySelector("#intro");
intro.onclick = () => intro.remove();
setTimeout(() => intro.remove(), 1900);
navigator.serviceWorker?.register("./sw.js").catch(console.warn);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const local = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString(),
  day = () => local().slice(0, 10),
  clock = () => local().slice(11, 16);
const brand =
  '<div class="brand"><img width="40" height="40" src="./icon.svg">Symples <b>Evolution</b></div>';
let state,
  view = "hoje",
  date = day(),
  period = 30,
  busy = false,
  timer;
const actions = [];
function action(label, fn, cls = "") {
  return (
    '<button type="button" class="' +
    esc(cls) +
    '" data-a="' +
    (actions.push(fn) - 1) +
    '">' +
    esc(label) +
    "</button>"
  );
}
document.onclick = async (e) => {
  const b = e.target.closest("[data-a]");
  if (b && !busy)
    try {
      await actions[b.dataset.a]();
    } catch (err) {
      alert(err.message);
    }
};
function reset() {
  clearTimeout(timer);
  if (state) timer = setTimeout(() => location.reload(), 900000);
}
for (const t of ["pointerdown", "keydown", "scroll"])
  addEventListener(t, reset);
const existing = await current().catch(() => undefined);
main.innerHTML =
  '<div class="gate">' +
  brand +
  "<small>ESPAÇO PESSOAL</small><h1>" +
  (existing ? "Boas-vindas de volta" : "Sua evolução começa aqui.") +
  '</h1><p>Seu diário, suas leituras e suas metas ficam criptografados neste navegador. Faça backups antes de trocar de aparelho ou limpar os dados.</p><form><label>Senha do cofre<input type=password minlength=10 required autocomplete="' +
  (existing ? "current" : "new") +
  '-password" placeholder="Mínimo de 10 caracteres"></label>' +
  (existing
    ? ""
    : "<label>Confirmar senha<input type=password required autocomplete=new-password></label><p>Guarde a senha. Não há recuperação.</p>") +
  "<button class=primary>" +
  (existing ? "Desbloquear" : "Criar cofre") +
  ' →</button><p role=alert></p><details><summary>Restaurar backup protegido</summary><p>Use a senha original nos campos acima e escolha o arquivo.</p><input type=file accept=".json"></details></form><a href="/">Voltar ao Hub Central</a></div>';
main.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  const f = e.target,
    [p, q] = f.querySelectorAll("[type=password]"),
    file = f.querySelector("[type=file]").files[0],
    err = f.querySelector("[role=alert]");
  if (q && q.value !== p.value) {
    err.textContent = "As senhas precisam ser iguais.";
    return;
  }
  if (
    file &&
    existing &&
    !confirm("Substituir todos os registros locais pelo backup?")
  )
    return;
  busy = true;
  try {
    if (!existing && (await current())) throw Error();
    state = await unlock(p.value, file && JSON.parse(await file.text()));
    reset();
    render();
  } catch {
    err.textContent =
      "Confira a senha, o backup e a permissão de armazenamento.";
  } finally {
    busy = false;
  }
};
async function save(item, deleting = false) {
  if (busy) throw Error("Aguarde a gravação anterior.");
  busy = true;
  try {
    const row = {
      ...item,
      id: item.id || crypto.randomUUID(),
      date: item.date || day(),
      time: item.time || clock(),
    };
    const rows = state.rows.filter((x) => x.id !== row.id);
    const event = deleting
      ? "Exclusão"
      : rows.length === state.rows.length
        ? "Criação"
        : "Edição";
    if (!deleting) rows.unshift(row);
    const next = {
      rows,
      history: [
        {
          event,
          title: row.title || row.type,
          when: new Date().toLocaleString("pt-BR"),
        },
        ...state.history,
      ].slice(0, 500),
    };
    await write(next);
    state = next;
    if (view === "hoje" && row.type === "diario" && !deleting) {
      date = row.date;
      syncDate(date, day());
    }
    modal.close();
    render();
  } finally {
    busy = false;
  }
}
function remove(x) {
  if (confirm("Excluir este registro do cofre?")) return save(x, true);
}
function photo(x) {
  return /^data:image\/jpeg;base64,/.test(x.photo)
    ? '<img class=photo loading=lazy alt="Foto do registro" src="' +
        esc(x.photo) +
        '">'
    : "";
}
async function resize(file) {
  const bitmap = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
function form(title, type, fields, old = {}, validate = () => null) {
  const list = [
    ...fields,
    ...[
      ["date", "Data", "date", true],
      ["time", "Horário", "time", true],
    ].filter(([k]) => !fields.some(([key]) => key === k)),
  ];
  modal.innerHTML =
    "<form><header><h2>" +
    esc(title) +
    "</h2><button type=button aria-label=Fechar>×</button></header>" +
    list
      .map(([key, label, k = "text", required]) => {
        const v =
            old[key] ??
            (key === "date" ? day() : key === "time" ? clock() : ""),
          req = required ? " required" : "";
        return (
          "<label>" +
          esc(label) +
          (required ? " *" : "") +
          (Array.isArray(k)
            ? "<select" +
              req +
              ">" +
              (!required && !k.some(([value]) => value === "")
                ? '<option value="">—</option>'
                : "") +
              k
                .map(
                  ([value, l]) =>
                    '<option value="' +
                    esc(value) +
                    '" ' +
                    (String(value) === String(v) ? "selected" : "") +
                    ">" +
                    esc(l) +
                    "</option>",
                )
                .join("") +
              "</select>"
            : k === "textarea"
              ? "<textarea" + req + ">" + esc(v) + "</textarea>"
              : k === "photo"
                ? '<input type=file accept="image/*">' + photo(old)
                : '<input type="' +
                  k +
                  '" step="any" value="' +
                  esc(v) +
                  '"' +
                  req +
                  ">") +
          "</label>"
        );
      })
      .join("") +
    "<footer><div role=alert></div><button class=primary>Salvar</button></footer></form>";
  modal.querySelector("button").onclick = () => modal.close();
  const picker = modal.querySelector("input[type=file]");
  if (picker)
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      try {
        const preview = await resize(file);
        picker.parentElement.querySelector("img")?.remove();
        picker.insertAdjacentHTML("afterend", photo({ photo: preview }));
      } catch {
        picker.value = "";
        alert("Não foi possível ler a imagem. Tente JPEG ou PNG.");
      }
    };
  modal.showModal();
  const f = modal.querySelector("form");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const row = { ...old, type },
      submit = f.querySelector("footer button");
    submit.disabled = true;
    try {
      const inputs = f.querySelectorAll("input,textarea,select");
      for (const [i, [key, label, k, required]] of list.entries()) {
        const el = inputs[i],
          v = el.value.trim();
        if (k === "photo") {
          if (el.files[0]) row[key] = await resize(el.files[0]);
          continue;
        }
        if (required && !v) throw Error("Preencha " + label);
        if (k === "url" && v && !/^https?:\/\//i.test(v))
          throw Error("Use um endereço HTTP ou HTTPS.");
        row[key] = k === "number" && v ? Number(v) : v;
      }
      const error = validate?.(row);
      if (error) throw Error(error);
      await save(row);
    } catch (err) {
      f.querySelector("[role=alert]").textContent = err.message;
      submit.disabled = false;
    }
  };
}
const groups = [
  [
    "Hoje",
    {
      hoje: "Linha do tempo",
      diario: "Diário",
      fotos: "Fotos",
      metas: "Metas",
      futuro: "Visão de futuro",
    },
  ],
  [
    "Saúde",
    {
      corpo: "Medidas",
      treino: "Treinos",
      alimentacao: "Alimentação",
      agua: "Água",
      sono: "Sono",
      rotinas: "Rotinas",
    },
  ],
  [
    "Estilo",
    {
      estetica: "Cuidados",
      referencias: "Inspirações",
      roupas: "Guarda-roupa",
      looks: "Looks",
    },
  ],
  [
    "Coleção",
    {
      desejos: "Desejos",
      produtos: "Produtos",
      links: "Links",
      financas: "Finanças",
    },
  ],
  [
    "Intelecto",
    { livros: "Livros", leitura: "Leitura", conhecimento: "Conhecimento" },
  ],
  [
    "Relatórios",
    {
      resumo: "Panorama",
      retrospectiva: "Retrospectiva",
      historico: "Histórico",
      backup: "Dados e backup",
    },
  ],
];
function go(v) {
  view = v;
  render();
  scrollTo(0, 0);
}
const jump = (v, label, cls) => action(label, () => go(v), cls);
const allLabels = Object.assign({}, ...groups.map((g) => g[1]));
function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = "evolution-" + day() + "-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function backup() {
  return (
    "<h1>Seus dados</h1><p>O cofre existe somente neste navegador. Guarde o arquivo protegido e a senha separadamente. Para recuperar os dados, bloqueie o cofre e escolha Restaurar backup.</p>" +
    action(
      "Salvar backup protegido",
      async () => download(JSON.stringify(await current()), "cofre.json"),
      "primary",
    ) +
    "<h2>Exportar sem proteção</h2><p>O JSON inclui as fotos. O CSV reúne os campos de texto e números.</p>" +
    ["JSON", "CSV"]
      .map((fmt) =>
        action("Exportar " + fmt, () => {
          if (
            !confirm(
              "Este arquivo ficará legível para qualquer pessoa que o abrir. Continuar?",
            )
          )
            return;
          const keys = [...new Set(state.rows.flatMap(Object.keys))].filter(
            (k) => k !== "photo",
          );
          const csv = (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"';
          download(
            fmt === "JSON"
              ? JSON.stringify(state)
              : "\ufeff" +
                  [keys, ...state.rows.map((r) => keys.map((k) => r[k]))]
                    .map((line) => line.map(csv).join(";"))
                    .join("\r\n"),
            "dados." + fmt.toLowerCase(),
          );
        }),
      )
      .join("")
  );
}
function home(rows) {
  if (view === "backup") return backup();
  if (view === "historico")
    return (
      "<h1>Últimas alterações</h1>" +
      state.history
        .map(
          (x) =>
            "<div class=row><small>" +
            esc(x.when) +
            "</small>" +
            esc(x.event) +
            " · " +
            esc(x.title) +
            "</div>",
        )
        .join("")
    );
  if (!["hoje", "resumo"].includes(view)) {
    const fields = [
      ["title", "Título", "text", true],
      ["notes", "Reflexão ou próximo passo", "textarea"],
      ["photo", "Imagem", "photo"],
    ];
    if (view === "metas")
      fields.splice(
        1,
        0,
        ["prazo", "Prazo", "date"],
        [
          "status",
          "Progresso",
          [
            ["Planejada", "Planejada"],
            ["Em curso", "Em curso"],
            ["Concluída", "Concluída"],
          ],
          true,
        ],
      );
    const open = (r) => form(allLabels[view], view, fields, r);
    return (
      "<h1>" +
      allLabels[view] +
      "</h1>" +
      action("+ Adicionar", () => open(), "primary") +
      "<div class=cards>" +
      rows
        .filter((x) => x.type === view)
        .map(
          (x) =>
            "<article class=card>" +
            photo(x) +
            "<small>" +
            esc(x.status || x.date) +
            " " +
            esc(x.prazo) +
            "</small><h2>" +
            esc(x.title) +
            "</h2><p>" +
            esc(x.notes) +
            "</p>" +
            action("Editar", () => open(x)) +
            action("Excluir", () => remove(x), "danger") +
            "</article>",
        )
        .join("") +
      "</div>"
    );
  }
  const report = view === "resumo",
    end = report ? day() : date;
  const days = Array.from({ length: report ? period : 1 }, (_, i) =>
    new Date(Date.parse(end) - 86400000 * i).toISOString().slice(0, 10),
  ).reverse();
  const items = rows.filter((x) => x.date >= days[0] && x.date <= end);
  const total = (type, k) =>
    items
      .filter((x) => x.type === type && x[k])
      .reduce((s, x) => s + Number(x[k]), 0) || "—";
  const counts = days.map((d) => items.filter((x) => x.date === d).length);
  const metrics = [
    ["Dias com registros", counts.filter(Boolean).length],
    ["Páginas lidas", total("leitura", "paginas")],
    ["Minutos de leitura", total("leitura", "minutos")],
    ["Água e bebidas · ml", total("agua", "ml")],
    ["Treinos", items.filter((x) => x.type === "treino").length || "—"],
  ];
  return (
    "<div class=hero><small>" +
    (report
      ? "RETROSPECTIVA  /  " + days[0] + " — " + end
      : "SEU DIA  /  " +
        new Date(end + "T12:00").toLocaleDateString("pt-BR", {
          day: "numeric",
          month: "long",
        })) +
    "</small><h1>" +
    (report ? "Seu ritmo" : "Meu dia") +
    "</h1><div class=actions>" +
    (report
      ? [7, 30, 365]
          .map((n) =>
            action(
              n + " dias",
              () => {
                period = n;
                render();
              },
              n === period ? "primary" : "",
            ),
          )
          .join("")
      : action(
          "+ 250 ml",
          () =>
            save({
              date,
              title: "Água · 250 ml",
              type: "agua",
              ml: 250,
              bebida: "Água",
            }),
          "primary",
        ) +
        jump("livros", "Minha biblioteca") +
        jump("treino", "Treinar") +
        jump("diario", "Escrever")) +
    "</div></div><div class=metrics>" +
    metrics
      .slice(report ? 0 : 1)
      .map(
        ([k, v]) =>
          "<div class=metric><small>" +
          k +
          "</small><strong>" +
          v +
          "</strong></div>",
      )
      .join("") +
    "</div>" +
    (report
      ? compare(items) +
        "<h2>Registros por dia</h2><div class=chart>" +
        counts
          .map(
            (n, i) =>
              '<i title="' +
              days[i] +
              " · " +
              n +
              '" style="height:' +
              (100 * n) / Math.max(...counts, 1) +
              '%"></i>',
          )
          .join("") +
        "</div><p>O traço indica ausência de dados. A contagem inclui planos e cadastros.</p>"
      : '<header><h2>Linha do tempo</h2><input type=date aria-label=Data value="' +
        date +
        '"></header>') +
    (items
      .map(
        (x) =>
          "<div class=row><small>" +
          esc(report ? x.date : x.time) +
          "</small><b>" +
          esc(x.title || x.type) +
          "</b>" +
          jump(
            {
              rotina: "rotinas",
              exercicio: "treino",
              alimento: "alimentacao",
              planoMeal: "alimentacao",
              receita: "alimentacao",
              limite: "financas",
              avaliacao: "produtos",
              preco: "produtos",
              vestir: "looks",
              livro: "livros",
              produto: "produtos",
              roupa: "roupas",
              compra: "financas",
              uso: "produtos",
              metaLeitura: "livros",
              ficha: "treino",
              metaAgua: "agua",
              link: "links",
              look: "looks",
              despesa: "financas",
            }[x.type] || (allLabels[x.type] ? x.type : "historico"),
            (allLabels[x.type] || x.type) + " ↗",
          ) +
          "</div>",
      )
      .join("") ||
      "<p>Nenhum registro neste período. Comece com um copo de água ou uma leitura.</p>")
  );
}
function render() {
  actions.length = 0;
  const [group, tabs] = groups.find((g) => g[1][view]);
  const rows = [...state.rows].sort((a, b) =>
    (b.date + b.time).localeCompare(a.date + a.time),
  );
  const ctx = {
    view,
    rows,
    today: day(),
    esc,
    action,
    form,
    remove,
    save,
    photo,
    go,
    money: (x) =>
      Number(x).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  };
  const content = ["fotos", "retrospectiva"].includes(view)
    ? ""
    : group === "Intelecto"
      ? reading(ctx)
      : group === "Saúde" || ["estetica", "referencias"].includes(view)
        ? health(ctx)
        : ["Estilo", "Coleção"].includes(group)
          ? shop(ctx)
          : home(rows);
  main.innerHTML =
    "<header>" +
    brand +
    '<div><a href="/">Hub Central</a>' +
    action("Bloquear", () => location.reload()) +
    "</div></header><nav>" +
    groups
      .map(([name, links]) =>
        jump(Object.keys(links)[0], name, name === group ? "active" : ""),
      )
      .join("") +
    "</nav><nav class=sub>" +
    Object.entries(tabs)
      .map(([v, label]) => jump(v, label, v === view ? "selected" : ""))
      .join("") +
    "</nav><section class=body>" +
    (view === "hoje"
      ? journal({
          ...ctx,
          date,
          pick: (d) => {
            date = d;
            syncDate(d, day());
            render();
          },
        })
      : atlas(ctx)) +
    content +
    "</section>";
  const input = main.querySelector("header input[type=date]");
  if (input)
    input.onchange = () => {
      if (input.value) {
        date = input.value;
        syncDate(date, day());
        render();
      }
    };
  main.querySelectorAll("nav").forEach((n) => {
    const b = n.querySelector(".active,.selected");
    n.scrollLeft = b.offsetLeft - n.offsetLeft - 50;
  });
}
function compare(items) {
  const byDay = new Map();
  for (const x of items) {
    if (!byDay.has(x.date)) byDay.set(x.date, {});
    const d = byDay.get(x.date);
    if (x.type === "treino") d.treino = true;
    if (x.type === "sono" && x.minutos) d.sono = (d.sono || 0) + x.minutos;
    if (x.type === "leitura" && x.minutos)
      d.leitura = (d.leitura || 0) + x.minutos;
    if (x.type === "alimentacao" && x.kcal !== "" && x.kcal != null)
      d.kcal =
        (d.kcal || 0) +
        (x.kcal * x.quantidade) / (x.base === "100 g" ? 100 : 1);
  }
  const days = [...byDay.values()];
  function avg(key, filter = () => true) {
    const known = days.filter((d) => filter(d) && Number.isFinite(d[key]));
    if (!known.length) return "—";
    return (
      (
        known.reduce((n, d) => n + d[key], 0) /
        known.length /
        (key === "sono" ? 60 : 1)
      ).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) +
      " · " +
      known.length +
      " d"
    );
  }
  const weights = items.filter((x) => x.type === "corpo" && x.peso > 0);
  const entries = [
    ["Sono em dias com treino (h)", avg("sono", (d) => d.treino)],
    ["Sono sem treino registrado (h)", avg("sono", (d) => !d.treino)],
    ["Leitura por dia com duração (min)", avg("leitura")],
    ["Energia registrada por dia (kcal)", avg("kcal")],
    [
      "Peso inicial → final (kg)",
      weights.length > 1
        ? Number(weights.at(-1).peso) + " → " + Number(weights[0].peso)
        : "—",
    ],
  ];
  return (
    "<h2>Hábitos e corpo</h2><p>Médias dos dias com dados e número de dias usados. Registros parciais podem alterar as médias. A comparação usa a data informada e não indica causa.</p>" +
    entries
      .map(
        ([label, value]) =>
          "<div class=row>" + label + "<b>" + value + "</b></div>",
      )
      .join("")
  );
}

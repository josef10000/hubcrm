const number = (x) => (Number.isFinite(+x) && +x > 0 ? +x : 0);
const sum = (items, field) =>
  items.reduce((n, item) => n + number(item[field]), 0);
const options = (...vals) => vals.map((v) => [v, v]);
const formatDate = (date) =>
  String(date || "")
    .split("-")
    .reverse()
    .join("/");
const byRecent = (a, b) =>
  String(b.date + b.time).localeCompare(String(a.date + a.time));
const count = (n) => n.toLocaleString("pt-BR");
const positive = (v) => Number.isSafeInteger(+v) && +v > 0;
const duration = (minutes) =>
  minutes < 60
    ? minutes + " min"
    : Math.floor(minutes / 60) +
      " h " +
      (minutes % 60 ? (minutes % 60) + " min" : "");
const link = (url) => {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) &&
      !parsed.username &&
      !parsed.password
      ? parsed.href
      : "";
  } catch {
    return "";
  }
};

export function reading({
  view,
  rows,
  today,
  esc,
  action,
  form,
  remove,
  save,
  photo,
  go,
}) {
  const type = (key) => rows.filter((r) => r.type === key).sort(byRecent);
  const books = type("livro");
  const sessions = type("leitura");
  const notes = type("conhecimento");
  const month = today.slice(0, 7);
  const monthRows = (all) =>
    all.filter((r) => r.date?.startsWith(month) && r.date <= today);
  const current = monthRows(sessions);
  const goal = monthRows(type("metaLeitura"))[0];
  const bookName = (id) => books.find((b) => b.id === id)?.title;
  const choices = books.map((b) => [
    b.id,
    [b.title, b.autor].filter(Boolean).join(" · "),
  ]);
  const metric = (name, value) =>
    '<div class="metric"><span class="muted">' +
    esc(name) +
    '</span><strong style="display:block">' +
    esc(String(value)) +
    "</strong></div>";
  const muted = (label) => '<p class="muted">' + esc(label) + "</p>";
  const tag = (label) => '<span class="tag">' + esc(label) + "</span>";
  const heading = (label) => "<h2>" + esc(label) + "</h2>";
  const actions = (...buttons) =>
    '<div class="actions">' + buttons.join("") + "</div>";
  const row = (content, buttons = "") =>
    '<div class="row"><div style="min-width:0;overflow-wrap:anywhere">' +
    content +
    "</div>" +
    buttons +
    "</div>";
  const bar = (n, max, name) =>
    '<progress style="width:100%;accent-color:var(--accent,#7be6b1)" value="' +
    Math.min(n, max) +
    '" max="' +
    max +
    '" aria-label="' +
    esc(name) +
    '"></progress>';
  const editBook = (b) =>
    form(
      b ? "Editar livro" : "Novo livro",
      "livro",
      [
        ["title", "Título", "text", true],
        ["autor", "Autor"],
        ["tema", "Tema ou gênero"],
        ["total", "Total de páginas", "number"],
        [
          "estado",
          "Situação",
          options("Quero ler", "Lendo", "Pausado", "Concluído"),
        ],
        ["url", "Link do livro", "url"],
        ["photo", "Capa", "photo"],
        ["motivo", "O que quero aprender", "textarea"],
      ],
      b,
      (entry) => {
        if (entry.total && !positive(entry.total))
          return "Informe um total inteiro de páginas.";
        if (entry.url && !link(entry.url))
          return "Use um endereço HTTP ou HTTPS válido.";
        return null;
      },
    );
  const log = (s, b) =>
    form(
      s ? "Editar sessão" : "Registrar leitura",
      "leitura",
      [
        ["livro", "Livro", b ? [[b.id, b.title]] : choices, true],
        ["paginas", "Páginas lidas nesta sessão", "number"],
        ["minutos", "Minutos de leitura", "number"],
        ["ideia", "O que aprendi hoje", "textarea"],
      ],
      s,
      (entry) => {
        const name = bookName(entry.livro);
        if (!name) return "Escolha um livro da biblioteca.";
        if (entry.date > today) return "Escolha um dia que já ocorreu.";
        if (!positive(entry.paginas) && !positive(entry.minutos))
          return "Registre páginas ou minutos.";
        if (
          (entry.paginas && !positive(entry.paginas)) ||
          (entry.minutos && (!positive(entry.minutos) || +entry.minutos > 1440))
        )
          return "Informe valores inteiros positivos e até 1.440 minutos.";
        entry.title = name;
        return null;
      },
    );
  const editGoal = () =>
    form(
      "Meta de leitura deste mês",
      "metaLeitura",
      [
        ["paginas", "Páginas no mês", "number"],
        ["minutos", "Minutos no mês", "number"],
      ],
      goal,
      (e) => {
        if (!positive(e.paginas) && !positive(e.minutos))
          return "Escolha uma meta de páginas ou minutos.";
        if ([e.paginas, e.minutos].some((x) => x && !positive(x)))
          return "Use quantidades inteiras positivas.";
        if (!e.date?.startsWith(month) || e.date > today)
          return "Use uma data deste mês até hoje.";
        e.title = "Meta de leitura · " + month;
        return null;
      },
    );
  const note = (n, b) =>
    form(
      n ? "Editar conteúdo" : "Novo conteúdo",
      "conhecimento",
      [
        ["title", "Título", "text", true],
        [
          "categoria",
          "Categoria",
          options(
            "Aprendizado",
            "Citação",
            "Artigo",
            "Vídeo",
            "Curso",
            "Podcast",
            "Outro",
          ),
        ],
        [
          "livro",
          "Livro relacionado",
          b ? [[b.id, b.title]] : [["", "Sem livro"], ...choices],
        ],
        ["tema", "Assunto ou etiquetas"],
        ["fonte", "Autor, capítulo ou página"],
        ["url", "Link da referência", "url"],
        ["texto", "Anotação, resumo ou trecho", "textarea"],
        ["aplicar", "Como aplicar na prática", "textarea"],
        [
          "estado",
          "Progresso",
          options("Salvo", "Em estudo", "Estudado", "Aplicado"),
        ],
        ["revisao", "Próxima revisão", "date"],
      ],
      n,
      (e) => {
        if (e.url && !link(e.url)) return "Use um link HTTP ou HTTPS válido.";
        if (e.livro && !bookName(e.livro)) return "Escolha um livro existente.";
        return null;
      },
    );
  const nav = actions(
    ...[
      ["livros", "Biblioteca"],
      ["leitura", "Sessões"],
      ["conhecimento", "Conhecimento"],
    ]
      .filter(([id]) => id !== view)
      .map(([id, label]) => action(label, () => go(id))),
  );
  const inMonth = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(today + "T12:00:00"));
  const progress = ["paginas", "minutos"]
    .filter((k) => number(goal?.[k]))
    .map((k) => {
      const target = number(goal[k]),
        done = sum(current, k);
      const label =
        count(done) +
        " de " +
        count(target) +
        (k === "paginas" ? " páginas" : " minutos");
      return muted(label) + bar(done, target, label);
    })
    .join("");
  const stats =
    heading("Leitura em " + inMonth) +
    '<div class="metrics">' +
    metric(
      "Páginas",
      current.some((x) => number(x.paginas))
        ? count(sum(current, "paginas"))
        : "—",
    ) +
    metric(
      "Tempo",
      current.some((x) => number(x.minutos))
        ? duration(sum(current, "minutos"))
        : "—",
    ) +
    metric("Dias de leitura", new Set(current.map((x) => x.date)).size) +
    metric("Livros com sessões", new Set(current.map((x) => x.livro)).size) +
    "</div>" +
    progress +
    actions(
      action(goal ? "Editar meta" : "Definir meta mensal", editGoal),
      goal ? action("Excluir meta", () => remove(goal), "danger") : "",
    );
  if (view === "leitura") {
    const start = books.length
      ? action("Registrar leitura", () => log(), "primary")
      : action("Cadastrar primeiro livro", () => editBook(), "primary");
    const monthly = [...new Set(sessions.map((s) => s.date.slice(0, 7)))]
      .slice(0, 12)
      .map((m) => {
        const list = sessions.filter((s) => s.date.startsWith(m));
        return row(
          "<strong>" + esc(m.split("-").reverse().join("/")) + "</strong>",
          esc(
            [
              list.length === 1 ? "1 sessão" : list.length + " sessões",
              sum(list, "paginas")
                ? count(sum(list, "paginas")) + " págs."
                : "",
              sum(list, "minutos") ? duration(sum(list, "minutos")) : "",
            ]
              .filter(Boolean)
              .join(" · "),
          ),
        );
      })
      .join("");
    return (
      nav +
      stats +
      heading("Diário de leitura") +
      actions(start) +
      sessions
        .map((s) =>
          row(
            "<strong>" +
              esc(bookName(s.livro) || s.title) +
              "</strong>" +
              muted(
                [
                  formatDate(s.date),
                  s.time,
                  s.paginas ? count(number(s.paginas)) + " págs." : "",
                  s.minutos ? duration(number(s.minutos)) : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
              ) +
              (s.ideia ? "<p>" + esc(s.ideia) + "</p>" : ""),
            actions(
              action("Editar", () => log(s)),
              action("Excluir", () => remove(s), "danger"),
            ),
          ),
        )
        .join("") +
      (monthly
        ? heading("Últimos meses registrados") + monthly
        : muted(
            "Registre a primeira sessão para acompanhar o ritmo da sua leitura.",
          ))
    );
  }
  if (view === "conhecimento") {
    const due = (n) => n.revisao && n.revisao <= today;
    const ordered = [...notes.filter(due), ...notes.filter((n) => !due(n))];
    const topics = new Map();
    for (const n of notes)
      if (n.tema) topics.set(n.tema, (topics.get(n.tema) || 0) + 1);
    return (
      nav +
      '<div class="metrics">' +
      metric("Em revisão", notes.filter(due).length) +
      metric("Aplicados", notes.filter((n) => n.estado === "Aplicado").length) +
      metric("Novos neste mês", monthRows(notes).length) +
      "</div>" +
      actions(action("Guardar conteúdo", () => note(), "primary")) +
      (topics.size
        ? muted(
            [...topics]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map(([t, n]) => t + " · " + n)
              .join("   /   "),
          )
        : "") +
      (ordered.length
        ? ordered
            .map((n) =>
              row(
                tag(n.categoria) +
                  " " +
                  tag(n.estado) +
                  "<h3>" +
                  esc(n.title) +
                  "</h3>" +
                  muted(
                    [bookName(n.livro), n.fonte, n.tema]
                      .filter(Boolean)
                      .join(" · "),
                  ) +
                  (n.revisao
                    ? muted(
                        (due(n) ? "Revisar agora · " : "Revisão · ") +
                          formatDate(n.revisao),
                      )
                    : "") +
                  (n.texto ? "<p>" + esc(n.texto) + "</p>" : "") +
                  (n.aplicar ? muted("Na prática · " + n.aplicar) : "") +
                  (link(n.url)
                    ? '<a target="_blank" rel="noopener noreferrer" href="' +
                      esc(link(n.url)) +
                      '">Abrir referência ↗</a>'
                    : ""),
                actions(
                  due(n)
                    ? action("Revisado · rever em 7 dias", () => {
                        const d = new Date(today + "T00:00:00Z");
                        d.setUTCDate(d.getUTCDate() + 7);
                        return save({
                          ...n,
                          revisao: d.toISOString().slice(0, 10),
                          ultimaRevisao: today,
                          estado:
                            n.estado === "Aplicado" ? "Aplicado" : "Estudado",
                        });
                      })
                    : "",
                  action("Editar", () => note(n)),
                  action("Excluir", () => remove(n), "danger"),
                ),
              ),
            )
            .join("")
        : muted(
            "Guarde uma ideia de um livro, artigo ou vídeo e escolha quando revisá-la.",
          ))
    );
  }
  return (
    nav +
    stats +
    heading("Minha estante") +
    actions(
      action("Adicionar livro", () => editBook(), "primary"),
      books.length ? action("Registrar leitura", () => log()) : "",
    ) +
    (books.length
      ? '<div class="cards">' +
        books
          .map((b) => {
            const list = sessions.filter((s) => s.livro === b.id),
              linked = notes.filter((n) => n.livro === b.id).length;
            const pages = sum(list, "paginas"),
              mins = sum(list, "minutos"),
              total = number(b.total);
            const state =
              list.length && b.estado === "Quero ler" ? "Lendo" : b.estado;
            return (
              '<article class="card" style="overflow-wrap:anywhere">' +
              (b.photo ? photo(b) : "") +
              tag(state) +
              "<h3>" +
              esc(b.title) +
              "</h3>" +
              muted([b.autor, b.tema].filter(Boolean).join(" · ")) +
              (b.motivo ? "<p>" + esc(b.motivo) + "</p>" : "") +
              (link(b.url)
                ? '<a target="_blank" rel="noopener noreferrer" href="' +
                  esc(link(b.url)) +
                  '">Abrir livro ↗</a>'
                : "") +
              muted(
                [
                  pages ? count(pages) + " págs. lidas" : "",
                  total ? count(total) + " págs. no livro" : "",
                  mins ? duration(mins) : "",
                  linked ? linked + (linked === 1 ? " nota" : " notas") : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
              ) +
              (total && pages ? bar(pages, total, "Páginas acumuladas") : "") +
              (list.length
                ? muted("Última sessão · " + formatDate(list[0].date))
                : "") +
              actions(
                action("Registrar leitura", () => log(undefined, b), "primary"),
                action("Anotar", () => note(undefined, b)),
                action("Editar", () => editBook(b)),
                list.length || linked
                  ? ""
                  : action("Excluir", () => remove(b), "danger"),
              ) +
              (list.length || linked
                ? muted(
                    "Para excluir, remova ou desvincule as sessões e notas deste livro.",
                  )
                : "") +
              "</article>"
            );
          })
          .join("") +
        "</div>"
      : muted(
          "Comece por um livro que deseja ler. Registre sessões, salve citações e acompanhe o que aplicou.",
        ))
  );
}

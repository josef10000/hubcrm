const shift = (d, n) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
const br = (d) => d.split("-").reverse().join("/");
let offset = 0,
  scope = "Tudo",
  selected = [],
  region = 6,
  mode = "Tudo";
export function journal({
  go,
  rows,
  action: a,
  form,
  photo,
  esc: e,
  today,
  date,
  pick,
  remove,
}) {
  const days = Array.from({ length: 14 }, (_, i) =>
    shift(today, i - 13 + offset),
  );
  const notes = rows.filter((x) => x.type === "diario");
  const counts = days.map(
    (d) => (mode === "Tudo" ? rows : notes).filter((x) => x.date === d).length,
  );
  const max = Math.max(2, ...counts);
  const points = counts.map((n, i) => [i * 70 + 35, 129 - (108 * n) / max]);
  const line = points
    .map(([x, y], i) =>
      i
        ? "C" +
          (x - 35) +
          " " +
          points[i - 1][1] +
          " " +
          (x - 35) +
          " " +
          y +
          " " +
          x +
          " " +
          y
        : "M" + x + " " + y,
    )
    .join(" ");
  const open = (x = { date }) =>
    form(
      "Meu diário",
      "diario",
      [
        ["title", "Título curto"],
        ["notes", "O que aconteceu neste dia?", "textarea", true],
        [
          "humor",
          "Como me senti?",
          ["Radiante", "Bem", "Tranquilo", "Cansado", "Triste", "Ansioso"].map(
            (t) => [t, t],
          ),
        ],
        ["photo", "Uma lembrança", "photo"],
      ],
      x,
      (r) => {
        r.title ||= "Diário · " + br(r.date);
      },
    );
  const move = (n) => {
    offset = Math.min(0, offset + n);
    pick(shift(today, offset));
  };
  const todayNotes = notes.filter((x) => x.date === date);
  return (
    '<section class="journal"><header><div><small>MEU DIÁRIO &nbsp; / &nbsp; ' +
    br(date) +
    "</small><h2>" +
    (date === today ? "Como foi seu dia?" : "Memórias deste dia") +
    "</h2></div>" +
    a("Escrever neste dia", () => open(), "primary") +
    a("Álbum pessoal", () => go("fotos")) +
    "</header>" +
    '<div class="controls">' +
    a("← 14 dias", () => move(-14)) +
    a("Voltar a hoje", () => move(0)) +
    (offset ? a("14 dias →", () => move(14)) : "") +
    a(mode === "Tudo" ? "Só diário" : "Todos os registros", () => {
      mode = mode === "Tudo" ? "Diário" : "Tudo";
      pick(date);
    }) +
    "</div>" +
    "<p>" +
    (mode === "Tudo" ? "Registros por dia" : "Textos por dia") +
    " · " +
    br(days[0]) +
    " — " +
    br(days.at(-1)) +
    '</p><div class="spark"><svg viewBox="0 0 980 145" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#82edd1" stop-opacity=".42"/><stop offset="1" stop-color="#82edd1" stop-opacity="0"/></linearGradient></defs><path fill="url(#mist)" d="' +
    line +
    ' L945 145H35Z"/><path d="' +
    line +
    '" fill="none" stroke="#93efca" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>' +
    days
      .map(
        (d, i) =>
          '<div style="--top:' +
          (points[i][1] / 145) * 100 +
          '%" class="' +
          (date === d ? "chosen" : counts[i] ? "" : "quiet") +
          '"><span>' +
          (counts[i] || "") +
          "</span>" +
          a(d.slice(-2), () => pick(d)) +
          "</div>",
      )
      .join("") +
    "</div>" +
    todayNotes
      .map(
        (x) =>
          '<article class="memory">' +
          photo(x) +
          "<small>" +
          e(x.time) +
          " · " +
          e(x.humor || "Diário") +
          "</small><h2>" +
          e(x.title) +
          "</h2><p>" +
          e(x.notes) +
          "</p>" +
          a("Editar texto", () => open(x)) +
          a("Excluir", () => remove(x), "danger") +
          "</article>",
      )
      .join("") +
    "</section>"
  );
}
export function syncDate(d, today) {
  const diff = (Date.parse(d) - Date.parse(today)) / 86400000;
  if (diff < offset - 13 || diff > offset) offset = Math.min(0, diff);
}
export function atlas({
  rows,
  view,
  action: a,
  go,
  esc: e,
  photo,
  form,
  remove,
  today,
}) {
  const all = (t) => rows.filter((x) => x.type === t);
  const section = (tag, title, body) =>
    '<section class="feature"><small>' +
    tag +
    "</small><h1>" +
    title +
    "</h1>" +
    body +
    "</section>";
  const refresh = () => go(view);
  if (view === "retrospectiva")
    return retrospective(rows, a, go, e, photo, today);
  if (view === "fotos") {
    const pics = rows.filter((x) => x.photo);
    const tag = photoTag;
    if (!pics.some((x) => tag(x) === scope)) scope = "Tudo";
    const open = (x) =>
      form(
        "Foto pessoal",
        "galeria",
        [
          ["title", "Legenda", "text", true],
          ["photo", "Imagem", "photo"],
          [
            "area",
            "Álbum",
            [
              "Pessoais",
              "Corpo",
              "Produtos",
              "Roupas",
              "Cuidados",
              "Refeições",
              "Livros",
              "Inspirações",
            ].map((t) => [t, t]),
          ],
          ["zona", "Região ou tema (ex. rosto, costas, postura)"],
          [
            "pose",
            "Enquadramento",
            ["Frente", "Perfil", "Costas", "Detalhe"].map((t) => [t, t]),
          ],
          [
            "produtoId",
            "Produto usado",
            all("produto").map((p) => [p.id, p.title]),
          ],
          ["mudanca", "O que mudou desde a última foto?", "textarea"],
          ["notes", "Memória", "textarea"],
        ],
        x || { area: "Pessoais" },
        (r) => (!r.photo ? "Escolha uma imagem." : null),
      );
    const pair = selected
      .map((id) => pics.find((x) => x.id === id))
      .filter(Boolean)
      .reverse();
    const show = (x) =>
      "<figure>" +
      photo(x) +
      "<figcaption>" +
      e(x.title) +
      " · " +
      br(x.date) +
      "<p>" +
      details(x, rows, e) +
      "</p>" +
      e(x.mudanca || x.notes) +
      "</figcaption></figure>";
    return (
      section(
        "ARQUIVO PRIVADO",
        "Álbum pessoal",
        a(
          "Adicionar foto",
          () => {
            scope = "Tudo";
            open();
          },
          "primary",
        ) +
          a("Ver retrospectiva", () => go("retrospectiva")) +
          "<p>Selecione duas fotos para comparar. As imagens dos outros módulos aparecem aqui automaticamente.</p>",
      ) +
      "<div class=actions>" +
      [...new Set(["Tudo", ...pics.map(tag)])]
        .map((t) =>
          a(
            t,
            () => {
              scope = t;
              refresh();
            },
            t === scope ? "selected" : "",
          ),
        )
        .join("") +
      "</div>" +
      (pair.length === 2
        ? "<div class=pair>" +
          pair
            .sort((x, y) => x.date.localeCompare(y.date))
            .map(show)
            .join("") +
          "</div>" +
          a("Limpar comparação", () => {
            selected = [];
            refresh();
          })
        : "") +
      '<div class="cards album">' +
      pics
        .filter((x) => scope === "Tudo" || scope === tag(x))
        .map(
          (x) =>
            "<article>" +
            show(x) +
            a(selected.includes(x.id) ? "Desmarcar" : "Comparar", () => {
              selected = selected.includes(x.id)
                ? selected.filter((id) => id !== x.id)
                : [x.id, ...selected].slice(0, 2);
              refresh();
            }) +
            (x.type === "galeria"
              ? a("Editar", () => open(x)) +
                a("Excluir", () => remove(x), "danger")
              : "") +
            "</article>",
        )
        .join("") +
      "</div>"
    );
  }
  if (view === "corpo") {
    const names = [
      "Pescoço",
      "Ombros",
      "Peito",
      "Cintura",
      "Abdômen",
      "Quadril",
      "Braço esquerdo",
      "Braço direito",
      "Antebraço esquerdo",
      "Antebraço direito",
      "Coxa esquerda",
      "Coxa direita",
      "Panturrilha esquerda",
      "Panturrilha direita",
    ];
    const positions = [
      [100, 48],
      [128, 59],
      [100, 80],
      [100, 115],
      [100, 133],
      [100, 151],
      [144, 90],
      [56, 90],
      [155, 130],
      [45, 130],
      [120, 192],
      [80, 192],
      [121, 259],
      [79, 259],
    ];
    const key = "med" + region,
      values = all("corpo").filter((x) => x[key] > 0);
    return (
      '<section class="anatomy"><svg viewBox="0 0 200 325" role="img" aria-label="Localização da medida"><g fill="#85daca22" stroke="#81cbb8" stroke-width="1.4"><ellipse cx="100" cy="25" rx="16" ry="21"/><path d="M90 42L88 50 63 56Q50 59 49 91L32 158 42 169 65 101 71 86 78 115 69 155 71 204 74 225 70 250 77 296 68 309 87 309 92 248 91 223 100 168 109 223 108 248 113 309 132 309 123 296 130 250 126 225 129 204 131 155 122 115 129 86 135 101 158 169 168 158 151 91Q150 59 137 56L112 50 110 42"/><path fill="none" d="M70 84Q85 93 100 87Q115 93 130 84M100 62V144M71 144L100 164 129 144"/></g>' +
      positions
        .map(
          ([x, y], i) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="' +
            (region === i + 3 ? 7 : 2.6) +
            '" fill="' +
            (region === i + 3 ? "#e0ff86" : "#6caa9d") +
            '"/>',
        )
        .join("") +
      "</svg><div><small>MAPA CORPORAL</small><h2>" +
      names[region - 3] +
      "</h2><p>" +
      (values.length
        ? values[0][key] +
          " cm · " +
          br(values[0].date) +
          (values.length > 1
            ? " · Variação de " +
              Number((values[0][key] - values[1][key]).toFixed(2)) +
              " cm"
            : "")
        : "Sem medida registrada") +
      "</p><div class=controls>" +
      names
        .map((n, i) =>
          a(
            n,
            () => {
              region = i + 3;
              refresh();
            },
            region === i + 3 ? "selected" : "",
          ),
        )
        .join("") +
      "</div>" +
      a(
        "Medir agora",
        () =>
          form(
            names[region - 3],
            "corpo",
            [
              [key, "Centímetros", "number", true],
              ["photo", "Foto", "photo"],
            ],
            {},
            (r) => {
              r.title = names[region - 3] + " · " + r[key] + " cm";
              return r[key] > 0 ? null : "Informe uma medida positiva.";
            },
          ),
        "primary",
      ) +
      "</div></section>"
    );
  }

  if (["livros", "leitura", "conhecimento"].includes(view)) {
    const sessions = all("leitura").filter(
      (x) => x.date.slice(0, 7) === today.slice(0, 7) && x.date <= today,
    );
    const goal = all("metaLeitura").find(
      (x) => x.date.slice(0, 7) === today.slice(0, 7) && x.date <= today,
    );
    const left =
      new Date(+today.slice(0, 4), +today.slice(5, 7), 0).getDate() -
      Number(today.slice(-2)) +
      1;
    const rings = ["paginas", "minutos"]
      .filter((k) => goal?.[k] > 0)
      .map((k) => {
        const total = sessions.reduce((s, x) => s + Number(x[k] || 0), 0),
          ratio = total / goal[k],
          unit = k === "paginas" ? "páginas" : "minutos";
        return (
          '<div class=pace><b style="--arc:' +
          Math.min(100, ratio * 100) +
          '%">' +
          Math.floor(ratio * 100) +
          "%</b><div>" +
          total +
          " de " +
          goal[k] +
          " " +
          unit +
          "<br><small>" +
          (ratio >= 1
            ? "Meta atingida"
            : Math.ceil((goal[k] - total) / left) +
              " " +
              unit +
              " por dia até o fim do mês") +
          "</small></div></div>"
        );
      })
      .join("");
    return (
      section(
        "INTELECTO  /  " + today.slice(0, 7),
        view === "conhecimento" ? "Caderno de ideias" : "Ritmo de leitura",
        rings ||
          "<p>Defina uma meta mensal em páginas ou minutos para calcular o ritmo diário.</p>",
      ) +
      a(
        all("conhecimento").filter((x) => x.revisao && x.revisao <= today)
          .length + " revisões pendentes",
        () => go("conhecimento"),
      )
    );
  }
  if (view === "alimentacao") {
    const meals = all(view).filter((x) => x.date === today);
    return section(
      "NUTRIÇÃO",
      "À mesa",
      "<div class=meals>" +
        ["Café da manhã", "Almoço", "Lanche", "Jantar", "Ceia", "Outra"]
          .map(
            (t) =>
              "<div><small>" +
              t +
              "</small>" +
              (meals
                .filter((x) => x.meal === t)
                .map(
                  (x) =>
                    photo(x) + "<p>" + e(x.title) + " · " + e(x.time) + "</p>",
                )
                .join("") || "<p>—</p>") +
              "</div>",
          )
          .join("") +
        "</div>",
    );
  }
  if (view === "links") {
    const list = rows.filter(
      (x) =>
        ["produto", "roupa", "link"].includes(x.type) &&
        /^https?:\/\//i.test(x.url),
    );
    return (
      section(
        "CURADORIA",
        "Meus achados",
        "<p>Salve referências e transforme um link em peça ou produto.</p>",
      ) +
      "<div class=controls>" +
      [...new Set(list.map((x) => x.category || "Sem categoria"))]
        .map((c) =>
          a(c, () => {
            document
              .querySelectorAll(".bookmark")
              .forEach((x) => (x.hidden = x.dataset.cat !== c));
          }),
        )
        .join("") +
      a("Mostrar tudo", refresh) +
      "</div><div class=cards>" +
      list
        .map(
          (x) =>
            '<a class="bookmark card" data-cat="' +
            e(x.category || "Sem categoria") +
            '" target="_blank" rel="noopener noreferrer" href="' +
            e(x.url) +
            '">' +
            photo(x) +
            e(x.title) +
            " ↗<p>" +
            e(x.category || x.type) +
            "</p></a>",
        )
        .join("") +
      "</div>"
    );
  }
  return "";
}

function photoTag(x) {
  return (
    x.area ||
    {
      corpo: "Corpo",
      alimentacao: "Refeições",
      roupa: "Roupas",
      produto: "Produtos",
      diario: "Diário",
      livro: "Livros",
      referencias: "Inspirações",
      estetica: "Cuidados",
      galeria: "Pessoais",
    }[x.type] ||
    "Outras"
  );
}
const productName = (x, rows) =>
  rows.find((p) => p.type === "produto" && p.id === (x.produtoId || x.ref))
    ?.title;
const details = (x, rows, e) =>
  e(
    [photoTag(x), x.zona, x.pose, productName(x, rows)]
      .filter(Boolean)
      .join(" · "),
  );
let months = 3,
  year = null,
  focus = "";
function retrospective(rows, a, go, e, photo, today) {
  const now = new Date(today + "T00:00Z");
  const end = year ? year + "-12-31" : today;
  const begin = year
    ? year + "-01-01"
    : new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1),
      )
        .toISOString()
        .slice(0, 10);
  const data = rows
    .filter((r) => r.date >= begin && r.date <= end && r.date <= today)
    .reverse();
  const pics = data.filter((x) => x.photo);
  const filters = (x) =>
    [
      photoTag(x),
      x.zona && "Tema · " + x.zona.trim().toLocaleLowerCase("pt-BR"),
      productName(x, rows) && "Produto · " + productName(x, rows),
    ].filter(Boolean);
  const options = [...new Set(pics.flatMap(filters))];
  if (!options.includes(focus)) focus = "";
  const visible = pics.filter((x) => !focus || filters(x).includes(focus));
  const refresh = () => go("retrospectiva");
  const count = (set, type) => set.filter((x) => x.type === type).length;
  const pages = (set) =>
    set.reduce(
      (n, x) => n + (x.type === "leitura" ? Number(x.paginas || 0) : 0),
      0,
    );
  const summary = (set) =>
    [
      count(set, "diario") + " textos",
      count(set, "treino") + " treinos",
      pages(set) + " páginas lidas",
      count(set, "alimentacao") + " refeições",
    ].join(" · ");
  const show = (x) =>
    "<figure>" +
    photo(x) +
    "<figcaption><small>" +
    br(x.date) +
    " · " +
    details(x, rows, e) +
    "</small><h3>" +
    e(x.title) +
    "</h3><p>" +
    e([x.mudanca, x.notes].filter(Boolean).join("\n")) +
    "</p>" +
    summary(data.filter((r) => r.date === x.date)) +
    "</figcaption></figure>";
  const tracks = new Map();
  for (const x of visible) {
    const key = JSON.stringify([
      photoTag(x),
      x.zona?.trim().toLowerCase(),
      x.pose,
      x.produtoId || x.ref,
      x.type === "produto" ? x.id : null,
    ]);
    if (!tracks.has(key)) tracks.set(key, []);
    tracks.get(key).push(x);
  }
  const pairs = [...tracks.values()].filter(
    (t) => t.length > 1 && t[0].date !== t.at(-1).date,
  );
  const periods = [...new Set(data.map((x) => x.date.slice(0, 7)))];
  return (
    "<div class=feature><small>MEMÓRIAS · " +
    br(begin) +
    " — " +
    br(end > today ? today : end) +
    "</small><h1>Minha retrospectiva</h1><div class=actions>" +
    [3, 6, 12]
      .map((n) =>
        a(
          n + " meses",
          () => {
            months = n;
            year = null;
            refresh();
          },
          !year && n === months ? "selected" : "",
        ),
      )
      .join("") +
    [...new Set([today.slice(0, 4), ...rows.map((x) => x.date.slice(0, 4))])]
      .map((y) =>
        a(
          "Ano " + y,
          () => {
            year = y;
            refresh();
          },
          year === y ? "selected" : "",
        ),
      )
      .join("") +
    "</div><p>" +
    new Set(data.map((x) => x.date)).size +
    " dias com registros · " +
    pics.length +
    " fotos</p>" +
    summary(data) +
    "</div>" +
    "<h2>Minha evolução em imagens</h2><p>Escolha as fotos por álbum, tema ou produto. Os totais incluem todos os registros do período.</p><div class=controls>" +
    ["", ...options]
      .map((t) =>
        a(
          t || "Todas",
          () => {
            focus = t;
            refresh();
          },
          focus === t ? "selected" : "",
        ),
      )
      .join("") +
    "</div>" +
    (pairs.length
      ? pairs
          .map(
            (list) =>
              '<div class="pair story">' +
              show(list[0]) +
              show(list.at(-1)) +
              "</div>",
          )
          .join("")
      : "<p>Para ver o antes e depois, registre duas fotos com o mesmo álbum, tema, enquadramento e vínculo de produto.</p>") +
    a("Abrir álbum", () => go("fotos")) +
    periods
      .map((m) => {
        const set = data.filter((x) => x.date.startsWith(m));
        const weights = set.filter((x) => x.type === "corpo" && x.peso > 0);
        const shots = visible.filter((x) => x.date.startsWith(m));
        return (
          "<section class=chapter><h2>" +
          new Date(m + "-01T12:00").toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric",
          }) +
          "</h2><p>" +
          summary(set) +
          "</p>" +
          (weights.length > 1
            ? "<p>Peso registrado · " +
              Number(weights[0].peso) +
              " → " +
              Number(weights.at(-1).peso) +
              " kg</p>"
            : "") +
          '<div class="story film">' +
          shots.map(show).join("") +
          "</div>" +
          set
            .filter((x) => x.type === "diario" && !x.photo)
            .map(
              (x) =>
                "<details><summary>" +
                br(x.date) +
                " · " +
                e(x.title) +
                "</summary><p>" +
                e(x.notes) +
                "</p></details>",
            )
            .join("") +
          "</section>"
        );
      })
      .join("")
  );
}

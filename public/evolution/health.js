import { regions } from "./figure.js";
export function health(ctx) {
  const {
    view,
    rows,
    today,
    esc: e,
    action: a,
    form,
    save,
    remove,
    photo,
    money,
  } = ctx;
  const all = (t) =>
    rows
      .filter((x) => x.type === t)
      .sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const data = all(view),
    now = data.filter((x) => x.date === today);
  const n = (k, l, r = false) => [k, l, "number", r],
    opt = (k, l, s) => [k, l, s.split("|").map((v) => [v, v]), true];
  const title = (l) => ["title", l, "text", true],
    notes = ["notes", "Observações", "textarea"],
    img = ["photo", "Foto", "photo"],
    link = ["url", "Link", "url"];
  const sum = (r, f) => r.reduce((v, x) => v + (+f(x) || 0), 0),
    fmt = (x) => (+x).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const date = (d) => d.split("-").reverse().join("/"),
    section = (l, h) => `<section class="section"><h2>${l}</h2>${h}</section>`;
  const metrics = (m) =>
    '<div class="metrics">' +
    Object.entries(m)
      .map(
        ([k, v]) =>
          `<div class="metric"><small>${e(k)}</small><strong>${e(String(v))}</strong></div>`,
      )
      .join("") +
    "</div>";
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + "T12:00Z");
    d.setUTCDate(d.getUTCDate() + i - 6);
    return d.toISOString().slice(0, 10);
  });
  const week = (f) =>
    metrics(
      Object.fromEntries(
        days.map((d) => [
          date(d).slice(0, 5),
          f(data.filter((x) => x.date === d)),
        ]),
      ),
    );
  const choices = (t, label) => [
    "ref",
    label,
    [["", "Sem vínculo"], ...all(t).map((x) => [x.id, x.title])],
  ];
  function group(t, l, fields, validate, extra = () => "", subset = all(t)) {
    function check(x) {
      for (const [k, name, kind] of fields) {
        if (
          kind === "number" &&
          x[k] !== "" &&
          x[k] != null &&
          (!Number.isFinite(+x[k]) || +x[k] < 0)
        )
          return "Confira " + name;
        if (kind === "url" && x[k] && !/^https?:\/\//i.test(x[k]))
          return "Informe um link HTTP ou HTTPS.";
      }
      return validate?.(x) || null;
    }
    const item = (x) => {
      const details = fields
        .filter(
          ([k]) =>
            !["title", "photo", "url"].includes(k) && (x[k] || x[k] === 0),
        )
        .map(
          ([k, label, kind]) =>
            label +
            " · " +
            (Array.isArray(kind)
              ? kind.find((o) => o[0] === x[k])?.[1] || "Item removido"
              : x[k]),
        );
      const open = /^https?:\/\//i.test(x.url)
        ? `<a href="${e(x.url)}" target="_blank" rel="noopener noreferrer">Abrir link ↗</a>`
        : "";
      return `<article class="card" style="overflow-wrap:anywhere">${x.photo ? photo(x) : ""}<small class="muted">${e(date(x.date) + " " + x.time)}</small><h3>${e(x.title)}</h3>${extra(x)}${open}${details.length ? "<details><summary>Detalhes</summary>" + details.map((s) => "<p>" + e(s) + "</p>").join("") + "</details>" : ""}<div class="actions">${a("Editar", () => form(l, t, fields, x, check))}${a("Excluir", () => remove(x), "danger")}</div></article>`;
    };
    return section(
      l,
      a("+ " + l, () => form(l, t, fields, undefined, check), "primary") +
        '<div class="cards">' +
        subset.map(item).join("") +
        "</div>",
    );
  }
  const repeat = (x, label, t, fields, fn) => {
    const { id, date, time, type, ...defaults } = x;
    return a(label, () => form(label, t, fields, defaults, fn));
  };
  if (view === "agua") {
    const goal = +all("metaAgua").find((x) => x.date <= today)?.ml;
    const total = (r) => sum(r, (x) => x.ml);
    const validate = (x) => {
      x.title = (x.bebida || "Meta") + " · " + x.ml + " ml";
      return +x.ml > 0 ? null : "Informe um volume positivo.";
    };
    return (
      metrics({
        Hoje: total(now) + " ml",
        Meta: goal ? goal + " ml" : "Livre",
        Faltam: goal ? Math.max(0, goal - total(now)) + " ml" : "—",
      }) +
      '<div class="actions">' +
      [200, 300, 500]
        .map((ml) =>
          a("+ " + ml + " ml", () =>
            save({
              type: view,
              ml,
              bebida: "Água",
              title: "Água · " + ml + " ml",
            }),
          ),
        )
        .join("") +
      "</div>" +
      section("Últimos 7 dias · ml", week(total)) +
      group(
        view,
        "Bebida",
        [
          opt("bebida", "Tipo", "Água|Chá|Suco|Outro"),
          n("ml", "Volume (ml)", true),
        ],
        validate,
      ) +
      group("metaAgua", "Meta diária", [n("ml", "Meta (ml)", true)], validate)
    );
  }
  if (view === "corpo") {
    const fields = [
      "Peso (kg)",
      "Altura (cm)",
      "Gordura (%)",
      "Pescoço",
      "Ombro",
      "Peito",
      "Cintura",
      "Abdômen",
      "Quadril",
      ...["Braço", "Antebraço", "Coxa", "Panturrilha"].flatMap((v) => [
        v + " esquerdo",
        v + " direito",
      ]),
    ].map((l, i) =>
      n(i ? (i === 1 ? "altura" : "med" + i) : "peso", i < 3 ? l : l + " (cm)"),
    );
    const weights = data.filter((x) => +x.peso).reverse();
    const lo = Math.min(...weights.map((x) => +x.peso)),
      hi = Math.max(...weights.map((x) => +x.peso));
    const graph =
      weights.length > 1
        ? `<svg viewBox="0 0 400 84" role="img" aria-label="Histórico de peso em kg"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${weights.map((x, i) => [4 + (i * 392) / (weights.length - 1), 78 - ((x.peso - lo) * 72) / (hi - lo || 1)].join(",")).join(" ")}"/></svg>`
        : "";
    function compare(first, last) {
      const changes = {};
      for (const [k, l] of fields)
        if (
          first?.[k] !== "" &&
          last?.[k] !== "" &&
          Number.isFinite(last?.[k] - first?.[k])
        )
          changes[l] =
            fmt(last[k]) +
            " (" +
            (last[k] > first[k] ? "+" : "") +
            fmt(last[k] - first[k]) +
            ")";
      return metrics(changes);
    }
    return (
      (weights.length
        ? section(
            "Peso · kg",
            graph +
              (weights.length > 1
                ? e(date(weights[0].date) + " → " + date(weights.at(-1).date)) +
                  compare(weights[0], weights.at(-1))
                : fmt(weights[0].peso) + " kg · " + date(weights[0].date)),
          )
        : "") +
      group(
        view,
        "Avaliação",
        [
          ...fields,
          ["metodo", "Método de avaliação"],
          opt("pose", "Foto", "Frente|Perfil|Costas"),
          img,
          notes,
        ],
        (x) => {
          x.title = x.peso
            ? x.peso + " kg"
            : x.region && +x[x.region] > 0
              ? regions.find(([k]) => k === x.region)?.[1] +
                " · " +
                x[x.region] +
                " cm"
              : x.pose;
          if (+x.med2 > 100 || (!x.photo && !fields.some(([k]) => +x[k] > 0)))
            return "Confira as medidas ou adicione uma foto.";
        },
      )
    );
  }
  if (view === "sono") {
    const hours = (r) => fmt(sum(r, (x) => x.minutos) / 60) + " h";
    return (
      metrics({
        Hoje: hours(now),
        "Últimos 7 dias": hours(data.filter((x) => days.includes(x.date))),
      }) +
      week(hours) +
      group(
        view,
        "Sono",
        [
          opt("modo", "Período", "Noite|Cochilo"),
          ["inicio", "Dormiu às", "time", true],
          ["fim", "Acordou às", "time", true],
          n("pausa", "Minutos acordado"),
          n("vezes", "Interrupções"),
          opt("qualidade", "Recuperação", "Boa|Regular|Ruim"),
          ["humor", "Humor"],
          ["estresse", "Estresse"],
          notes,
        ],
        (x) => {
          const m = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
          x.minutos =
            ((m(x.fim) - m(x.inicio) + 1440) % 1440) - (+x.pausa || 0);
          x.title = x.modo + " · " + hours([x]);
          if (!(x.minutos > 0)) return "Confira os horários e interrupções.";
        },
      )
    );
  }
  if (view === "treino") {
    const f = [
      title("Exercício"),
      ["region", "Região do corpo", regions],
      choices("exercicio", "Biblioteca"),
      opt("modo", "Tipo", "Força|Cardio|Mobilidade"),
      n("series", "Séries"),
      n("reps", "Repetições por série"),
      n("kg", "Carga (kg)"),
      n("descanso", "Descanso (s)"),
      n("minutos", "Duração (min)"),
      n("km", "Distância (km)"),
      n("esforco", "Esforço de 0 a 10"),
      notes,
    ];
    const volume = (x) => x.series * x.reps * x.kg;
    function validate(x) {
      if (
        +x.esforco > 10 ||
        f.some(([k, , kind]) => kind === "number" && +x[k] < 0)
      )
        return "Confira os valores e a escala de esforço.";
      x.volume = volume(x) || 0;
    }
    return (
      metrics({
        "Volume hoje": fmt(sum(now, volume)) + " kg",
        "Tempo hoje": sum(now, (x) => x.minutos) + " min",
        "Distância hoje": fmt(sum(now, (x) => x.km)) + " km",
      }) +
      group(
        view,
        "Treino",
        f,
        validate,
        (x) =>
          (+x.kg && data.every((y) => y.title !== x.title || !(+y.kg > +x.kg))
            ? "<p>Maior carga · " + fmt(x.kg) + " kg</p>"
            : "") + repeat(x, "Repetir", view, f, validate),
      ) +
      group(
        "ficha",
        "Ficha de treino",
        [...f, ["plano", "Plano ou dia"]],
        validate,
        (x) => repeat(x, "Registrar treino", view, f, validate),
      ) +
      group("exercicio", "Exercício", [
        title("Nome"),
        ["grupo", "Grupo muscular"],
        ["equip", "Equipamentos"],
        ["alternativas", "Alternativas"],
        link,
        notes,
      ])
    );
  }
  if (view === "alimentacao") {
    const nutrients = {
      kcal: "kcal",
      proteina: "Proteína (g)",
      carbo: "Carboidrato (g)",
      gordura: "Gordura (g)",
      fibra: "Fibra (g)",
      sodio: "Sódio (mg)",
    };
    const food = [
      title("Alimento"),
      opt("base", "Valores por", "100 g|Porção"),
      ...Object.entries(nutrients).map(([k, l]) => n(k, l)),
      notes,
    ];
    const f = [
      ...food,
      opt("meal", "Refeição", "Café da manhã|Almoço|Lanche|Jantar|Ceia|Outra"),
      n("quantidade", "Quantidade em gramas ou porções", true),
      img,
    ];
    const validate = (x) => {
      if (!(x.quantidade > 0) || Object.keys(nutrients).some((k) => +x[k] < 0))
        return "Confira a quantidade e os nutrientes.";
    };
    const total = (r) =>
      metrics(
        Object.fromEntries(
          Object.entries(nutrients).map(([k, l]) => {
            const known = r.filter((x) => x[k] !== "" && x[k] != null);
            return [
              l,
              known.length
                ? fmt(
                    sum(
                      known,
                      (x) =>
                        (x[k] * x.quantidade) / (x.base === "100 g" ? 100 : 1),
                    ),
                  ) + (known.length < r.length ? " *" : "")
                : "—",
            ];
          }),
        ),
      );
    const log = (x) => repeat(x, "Registrar consumo", view, f, validate);
    return (
      section("Hoje", total(now)) +
      section(
        "Últimos 7 dias",
        total(data.filter((x) => days.includes(x.date))) +
          '<p class="muted">* Total parcial quando faltam informações.</p>',
      ) +
      group(view, "Refeição", f, validate, log) +
      group("alimento", "Alimento", food, null, log) +
      group("planoMeal", "Refeição planejada", f, validate, log) +
      group(
        "receita",
        "Receita",
        [
          ...food,
          ["ingredientes", "Ingredientes e quantidades", "textarea", true],
          ["preparo", "Preparo", "textarea"],
          n("rendimento", "Porções", true),
          n("preco", "Custo total (R$)"),
        ],
        (x) => (x.rendimento > 0 ? null : "Informe o rendimento."),
        (x) =>
          (x.preco !== ""
            ? "<p>" + money(x.preco / x.rendimento) + " por porção</p>"
            : "") + log(x),
      )
    );
  }
  if (view === "rotinas") {
    const wd = new Date(today + "T12:00Z").getUTCDay();
    const list = all("rotina").filter(
      (x) =>
        x.date <= today &&
        x.estado !== "Pausada" &&
        (x.dias || "").includes(String(wd)),
    );
    const done = (x) => now.find((y) => y.ref === x.id);
    return (
      section(
        "Hoje",
        metrics({
          Planejadas: list.length,
          Realizadas: list.filter(done).length,
        }) +
          list
            .sort((x, y) => x.time.localeCompare(y.time))
            .map((x) => {
              const y = done(x);
              return (
                '<div class="row">' +
                e(x.time + " · " + x.title) +
                (y
                  ? a("Concluído às " + y.time + " · desfazer", () => remove(y))
                  : a("Concluir", () =>
                      save({
                        type: view,
                        id: "daily-" + today + "-" + x.id,
                        title: x.title,
                        ref: x.id,
                        previsto: x.time,
                      }),
                    )) +
                "</div>"
              );
            })
            .join(""),
      ) +
      group(
        "rotina",
        "Hábito",
        [
          title("Nome"),
          [
            "dias",
            "Dias da semana de 0 (dom) a 6 (sáb), ex. 12345 ou 0123456",
            "text",
            true,
          ],
          opt("estado", "Estado", "Ativa|Pausada"),
          notes,
        ],
        (x) =>
          /^[0-6 ,]+$/.test(x.dias) && /[0-6]/.test(x.dias)
            ? null
            : "Indique os dias de 0 a 6.",
      ) +
      group(view, "Registro de rotina", [
        title("Atividade"),
        choices("rotina", "Hábito"),
        ["previsto", "Horário previsto", "time"],
        notes,
      ])
    );
  }
  if (view === "estetica") {
    return group(
      view,
      "Cuidado",
      [
        title("Nome"),
        ["region", "Região do corpo", regions],
        opt("categoria", "Área", "Pele|Barba|Cabelo|Corpo|Perfume|Outra"),
        choices("produto", "Produto"),
        ["passos", "Etapas", "textarea"],
        ["reacao", "Reação ou resultado"],
        ["local", "Local ou profissional"],
        n("custo", "Custo do serviço (R$)"),
        ["proxima", "Próxima visita", "date"],
        img,
        notes,
      ],
      null,
      (x) => (x.proxima ? "<p>Próxima · " + e(date(x.proxima)) + "</p>" : ""),
    );
  }
  if (view === "referencias") {
    return group(
      view,
      "Referência",
      [
        title("Nome"),
        opt(
          "grupo",
          "Coleção",
          "Estilo|Cabelo|Pele|Treino|Alimentação|Estudos|Outra",
        ),
        ["tags", "Tags"],
        link,
        img,
        opt("status", "Acompanhamento", "Salva|Em leitura|Aplicada|Concluída"),
        notes,
      ],
      null,
      (x) =>
        a(x.fav ? "★ Favorita" : "☆ Favoritar", () =>
          save({ ...x, fav: !x.fav }),
        ),
      data.sort((x, y) => Number(!!y.fav) - Number(!!x.fav)),
    );
  }
  return "";
}

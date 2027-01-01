import {
  wardrobe as closetUI,
  tryOn,
  groups,
  options,
  fits,
} from "./closet.js";
// A purchase is the single source of both inventory and actual spend.
const opts = (...a) => a.map((x) => [x, x]),
  field = (k, label, kind = "text", required = false) => [
    k,
    label,
    kind,
    required,
  ];
const title = field("title", "Nome", "text", true),
  notes = field("notes", "Notas", "textarea"),
  picture = field("photo", "Foto", "photo"),
  url = field("url", "Link", "url"),
  category = field("category", "Categoria"),
  store = field("store", "Loja");
const num = (k, n, req = false) => field(k, n, "number", req);
const base = [
  title,
  category,
  field("brand", "Marca"),
  store,
  url,
  picture,
  num("price", "Preço anunciado (R$)"),
  num("target", "Preço alvo (R$)"),
  field("priority", "Prioridade", opts("Normal", "Alta", "Baixa")),
  field(
    "wish",
    "Interesse",
    opts("Desejado", "Pesquisando", "Planejado", "Cancelado"),
  ),
  field("due", "Data desejada", "date"),
  field("alternate", "Alternativas"),
  notes,
];
const product = [
  ...base,
  field("unit", "Unidade", opts("ml", "g", "un", "dose"), true),
  num("pack", "Quantidade por embalagem"),
  num("lead", "Antecedência para compra em dias"),
  field(
    "state",
    "Avaliação inicial",
    opts("Em teste", "Em uso", "Aprovado", "Rejeitado", "Descontinuado"),
  ),
];
const clothing = [
  ...base,
  field("group", "Grupo", options(groups)),
  field("owned", "Já tenho esta peça", opts("Sim", "Não")),
  field(
    "model",
    "Modelagem",
    opts("Regular", "Slim", "Oversized", "Manga longa", "Relaxada"),
  ),
  field("fit", "Caimento", options(fits)),
  num("interval", "Sugerir limpeza após quantos usos"),
  field("size", "Tamanho"),
  field("color", "Cor"),
  field("style", "Estilo"),
  field("season", "Estação"),
  field("material", "Material"),
  field(
    "basket",
    "Cesto",
    opts(
      "Brancas",
      "Escuras",
      "Coloridas",
      "Delicadas",
      "Jeans",
      "Esportivas",
      "Manual",
      "Especializada",
      "Calçados",
    ),
  ),
  field(
    "method",
    "Lavagem",
    opts("Máquina", "À mão", "Profissional", "Limpeza superficial"),
  ),
  num("temperature", "Temperatura máxima °C"),
  field("care", "Secadora, alvejante, ferro e outros cuidados"),
  field(
    "condition",
    "Condição",
    opts("Disponível", "Em manutenção", "Doada", "Descartada"),
  ),
];
const payment = [
  title,
  store,
  num("gross", "Valor bruto em R$", true),
  num("discount", "Desconto em R$"),
  num("shipping", "Frete em R$"),
  num("parts", "Parcelas mensais"),
  notes,
];
const usage = [
  title,
  num("qty", "Quantidade", true),
  field(
    "mode",
    "Movimento",
    opts("Consumo", "Perda", "Entrada de ajuste"),
    true,
  ),
  notes,
];
const historyPrice = [title, num("price", "Preço em R$", true), store, url];
const expense = [
  title,
  category,
  store,
  num("gross", "Valor em R$", true),
  field(
    "mode",
    "Tipo",
    opts("Pago", "Planejado", "Estorno", "Recorrência mensal"),
    true,
  ),
  num("parts", "Parcelas mensais"),
  notes,
];
const budget = [title, category, num("gross", "Limite do mês em R$", true)];
const link = [
  title,
  field("url", "Endereço público", "url", true),
  category,
  picture,
  notes,
];
const ratings = [
  "Qualidade",
  "Custo-benefício",
  "Rendimento",
  "Experiência",
  "Resultados",
];
const rating = [
  title,
  ...ratings.map((r, i) => field("r" + i, r, opts("1", "2", "3", "4", "5"))),
  field("again", "Compraria de novo?", opts("Sim", "Talvez", "Não"), true),
  field("reaction", "Reação indesejada ou motivo de interrupção"),
  notes,
];
const cents = (v) => Math.round((Number(v) || 0) * 100);
const sum = (list, fn) => list.reduce((a, b) => a + fn(b), 0);
const cost = (r) => cents(r.gross) - cents(r.discount) + cents(r.shipping);
const nParts = (r) => Number(r.parts || 1);
const day = (d) => Date.parse(d + "T00:00:00Z") / 86400000;
const add = (d, n) =>
  new Date((day(d) + Math.min(n, 36500)) * 86400000).toISOString().slice(0, 10);
const month = (d) => 12 * Number(d.slice(0, 4)) + Number(d.slice(5, 7));
export function paymentAt(r, d) {
  const elapsed = month(d) - month(r.date);
  if (elapsed < 0 || r.mode === "Planejado" || r.cancelled) return 0;
  if (r.mode === "Recorrência mensal") return cost(r);
  const p = nParts(r);
  return elapsed >= p
    ? 0
    : (r.mode === "Estorno" ? -1 : 1) *
        (Math.floor(cost(r) / p) + (elapsed < cost(r) % p ? 1 : 0));
}
const delta = (u) => (u.mode === "Entrada de ajuste" ? +u.qty : -u.qty);
const round = (x) => Math.round(x * 1e6) / 1e6;
export function stock(lot, uses, d) {
  const balance = round(+lot.qty + sum(uses, delta));
  const usable =
    !lot.cancelled &&
    (!lot.expiry || lot.expiry >= d) &&
    !["Acabado", "Descartado", "Vencido"].includes(lot.state);
  return { balance, available: usable ? balance : 0 };
}
function safe(v) {
  try {
    const u = new URL(v);
    return ["http:", "https:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      u.hostname.includes(".") &&
      !/^(localhost|127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)|\.(local|internal)$/i.test(
        u.hostname,
      )
      ? u
      : null;
  } catch {
    return null;
  }
}
function valid(r) {
  if (r.url && !safe(r.url))
    return "Informe um endereço público HTTP ou HTTPS.";
  if (
    ["price", "gross", "discount", "shipping", "target", "lead", "pack"].some(
      (k) => Number(r[k]) < 0,
    ) ||
    cost(r) < 0
  )
    return "Revise os valores e o desconto.";
  if (!Number.isInteger(nParts(r)) || nParts(r) < 1 || nParts(r) > 360)
    return "Use entre 1 e 360 parcelas.";
  if (r.mode === "Recorrência mensal" && nParts(r) !== 1)
    return "Registre a mensalidade sem parcelas.";
}
const recent = (a, b) => (b.date + b.time).localeCompare(a.date + a.time);
export function shop(ctx) {
  const {
    view,
    rows,
    today,
    esc: e,
    action: B,
    form,
    remove,
    save,
    photo,
  } = ctx;
  const all = (t) => rows.filter((r) => r.type === t).sort(recent);
  const refs = (t, r) => all(t).filter((x) => x.ref === r.id);
  const fmt = (v) =>
    (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const purchases = (r) => refs("compra", r).filter((x) => !x.cancelled);
  const pieces = all("roupa");
  const owned = (p) => p.owned === "Sim" || purchases(p).length > 0;
  const actions = (...xs) => '<div class="actions">' + xs.join("") + "</div>";
  const section = (s, body) =>
    '<section class="section"><h2>' + e(s) + "</h2>" + body + "</section>";
  const hint = (s) => '<p class="muted">' + e(s) + "</p>";
  const metric = (name, value) =>
    '<div class="metric"><small>' +
    e(name) +
    "</small><strong>" +
    e(value) +
    "</strong></div>";
  const grid = (body) => '<div class="cards">' + body + "</div>";
  const card = (r, body) =>
    '<article class="card">' +
    photo(r) +
    "<h3>" +
    e(r.title) +
    "</h3>" +
    body +
    "</article>";
  const anchor = (r) =>
    safe(r.url)
      ? '<a target="_blank" rel="noopener noreferrer" href="' +
        e(safe(r.url).href) +
        '">' +
        e(safe(r.url).hostname) +
        " ↗</a>"
      : "";
  const open = (label, t, f, defaults = {}, check = valid) =>
    B(label, () => form(label, t, f, defaults, check), "primary");
  const edit = (r, f, check = valid) =>
    B("Editar", () => form("Editar registro", r.type, f, r, check));
  const del = (r, blocked = false) =>
    blocked ? "" : B("Excluir", () => remove(r), "danger");
  const line = (r, description, f, check = valid, blocked = false) =>
    '<div class="row"><div><strong>' +
    e(r.title) +
    "</strong>" +
    hint(r.date + " · " + description) +
    anchor(r) +
    "</div>" +
    actions(edit(r, f, check), del(r, blocked)) +
    "</div>";
  const parent = (r) => ({ ref: r.id, title: r.title });
  const itemFields = (r) => (r.type === "roupa" ? clothing : product);
  const products = all("produto");
  const inventory = (r) =>
    purchases(r).map((l) => ({ ...l, ...stock(l, refs("uso", l), today) }));
  function buyFields(r) {
    return r.type === "roupa"
      ? payment
      : [
          ...payment,
          num("qty", "Volume total em " + r.unit, true),
          field("batch", "Lote"),
          field("expiry", "Validade", "date"),
          field("opened", "Aberto em", "date"),
          field("end", "Finalização", "date"),
          field(
            "state",
            "Estado",
            opts(
              "Lacrado",
              "Aberto",
              "Em uso",
              "Acabado",
              "Vencido",
              "Descartado",
            ),
            true,
          ),
        ];
  }
  function verifyLot(r) {
    return (l) => {
      const err = valid(l);
      if (err) return err;
      if (r.type === "roupa") {
        if (purchases(r).some((x) => x.id !== l.id))
          return "Peça já adquirida.";
      } else {
        if (!(l.qty > 0) || stock(l, refs("uso", l), today).balance < 0)
          return "Quantidade insuficiente para o histórico de uso.";
        if (l.end && l.opened && l.end < l.opened)
          return "Revise o período de utilização.";
      }
    };
  }
  const buy = (r) =>
    open(
      purchases(r).length ? "Novo lote" : "Registrar compra",
      "compra",
      buyFields(r),
      {
        ...parent(r),
        store: r.store,
        gross: r.price,
        qty: r.pack,
        state: "Lacrado",
      },
      verifyLot(r),
    );
  const itemEdit = (r) =>
    edit(
      r,
      itemFields(r),
      (x) =>
        valid(x) ||
        (r.type === "produto" && r.unit !== x.unit && refs("compra", r).length
          ? "Preserve a unidade dos lotes cadastrados."
          : null),
    );
  function lot(r, l) {
    const uses = refs("uso", l),
      { balance, available } = stock(l, uses, today);
    const canUse =
      l.state !== "Lacrado" &&
      (!l.expiry || l.expiry >= today) &&
      !["Acabado", "Descartado", "Vencido"].includes(l.state);
    const verify = (u) => {
      if (
        !(u.qty > 0) ||
        stock(l, [...uses.filter((x) => x.id !== u.id), u], today).balance < 0
      )
        return "Quantidade inválida ou saldo insuficiente.";
      if (u.mode !== "Consumo" && !u.notes)
        return "Justifique o ajuste nas notas.";
      if (u.date < l.date || u.date > today || (l.expiry && u.date > l.expiry))
        return "Confira a data de uso.";
    };
    return (
      "<details><summary>" +
      e(
        [
          l.batch || l.title,
          l.date,
          fmt(cost(l)),
          r.type === "produto"
            ? l.state + " · " + available + " " + r.unit
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ) +
      "</summary>" +
      actions(
        edit(l, buyFields(r), verifyLot(r)),
        B(
          "Cancelar compra",
          () => {
            if (
              confirm(
                "Cancelar a compra e retirar o lote e a despesa dos totais?",
              )
            )
              return save({ ...l, cancelled: true });
          },
          "danger",
        ),
        canUse && r.type === "produto"
          ? open(
              "Registrar uso",
              "uso",
              usage,
              { ...parent(l), mode: "Consumo" },
              verify,
            )
          : "",
      ) +
      (r.type === "produto"
        ? hint(
            "Saldo físico " +
              balance +
              " " +
              r.unit +
              (l.expiry ? " · Validade " + l.expiry : ""),
          )
        : "") +
      uses
        .map((u) =>
          line(
            u,
            u.mode + " · " + u.qty + " " + r.unit,
            usage,
            verify,
            round(balance - delta(u)) < 0,
          ),
        )
        .join("") +
      "</details>"
    );
  }
  const slots = Array.from({ length: 8 }, (_, i) => "p" + i);
  const selected = (r) =>
    pieces.filter((p) => slots.some((k) => r[k] === p.id));
  const inLooks = (p) => all("look").filter((r) => selected(r).includes(p));
  const wear = [title, field("event", "Ocasião"), notes];
  const available = (p) =>
    owned(p) && (!p.condition || p.condition === "Disponível");
  function wears(r) {
    const events = refs("vestir", r);
    return (
      actions(
        B("Abrir no provador", () =>
          tryOn(r.type === "look" ? selected(r) : [r], ctx.go),
        ),
      ) + events.map((u) => line(u, u.event || "Uso", wear)).join("")
    );
  }
  if (
    [
      "closet",
      "armario",
      "calcados",
      "acessorios",
      "provador",
      "lavanderia",
      "agendaLook",
      "analisesLook",
    ].includes(view)
  )
    return closetUI(ctx, {
      pieces,
      purchases,
      cost,
      fmt,
      clothing,
      valid,
      edit,
      del,
      buy,
      lot,
      anchor,
    });
  if (view === "links") {
    return (
      section(
        "Referências",
        hint("Cadastro manual. Cole o link e confirme os dados da página.") +
          open("Salvar link", "link", link),
      ) +
      grid(
        all("link")
          .map((r) =>
            card(
              r,
              anchor(r) +
                hint([r.category, r.notes].filter(Boolean).join(" · ")) +
                actions(
                  ...["produto", "roupa"].map((t, i) =>
                    open(
                      i ? "Criar peça" : "Criar produto",
                      t,
                      i ? clothing : product,
                      {
                        title: r.title,
                        category: r.category,
                        url: r.url,
                        photo: r.photo,
                        notes: r.notes,
                        store: safe(r.url)?.hostname,
                      },
                    ),
                  ),
                  edit(r, link),
                  del(r),
                ),
            ),
          )
          .join(""),
      )
    );
  }
  if (view === "looks") {
    const fields = [
      title,
      picture,
      field("event", "Ocasião"),
      field("season", "Temporada"),
      field("tags", "Tags"),
      field("fav", "Favorito", opts("Não", "Sim")),
      ...slots.map((k, i) =>
        field(k, "Peça " + (i + 1), [
          ["", "Sem peça"],
          ...pieces.map((p) => [
            p.id,
            p.title +
              " · " +
              (owned(p) ? p.condition || "Disponível" : "Desejada"),
          ]),
        ]),
      ),
      notes,
    ];
    const check = (r) =>
      !selected(r).length
        ? "Selecione uma peça."
        : selected(r).length !== slots.filter((k) => r[k]).length
          ? "Confira as peças repetidas."
          : null;
    return (
      section(
        "Montar um look",
        pieces.length
          ? open("Novo look", "look", fields, {}, check)
          : B("Adicionar peças", () => ctx.go("roupas"), "primary"),
      ) +
      grid(
        all("look")
          .sort((a, b) => Number(b.fav === "Sim") - Number(a.fav === "Sim"))
          .map((r) => {
            const ps = selected(r),
              missing = ps.filter((p) => !owned(p));
            return card(
              r,
              hint(
                [r.fav === "Sim" ? "★" : "", r.event, r.season, r.tags]
                  .filter(Boolean)
                  .join(" · "),
              ) +
                ps
                  .map(
                    (p) =>
                      '<div class="row">' +
                      photo(p) +
                      e(
                        p.title +
                          " · " +
                          (owned(p) ? p.condition || "Disponível" : "Desejada"),
                      ) +
                      "</div>",
                  )
                  .join("") +
                hint(
                  "Adquirido " +
                    fmt(sum(ps, (p) => sum(purchases(p), cost))) +
                    " · Para completar " +
                    (missing.some((p) => !p.price)
                      ? "preço pendente"
                      : fmt(sum(missing, (p) => cents(p.price)))),
                ) +
                actions(
                  refs("vestir", r).length
                    ? B("Criar variação", () =>
                        form(
                          "Criar variação",
                          "look",
                          fields,
                          { ...r, id: undefined },
                          check,
                        ),
                      )
                    : edit(r, fields, check),
                  del(r, refs("vestir", r).length),
                ) +
                (ps.every(available)
                  ? wears(r)
                  : hint("Há peças indisponíveis.")),
            );
          })
          .join(""),
      )
    );
  }
  function stats(r) {
    const lots = inventory(r),
      volume = sum(lots, (l) => l.available),
      paid = sum(lots, cost);
    const uses = lots
      .flatMap((l) => refs("uso", l))
      .filter((u) => u.mode === "Consumo")
      .sort(recent);
    const days = uses.length ? day(today) - day(uses.at(-1).date) + 1 : 0;
    const closed = lots.filter(
      (l) => l.state === "Acabado" && l.end && l.opened && l.end >= l.opened,
    );
    const duration = sum(closed, (l) => day(l.end) - day(l.opened) + 1);
    const daily =
      new Set(uses.map((u) => u.date)).size >= 3
        ? sum(uses, (u) => +u.qty) / days
        : duration
          ? sum(closed, (l) => +l.qty) / duration
          : 0;
    const unit = paid / sum(lots, (l) => +l.qty);
    const dailyCost = duration ? sum(closed, cost) / duration : daily * unit;
    const reviews = refs("avaliacao", r),
      review = reviews[0];
    const scores = ratings.map((_, i) => +review?.["r" + i]).filter(Boolean);
    const avg = sum(scores, (v) => v) / scores.length;
    const decision =
      reviews.some((v) => v.reaction) ||
      ["Rejeitado", "Descontinuado"].includes(r.state) ||
      review?.again === "Não"
        ? "Recompra suspensa"
        : review?.again === "Talvez"
          ? "Revisar alternativas"
          : review?.again === "Sim" && avg >= 3
            ? "Repor"
            : review?.again === "Sim"
              ? "Rever custo-benefício"
              : "Decidir recompra";
    const left = daily ? Math.floor(volume / daily) : null;
    return {
      dailyCost: dailyCost || 0,
      body: !lots.length
        ? ""
        : hint(
            "Disponível " +
              round(volume) +
              " " +
              r.unit +
              " · Lacrado " +
              round(
                sum(lots, (l) => (l.state === "Lacrado" ? l.available : 0)),
              ),
          ) +
          hint(
            "Último " +
              fmt(cost(lots[0])) +
              " · Menor " +
              fmt(Math.min(...lots.map(cost))) +
              " · Média " +
              fmt(paid / lots.length) +
              " · " +
              fmt(unit) +
              "/" +
              r.unit,
          ) +
          (daily
            ? hint(
                "Estimativa com histórico limitado · " +
                  left +
                  " dias · " +
                  fmt(dailyCost * 30.4375) +
                  "/mês · " +
                  fmt(dailyCost * 365) +
                  "/ano" +
                  (decision === "Repor"
                    ? " · Comprar até " +
                      add(today, Math.max(0, left - Math.ceil(+r.lead || 0)))
                    : ""),
              )
            : hint("Sem histórico suficiente para prever o consumo.")) +
          hint((avg ? "Nota " + avg.toFixed(1) + " / 5 · " : "") + decision),
    };
  }
  if (view === "financas") {
    const entries = [
      ...all("despesa"),
      ...all("compra")
        .filter((l) => !l.cancelled)
        .map((l) => ({
          ...l,
          category: rows.find((r) => r.id === l.ref)?.category,
        })),
      ...all("estetica")
        .filter((x) => +x.custo)
        .map((x) => ({ ...x, gross: x.custo, category: "Estética" })),
    ];
    const cash = (date, category) =>
      sum(
        entries.filter((r) => !category || r.category === category),
        (r) => paymentAt(r, date),
      );
    const months = Array.from(
      { length: 12 },
      (_, i) => today.slice(0, 5) + String(i + 1).padStart(2, "0") + "-01",
    );
    const next = add(today.slice(0, 8) + "01", 32).slice(0, 8) + "01";
    return (
      section(
        "Investimento pessoal",
        actions(
          open("Novo lançamento", "despesa", expense),
          open("Orçamento", "limite", budget),
        ) +
          '<div class="metrics">' +
          metric("Fluxo do mês", fmt(cash(today))) +
          metric(
            "Consumo estimado / mês",
            fmt(sum(products, (p) => stats(p).dailyCost) * 30.4375),
          ) +
          metric(
            "Planejado",
            fmt(
              sum(
                entries.filter((r) => r.mode === "Planejado"),
                cost,
              ),
            ),
          ) +
          metric("Próximo mês contratado", fmt(cash(next))) +
          "</div>" +
          hint(
            "As estimativas de consumo ficam separadas do caixa. Parcelas começam no mês da compra.",
          ),
      ) +
      section(
        "Limites",
        all("limite")
          .map((r) =>
            line(
              r,
              (r.category || "Geral") +
                " · Saldo " +
                fmt(cost(r) - cash(r.date, r.category)),
              budget,
            ),
          )
          .join(""),
      ) +
      section(
        "Fluxo anual · " + fmt(sum(months, (d) => cash(d))),
        months
          .map(
            (d) =>
              "<details><summary>" +
              e(d.slice(0, 7) + " · " + fmt(cash(d))) +
              "</summary>" +
              entries
                .filter((r) => paymentAt(r, d))
                .map((r) =>
                  hint(
                    r.title +
                      " · " +
                      (r.category || "Geral") +
                      " · " +
                      fmt(paymentAt(r, d)),
                  ),
                )
                .join("") +
              "</details>",
          )
          .join(""),
      ) +
      section(
        "Lançamentos manuais",
        all("despesa")
          .map((r) => line(r, r.mode + " · " + fmt(cost(r)), expense))
          .join(""),
      )
    );
  }
  const wish = view === "desejos";
  const list = wish
    ? [...pieces, ...products].filter(
        (p) => !owned(p) && p.wish !== "Cancelado",
      )
    : view === "roupas"
      ? pieces
      : products;
  return (
    section(
      wish
        ? "Lista de desejos"
        : view === "roupas"
          ? "Guarda-roupa"
          : "Produtos e estoque",
      actions(
        view !== "roupas" ? open("Novo produto", "produto", product) : "",
        view !== "produtos" ? open("Nova peça", "roupa", clothing) : "",
      ) +
        hint(
          "Registre a compra para atualizar o acervo e o financeiro juntos.",
        ),
    ) +
    grid(
      list
        .map((r) => {
          const bought = purchases(r),
            isPiece = r.type === "roupa";
          const wearsCount = all("vestir").filter((x) =>
            x.ids
              ? x.ids.includes(r.id) && !x.shared?.includes(r.id)
              : x.ref === r.id || inLooks(r).some((l) => l.id === x.ref),
          ).length;
          const prices = refs("preco", r),
            reviews = refs("avaliacao", r);
          return card(
            r,
            hint(
              [
                r.category,
                r.brand,
                r.color,
                r.size,
                owned(r)
                  ? isPiece
                    ? r.condition || "Disponível"
                    : r.state || "Adquirido"
                  : r.wish || "Desejado",
                r.price ? fmt(cents(r.price)) : "",
              ]
                .filter(Boolean)
                .join(" · "),
            ) +
              anchor(r) +
              (isPiece
                ? bought.length && wearsCount
                  ? hint(
                      wearsCount +
                        " usos · " +
                        fmt(cost(bought[0]) / wearsCount) +
                        "/uso",
                    )
                  : ""
                : stats(r).body) +
              actions(
                !isPiece || !bought.length ? buy(r) : "",
                itemEdit(r),
                del(
                  r,
                  rows.some((x) => x.ref === r.id || x.ids?.includes(r.id)) ||
                    inLooks(r).length,
                ),
              ) +
              (isPiece && available(r) ? wears(r) : "") +
              bought.map((l) => lot(r, l)).join("") +
              "<details><summary>Preços e avaliações</summary>" +
              actions(
                open("Anotar preço", "preco", historyPrice, {
                  ...parent(r),
                  store: r.store,
                  url: r.url,
                  price: r.price,
                }),
                open("Avaliar", "avaliacao", rating, parent(r)),
              ) +
              prices
                .map((p) =>
                  line(
                    p,
                    fmt(cents(p.price)) + " · " + (p.store || ""),
                    historyPrice,
                  ),
                )
                .join("") +
              reviews
                .map((v) => line(v, "Recompra · " + v.again, rating))
                .join("") +
              refs("compra", r)
                .filter((l) => l.cancelled)
                .map((l) =>
                  hint("Cancelada · " + l.date + " · " + fmt(cost(l))),
                )
                .join("") +
              "</details>",
          );
        })
        .join(""),
    )
  );
}

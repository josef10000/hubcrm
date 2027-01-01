import { figure, scales, regions } from "./figure.js";
export const groups = [
  "Superior",
  "Sobreposição",
  "Inferior",
  "Calçado",
  "Acessório",
  "Fragrância",
];
export const fits = [
  "Apertada",
  "Ajustada",
  "Ideal",
  "Folgada",
  "Grande demais",
];
export const options = (a) => a.map((v) => [v, v]);
const states = [
  "Disponível",
  "Em uso",
  "Usada",
  "Suja",
  "Lavando",
  "Secando",
  "Em manutenção",
  "Guardada",
];
const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const stamp = (r) => r.date + "T" + r.time;
const br = (d) => d.split("-").reverse().join("/");
const slots = Array.from({ length: 8 }, (_, i) => "p" + i);
const keys = (r) => slots.map((k) => r[k]).filter(Boolean);
const snapshot = (arr) =>
  Object.fromEntries(arr.map((p, i) => ["p" + i, p.id]));
export function category(p) {
  if (groups.includes(p.group)) return p.group;
  const s = norm(p.category + " " + p.title);
  return /tenis|sapato|bota|chinelo|mocassim|sandalia|coturno/.test(s)
    ? groups[3]
    : /calca|bermuda|short|saia/.test(s)
      ? groups[2]
      : /jaqueta|casaco|blazer|moletom/.test(s)
        ? groups[1]
        : /perfume|colonia/.test(s)
          ? groups[5]
          : /relogio|chapeu|anel|colar|oculos|cinto|bone|bolsa|mochila|pulseira/.test(
                s,
              )
            ? groups[4]
            : groups[0];
}
const colors = {
  preto: "#262836",
  preta: "#262836",
  azul: "#3a659e",
  marinho: "#203958",
  verde: "#438775",
  branco: "#edf0eb",
  branca: "#edf0eb",
  bege: "#dcc8ac",
  cinza: "#849298",
  vermelho: "#b34048",
  vermelha: "#b34048",
  rosa: "#ec9faa",
  amarelo: "#efbd57",
  marrom: "#885d45",
  laranja: "#de7834",
  roxo: "#8664af",
  jeans: "#466383",
  vinho: "#8e3249",
};
const tone = (p) =>
  /^#[0-9a-f]{6}$/i.test(p.color)
    ? p.color
    : colors[Object.keys(colors).find((k) => norm(p.color).includes(k))] ||
      "#628787";
export function tryOn(ps, go) {
  chosen = ps.map((p) => p.id);
  plannedDate = "";
  go("provador");
}
let plannedDate = "",
  cleanup,
  chosen = [],
  camera = 0,
  female = false,
  month = "",
  calendarDate = "",
  detail = "",
  bag = [],
  season = "",
  occasion = "";
export function releaseCloset(clear = false) {
  cleanup?.();
  cleanup = null;
  if (clear) {
    chosen = [];
    detail = month = calendarDate = season = occasion = "";
    bag = [];
    camera = 0;
    female = false;
  }
}
export function wardrobe(
  ctx,
  {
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
  },
) {
  const {
    rows,
    today,
    esc: e,
    action: a,
    form,
    go,
    save,
    photo,
    view,
    redraw,
  } = ctx;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const events = rows
    .filter((r) => ["vestir", "cuidado"].includes(r.type) && r.date <= today)
    .sort(
      (a, b) =>
        stamp(b).localeCompare(stamp(a)) || (b.order || 0) - (a.order || 0),
    );
  const ids = (r) =>
    r.ids ||
    (keys(r).length
      ? keys(r)
      : byId.get(r.ref)?.type === "look"
        ? keys(byId.get(r.ref))
        : [r.ref]);
  const owned = (p) => p.owned === "Sim" || purchases(p).length > 0;
  const info = new Map();
  for (const p of pieces) {
    const history = events.filter((r) => ids(r).includes(p.id)),
      uses = history.filter((r) => r.type === "vestir"),
      wash = history.findIndex((r) => r.clean);
    const since = history
      .slice(0, wash < 0 ? history.length : wash)
      .filter((r) => r.type === "vestir").length;
    const limit =
      +p.interval || [1, 10, 5, 0, 0, 0][groups.indexOf(category(p))];
    const status = !owned(p)
      ? "Desejada"
      : p.condition && p.condition !== "Disponível"
        ? p.condition
        : history[0]?.type === "vestir"
          ? history[0].date === today
            ? "Em uso"
            : "Usada"
          : history[0]?.status || "Disponível";
    info.set(p.id, {
      status,
      uses,
      history,
      since,
      wash: history[wash],
      due: limit > 0 && since >= limit,
      spent: purchases(p).reduce((s, x) => s + cost(x), 0),
    });
  }
  const stat = (p) => info.get(p.id);
  const ready = (p) =>
    p && ["Disponível", "Usada", "Em uso"].includes(stat(p)?.status);
  const active = pieces.filter((p) => states.includes(stat(p).status));
  const list = (arr) =>
    arr.map((id) => byId.get(id)).filter((p) => p?.type === "roupa");
  const saved = rows.filter((r) => r.type === "look");
  const controls = (...x) => '<div class="actions">' + x.join("") + "</div>";
  const wrap = (title, html) =>
    '<section class="closet"><small>ESTILO / ' +
    br(today) +
    "</small><h1>" +
    title +
    "</h1>" +
    html +
    "</section>";
  const tile = (p) =>
    photo(p) ||
    '<span class="swatch" style="--dye:' +
      tone(p) +
      '">' +
      e(category(p)) +
      "</span>";
  const rail = (ps) =>
    '<div class="pieces">' +
    ps
      .map(
        (p) =>
          "<div>" +
          tile(p) +
          "<strong>" +
          e(p.title) +
          "</strong><small>" +
          e(stat(p).status) +
          "</small></div>",
      )
      .join("") +
    "</div>";
  const navigate = (ps, date = "") => {
    if (ps.length > 8) throw Error("Escolha até oito peças.");
    plannedDate = date;
    chosen = ps.map((p) => p.id);
    go("provador");
  };
  const palette = new Map(),
    brands = new Set();
  for (const p of active) {
    if (p.color)
      palette.set(p.color, (palette.get(p.color) || 0) + stat(p).uses.length);
    if (p.brand && p.size)
      brands.add(p.brand + " · " + p.size + " · " + (p.fit || "Sem avaliação"));
  }
  const validatePiece = (r) =>
    valid(r) ||
    (r.interval && (!Number.isInteger(+r.interval) || r.interval < 1)
      ? "Use um número inteiro positivo."
      : null);
  const add = (group) =>
    a(
      "Nova peça",
      () =>
        form(
          "Nova peça",
          "roupa",
          clothing,
          { owned: "Sim", group, condition: "Disponível" },
          validatePiece,
        ),
      "primary",
    );
  const fields = [
    ["title", "Nome", "text", true],
    ["event", "Ocasião"],
    ["place", "Local"],
    ["weather", "Clima"],
    [
      "comfort",
      "Conforto",
      options(["Muito confortável", "Confortável", "Incômodo"]),
    ],
    ["rating", "Nota", options(["1", "2", "3", "4", "5"])],
    ["photo", "Foto opcional", "photo"],
    ["notes", "Notas", "textarea"],
  ];
  const use = (ps, plan = false, old = {}) => {
    const record = {
      title: ps.map((p) => p.title).join(" · "),
      event: occasion,
      ...old,
      ...snapshot(ps),
      ids: ps.map((p) => p.id),
      order: old.order || Date.now(),
    };
    if (old.type === "planoLook" && !plan) {
      record.date = today;
      record.time = ctx.clock();
    }
    if (!plan && !ps.every(ready) && old.type !== "vestir")
      throw Error("Confira as peças indisponíveis.");
    form(
      plan ? "Planejar look" : "Registrar look",
      plan ? "planoLook" : "vestir",
      fields,
      record,
      (r) =>
        !plan && r.date > today
          ? "Use Planejar look para uma data futura."
          : null,
    );
  };
  const quick = (ps, old = {}) => {
    if (!ps.length || !ps.every(ready)) throw Error("Há peças indisponíveis.");
    return save({
      ...old,
      ...snapshot(ps),
      ids: ps.map((p) => p.id),
      title: old.title || ps.map((p) => p.title).join(" · "),
      event: old.event || occasion,
      type: "vestir",
      date: today,
      time: ctx.clock(),
      order: Date.now(),
    });
  };
  const change = (ps, status, clean = false) => {
    if (!ps.length) throw Error("Selecione ao menos uma peça.");
    return save({
      type: "cuidado",
      title: (clean ? "Limpeza" : "Estado") + " · " + status,
      ids: ps.map((p) => p.id),
      status,
      clean,
      order: Date.now(),
    });
  };
  const wearButtons = (ps) =>
    controls(
      ps.length && ps.every(ready)
        ? a("Estou usando", () => quick(ps), "primary") +
            a("Usar com foto", () => use(ps))
        : "",
      ps.length ? a("Planejar look", () => use(ps, true)) : "",
      a("No provador", () => navigate(ps)),
    );
  const dayCard = (r) => {
    const ps = list(ids(r)),
      planned = r.type === "planoLook",
      ok = ps.length && ps.length === ids(r).length;
    return (
      '<article class="outfit"><small>' +
      br(r.date) +
      " · " +
      e(r.time) +
      " · " +
      (planned ? "Planejado" : "Usado") +
      "</small><h3>" +
      e(r.title) +
      "</h3>" +
      photo(r) +
      rail(ps) +
      "<p>" +
      e(
        [
          r.event,
          r.weather,
          r.place,
          r.comfort,
          r.rating && r.rating + "/5",
          r.notes,
        ]
          .filter(Boolean)
          .join(" · "),
      ) +
      "</p>" +
      controls(
        planned && ok && ps.every(ready)
          ? a("Vestir agora", () => quick(ps, r), "primary")
          : "",
        ok
          ? a(planned ? "Editar plano" : "Foto e avaliação", () =>
              use(ps, planned, r),
            )
          : "",
        !planned && ps.some((p) => stat(p).status === "Em uso")
          ? a("Finalizar uso", () => {
              bag = ps
                .filter((p) => stat(p).status === "Em uso")
                .map((p) => p.id);
              go("lavanderia");
            })
          : "",
        del(r),
      ) +
      "</article>"
    );
  };
  const diary = rows.filter((r) => ["vestir", "planoLook"].includes(r.type));
  if (view === "closet") {
    const plans = diary
      .filter((r) => r.type === "planoLook")
      .sort((a, b) => stamp(a).localeCompare(stamp(b)));
    const current = diary.filter(
      (r) => r.type === "vestir" && r.date === today,
    );
    const due = active.filter((p) => stat(p).due && ready(p));
    return wrap(
      "O que vestir hoje?",
      controls(
        a("Montar agora", () => navigate([]), "primary"),
        add(groups[0]),
        a("Lavanderia · " + due.length + " sugestões", () => go("lavanderia")),
      ) +
        '<div class="closetStats">' +
        ["Disponível", "Em uso", "Suja", "Secando"]
          .map(
            (s) =>
              "<div><strong>" +
              active.filter((p) => stat(p).status === s).length +
              "</strong>" +
              s +
              "</div>",
          )
          .join("") +
        "</div>" +
        current.map(dayCard).join("") +
        (plans.length
          ? "<h2>Próximos looks</h2>" + plans.map(dayCard).join("")
          : "") +
        "<h2>Looks salvos</h2>" +
        saved
          .map((r) => {
            const ps = list(keys(r));
            return (
              '<article class="outfit"><h3>' +
              e(r.title) +
              "</h3>" +
              rail(ps) +
              wearButtons(ps) +
              "</article>"
            );
          })
          .join("") +
        (!saved.length
          ? "<p>Escolha as peças no provador e salve sua primeira combinação.</p>"
          : ""),
    );
  }
  if (view === "lavanderia") {
    bag = bag.filter((id) => active.some((p) => p.id === id));
    const selected = () =>
      active.filter(
        (p) => document.getElementById("wash" + pieces.indexOf(p))?.checked,
      );
    const actions = [
      ["Usar de novo", "Usada"],
      ["Marcar suja", "Suja"],
      ["Lavando", "Lavando"],
      ["Lavei hoje", "Secando", true],
      ["Já secou", "Disponível"],
      ["Limpei hoje", "Disponível", true],
      ["Manutenção", "Em manutenção"],
      ["Guardar", "Guardada"],
      ["Disponibilizar", "Disponível"],
    ];
    return wrap(
      "Lavanderia",
      "<p>Marque as peças e escolha o destino. Para calçados e acessórios, use “Limpei hoje”.</p>" +
        controls(
          a("Selecionar sujas", () => {
            bag = active
              .filter((p) => stat(p).status === "Suja")
              .map((p) => p.id);
            redraw();
          }),
          a("Limpar seleção", () => {
            bag = [];
            redraw();
          }),
        ) +
        active
          .map((p) => {
            const s = stat(p);
            return (
              '<label class="wash"><input type=checkbox id=wash' +
              pieces.indexOf(p) +
              (bag.includes(p.id) ? " checked" : "") +
              ">" +
              tile(p) +
              "<span><strong>" +
              e(p.title) +
              " · " +
              e(s.status) +
              "</strong><br>" +
              s.since +
              " usos · " +
              (s.wash
                ? "Limpeza em " + br(s.wash.date)
                : "Sem lavagem registrada") +
              (s.due ? " · Sugestão de lavagem" : "") +
              "</span></label>"
            );
          })
          .join("") +
        (active.length
          ? '<div class="washbar">' +
            controls(
              ...actions.map(([label, status, clean]) =>
                a(
                  label,
                  () => {
                    const ps = selected();
                    bag = [];
                    return change(ps, status, clean);
                  },
                  clean ? "primary" : "",
                ),
              ),
              a("Outra data", () => {
                const ps = selected();
                if (!ps.length) throw Error("Escolha as peças.");
                form(
                  "Registrar limpeza",
                  "cuidado",
                  [["notes", "Observações"]],
                  {
                    title: "Limpeza",
                    ids: ps.map((p) => p.id),
                    clean: true,
                    status: "Disponível",
                    order: Date.now(),
                  },
                  (r) =>
                    r.date > today ? "Escolha uma data passada ou hoje." : null,
                );
              }),
            ) +
            "</div>"
          : add(groups[0])) +
        "<details><summary>Histórico de cuidados</summary>" +
        events
          .filter((r) => r.type === "cuidado")
          .map(
            (r) =>
              "<p>" +
              br(r.date) +
              " · " +
              e(r.title) +
              " · " +
              e(
                list(ids(r))
                  .map((p) => p.title)
                  .join(", "),
              ) +
              del(r) +
              "</p>",
          )
          .join("") +
        "</details>",
    );
  }
  if (view === "agendaLook") {
    month ||= today.slice(0, 7);
    const move = (n) => {
      const d = new Date(month + "-01T00:00Z");
      d.setUTCMonth(d.getUTCMonth() + n);
      month = d.toISOString().slice(0, 7);
      calendarDate = "";
      redraw();
    };
    const start = new Date(month + "-01T00:00Z"),
      count = new Date(
        Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
      ).getUTCDate();
    return wrap(
      "Calendário de looks",
      controls(
        a("Anterior", () => move(-1)),
        month,
        a("Próximo", () => move(1)),
        a("Ver mês", () => {
          calendarDate = "";
          redraw();
        }),
      ) +
        '<div class="lookMonth">' +
        "DSTQQSS"
          .split("")
          .map((l) => "<small>" + l + "</small>")
          .join("") +
        "<i></i>".repeat(start.getUTCDay()) +
        Array.from({ length: count }, (_, i) => {
          const d = month + "-" + String(i + 1).padStart(2, "0"),
            rs = diary.filter((r) => r.date === d),
            pic = rs.find((r) => r.photo);
          return (
            "<div>" +
            a(
              i + 1 + (rs.length ? " •" : ""),
              () => {
                calendarDate = d;
                redraw();
              },
              d === calendarDate ? "selected" : "",
            ) +
            (pic ? photo(pic) : "") +
            "</div>"
          );
        }).join("") +
        "</div>" +
        (calendarDate
          ? a("Planejar para " + br(calendarDate), () => {
              navigate(list(chosen), calendarDate);
            })
          : "") +
        diary
          .filter((r) => r.date.startsWith(calendarDate || month))
          .map(dayCard)
          .join(""),
    );
  }
  if (view === "analisesLook") {
    const totals = active.reduce((s, p) => s + stat(p).spent, 0),
      unused = active.filter((p) => !stat(p).uses.length);
    return wrap(
      "Seu estilo em números",
      "<p>" +
        fmt(totals) +
        " em compras ativas · " +
        active.length +
        " peças · " +
        unused.length +
        " sem uso registrado</p>" +
        controls(
          a("Mala de viagem", () =>
            form(
              "Mala de viagem",
              "mala",
              [
                ["title", "Destino", "text", true],
                ...saved.map((r, i) => [
                  "look" + i,
                  r.title,
                  options(["Levar", "Não"]),
                ]),
                ["notes", "Itens extras", "textarea"],
              ],
              {},
              (r) => {
                r.ids = [
                  ...new Set(
                    saved.flatMap((l, i) =>
                      r["look" + i] === "Levar" ? keys(l) : [],
                    ),
                  ),
                ];
              },
            ),
          ),
          a("Retrospectiva", () => go("retrospectiva")),
        ) +
        rows
          .filter((r) => r.type === "mala")
          .map(
            (r) =>
              "<h3>" +
              e(r.title) +
              "</h3>" +
              rail(list(r.ids)) +
              e(r.notes) +
              del(r),
          )
          .join("") +
        "<h2>Paleta por uso</h2>" +
        controls(
          ...[...palette]
            .sort((a, b) => b[1] - a[1])
            .map(
              ([color, n]) =>
                '<span class="shade" style="--dye:' +
                tone({ color }) +
                '">' +
                e(color) +
                " · " +
                n +
                "</span>",
            ),
        ) +
        "<h2>Passaporte de tamanhos</h2>" +
        [...brands].map((b) => "<p>" + e(b) + "</p>").join("") +
        "<h2>Há 90 dias sem uso registrado</h2>" +
        rail(
          active.filter(
            (p) =>
              Date.parse(today) - Date.parse(stat(p).uses[0]?.date || p.date) >=
              90 * 86400000,
          ),
        ) +
        "<h2>Cápsula · até duas peças frequentes por grupo</h2>" +
        rail(
          groups.flatMap((g) =>
            active
              .filter((p) => category(p) === g && ready(p))
              .sort((a, b) => stat(b).uses.length - stat(a).uses.length)
              .slice(0, 2),
          ),
        ) +
        "<h2>Uso e custo por peça</h2>" +
        active
          .sort((p, q) => stat(q).uses.length - stat(p).uses.length)
          .map((p) => {
            const s = stat(p),
              n = s.uses.length;
            return (
              "<p>" +
              e(p.title) +
              " · " +
              n +
              " usos " +
              (n && s.spent ? fmt(s.spent / n) + "/uso" : "") +
              " · " +
              e([p.brand, p.size, p.fit].filter(Boolean).join(" / ")) +
              '</p><progress max="' +
              Math.max(1, events.length) +
              '" value="' +
              n +
              '"></progress>'
            );
          })
          .join(""),
    );
  }
  if (view === "provador") {
    const ps = list(chosen);
    const first = {},
      latest = {};
    for (const r of rows
      .filter((r) => r.type === "corpo" && r.date <= today)
      .reverse())
      for (const [k] of regions)
        if (r[k] > 0) {
          first[k] ??= r[k];
          latest[k] = r[k];
        }
    const fabric = groups.map((g) => ps.find((p) => category(p) === g));
    const [top, jacket, bottom, shoe, accessory] = fabric;
    const cloth = {
      top: top && tone(top),
      outer: jacket && tone(jacket),
      bottom: bottom && tone(bottom),
      shoe: shoe && tone(shoe),
      short: /short|bermuda/.test(norm(bottom?.title + " " + bottom?.category)),
      boot: /bota|coturno/.test(norm(shoe?.title + " " + shoe?.category)),
      belt:
        accessory &&
        /cinto/.test(norm(accessory.title + " " + accessory.category))
          ? tone(accessory)
          : null,
    };
    const colors = {};
    const tint = (ns, c) => {
      if (c) for (const n of ns) colors["med" + n] = c;
    };
    tint([4, 5, 6, 7, 9, 10], cloth.outer || cloth.top);
    tint([11, 12], cloth.outer);
    tint([8, 13, 14], cloth.bottom);
    if (!cloth.short) tint([15, 16], cloth.bottom);
    const opts = {
      scales: scales(latest, first),
      female,
      angle: camera,
      selected: "med0",
      colors: {},
      outfit: cloth,
      onRotate: (d) => (camera = d),
    };
    const lite =
      matchMedia("(pointer:coarse),(max-width:850px),(display-mode:standalone)")
        .matches || navigator.connection?.saveData;
    queueMicrotask(async () => {
      const el = document.getElementById("dress");
      if (!el) return;
      document.querySelectorAll(".pick").forEach((row) => {
        let start;
        const buttons = row.querySelectorAll("button");
        const group = row.querySelector("small").textContent;
        buttons.forEach((b, i) =>
          b.setAttribute("aria-label", group + (i ? " seguinte" : " anterior")),
        );
        row.ontouchstart = (e) => (start = e.touches[0]);
        row.ontouchend = (e) => {
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.clientX,
            dy = e.changedTouches[0].clientY - start.clientY;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
            buttons[dx < 0 ? 1 : 0].click();
          start = null;
        };
      });
      if (cloth.shoe)
        el.querySelectorAll(".foot").forEach((f) =>
          f.setAttribute("fill", cloth.shoe),
        );
      if (lite) return;
      try {
        const { mount } = await import("./model.js?v=2000");
        if (el.isConnected) cleanup = mount(el, opts);
      } catch {
        if (el.isConnected) el.querySelector("canvas")?.remove();
      }
    });
    const select = (g, p) => {
      const remaining = ps.filter((x) => category(x) !== g);
      if (p && remaining.length >= 8) throw Error("Escolha até oito peças.");
      chosen = remaining.map((x) => x.id);
      if (p) chosen.push(p.id);
      redraw();
    };
    const picker = (g, i) => {
      const arr = pieces.filter(
          (p) =>
            category(p) === g && !["Doada", "Descartada"].includes(p.condition),
        ),
        cur = fabric[i];
      if (!arr.length) return "";
      const cycle = (n) =>
        select(
          g,
          [null, ...arr][
            (arr.indexOf(cur) + 1 + n + arr.length + 1) % (arr.length + 1)
          ],
        );
      return (
        '<div class="pick">' +
        a("‹", () => cycle(-1)) +
        (cur ? tile(cur) : "<span>+</span>") +
        "<div><small>" +
        g +
        "</small><strong>" +
        e(cur?.title || "Nenhum") +
        "</strong>" +
        (cur ? e(stat(cur).status) : "") +
        "</div>" +
        a("›", () => cycle(1)) +
        "</div>"
      );
    };
    const suggest = () => {
      const avail = active.filter(ready).filter((p) => !stat(p).due);
      chosen = [];
      for (const g of groups) {
        const rank = (p) =>
          (season && norm(p.season).includes(norm(season)) ? 5 : 0) +
          (occasion && norm(p.style).includes(norm(occasion)) ? 4 : 0) +
          (chosen.length && /preto|branco|bege|cinza|jeans/.test(norm(p.color))
            ? 2
            : 0) -
          stat(p).uses.length * 0.25 -
          (stat(p).uses[0]?.date === today ? 5 : 0);
        const p = avail
          .filter((p) => category(p) === g)
          .sort((a, b) => rank(b) - rank(a))[0];
        if (p) chosen.push(p.id);
      }
      if (!chosen.length)
        throw Error("Nenhuma peça pronta sem sugestão de lavagem.");
      redraw();
    };
    return wrap(
      "Provador",
      '<div class="fitting"><div><div id="dress">' +
        figure({
          ...opts,
          angle: [0, 90, 180].includes(camera) ? camera : 0,
          colors,
        }) +
        "</div>" +
        controls(
          ...["Frente", "Perfil", "Costas"].map((l, i) =>
            a(l, () => {
              camera = i * 90;
              if (cleanup) cleanup.rotate(camera);
              else redraw();
            }),
          ),
          a(female ? "Modelo feminino" : "Modelo masculino", () => {
            female = !female;
            redraw();
          }),
        ) +
        "<p>Simulação ilustrativa pelas medidas. " +
        (lite ? "Silhueta leve por cores." : "Arraste para girar. ") +
        "Acessórios e fragrâncias aparecem na seleção.</p></div><div>" +
        groups.map(picker).join("") +
        (fabric[4]
          ? "<details><summary>Combinar acessórios</summary>" +
            controls(
              ...pieces
                .filter((p) => category(p) === groups[4] && p !== fabric[4])
                .map((p) =>
                  a(
                    p.title,
                    () => {
                      if (chosen.includes(p.id))
                        chosen = chosen.filter((id) => id !== p.id);
                      else if (chosen.length < 8) chosen.push(p.id);
                      else throw Error("Escolha até oito peças.");
                      redraw();
                    },
                    chosen.includes(p.id) ? "selected" : "",
                  ),
                ),
            ) +
            "</details>"
          : "") +
        controls(
          add(groups[0]),
          a("Limpar", () => navigate([])),
        ) +
        "<details><summary>Sugestão por ocasião e estação</summary>" +
        controls(
          ...["Casual", "Social", "Esporte"].map((l) =>
            a(
              l,
              () => {
                occasion = l;
                redraw();
              },
              l === occasion ? "selected" : "",
            ),
          ),
          ...["Verão", "Inverno", "Outono", "Primavera"].map((l) =>
            a(
              l,
              () => {
                season = l;
                redraw();
              },
              l === season ? "selected" : "",
            ),
          ),
        ) +
        "</details>" +
        controls(
          a("Sugerir combinação", suggest),
          ps.length
            ? a(
                "Salvar look",
                () =>
                  form("Salvar look", "look", fields, {
                    ...snapshot(ps),
                    event: occasion,
                    season,
                  }),
                "primary",
              )
            : "",
        ) +
        (ps.length
          ? controls(
              ps.every(ready)
                ? a("Estou usando", () => quick(ps), "primary") +
                    a("Usar com foto", () => use(ps))
                : "",
              a("Planejar look", () =>
                use(ps, true, plannedDate ? { date: plannedDate } : {}),
              ),
            )
          : "") +
        "</div></div>" +
        rail(ps),
    );
  }
  const selectedGroup =
    view === "calcados"
      ? [groups[3]]
      : view === "acessorios"
        ? groups.slice(4)
        : groups;
  const subset = pieces.filter((p) => selectedGroup.includes(category(p)));
  const item = subset.find((p) => view + ":" + p.id === detail);
  if (item) {
    const p = item,
      s = stat(p),
      bought = purchases(p);
    const measurements = rows.filter(
      (r) => r.type === "corpo" && r.date <= today,
    );
    const since = bought[0]?.date || p.date;
    const diffs = regions.flatMap(([k, l]) => {
      const before = measurements.find((r) => r.date <= since && r[k] > 0),
        after = measurements.find((r) => r[k] > 0);
      return before && after && before !== after
        ? [l + " " + (+after[k] - before[k]).toFixed(1) + " cm"]
        : [];
    });
    return wrap(
      e(p.title),
      controls(
        a("Voltar ao Closet", () => {
          detail = "";
          redraw();
        }),
        a("Editar peça", () =>
          form("Editar peça", "roupa", clothing, p, validatePiece),
        ),
        !bought.length ? buy(p) : "",
        del(
          p,
          rows.some(
            (r) =>
              r.ref === p.id || r.ids?.includes(p.id) || keys(r).includes(p.id),
          ),
        ),
      ) +
        '<div class="itemHero">' +
        tile(p) +
        "<div><h2>" +
        e(s.status) +
        "</h2><p>" +
        e(
          [
            p.brand,
            p.category,
            p.color,
            p.size,
            p.material,
            p.fit,
            p.style,
            p.season,
          ]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</p>" +
        anchor(p) +
        "<p>" +
        e(p.notes) +
        "</p>" +
        s.uses.length +
        " usos · " +
        s.since +
        " desde a limpeza" +
        (s.wash ? " · " + br(s.wash.date) : "") +
        wearButtons([p]) +
        "</div></div>" +
        (diffs.length
          ? "<p>Variação das medidas desde a aquisição · " +
            e(diffs.join(" / ")) +
            "</p>"
          : "") +
        controls(
          a("Adicionar ângulo", () =>
            form(
              "Outra foto",
              "galeria",
              [
                ["title", "Ângulo", "text", true],
                ["photo", "Foto", "photo"],
              ],
              { ref: p.id, area: "Vestuário" },
              (r) => (!r.photo ? "Adicione uma foto." : null),
            ),
          ),
          a("Cuidados", () => {
            bag = [p.id];
            go("lavanderia");
          }),
        ) +
        rows
          .filter((r) => r.type === "galeria" && r.ref === p.id)
          .map((r) => photo(r) + e(r.title))
          .join("") +
        bought.map((l) => lot(p, l)).join("") +
        "<h2>Espelho do tempo</h2>" +
        s.history
          .map((r) =>
            r.type === "vestir"
              ? dayCard(r)
              : "<p>" + br(r.date) + " · " + e(r.title) + "</p>",
          )
          .join(""),
    );
  }
  const filters = ["category", "brand", "color", "size", "season", "status"];
  queueMicrotask(() => {
    const root = document.querySelector(".closetFilters");
    if (!root) return;
    root.oninput = () => {
      const [q, ...values] = [...root.querySelectorAll("input,select")].map(
        (el) => el.value,
      );
      document.querySelectorAll(".closetGrid article").forEach((el, i) => {
        const p = subset[i];
        el.hidden =
          !norm([p.title, p.brand, p.style, p.category].join(" ")).includes(
            norm(q),
          ) ||
          values.some(
            (v, j) => v && v !== (j === 5 ? stat(p).status : p[filters[j]]),
          );
      });
    };
  });
  return wrap(
    view === "calcados"
      ? "Calçados"
      : view === "acessorios"
        ? "Acessórios"
        : "Meu Closet",
    controls(
      add(selectedGroup[0]),
      a("Abrir provador", () => navigate([])),
      a("Lista de desejos", () => go("desejos")),
      a("Cadastro e preços", () => go("roupas")),
    ) +
      '<div class="closetFilters"><input type=search placeholder="Buscar no Closet" aria-label="Buscar no Closet">' +
      filters
        .map(
          (k, i) =>
            '<select aria-label="' +
            k +
            '"><option value="">' +
            ["Categoria", "Marca", "Cor", "Tamanho", "Estação", "Estado"][i] +
            "</option>" +
            [
              ...new Set(
                subset
                  .map((p) => (i === 5 ? stat(p).status : p[k]))
                  .filter(Boolean),
              ),
            ]
              .map((v) => "<option>" + e(v) + "</option>")
              .join("") +
            "</select>",
        )
        .join("") +
      '</div><div class="closetGrid">' +
      subset
        .map(
          (p) =>
            "<article>" +
            tile(p) +
            "<small>" +
            e(category(p)) +
            " · " +
            e(stat(p).status) +
            "</small>" +
            a(p.title, () => {
              detail = view + ":" + p.id;
              redraw();
            }) +
            "<span>" +
            e([p.brand, p.size, p.fit].filter(Boolean).join(" · ")) +
            "</span>" +
            a("Experimentar", () =>
              navigate([
                ...list(chosen).filter((x) => category(x) !== category(p)),
                p,
              ]),
            ) +
            "</article>",
        )
        .join("") +
      "</div>" +
      (!subset.length
        ? "<p>Comece com uma foto e o nome de uma peça. Escolha o grupo para encontrá-la no provador.</p>"
        : ""),
  );
}

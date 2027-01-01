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
let climate,
  why = "";
const conditions = () =>
  climate
    ? climate.city +
      " · " +
      climate.temp +
      " °C" +
      (climate.rain ? " · Chuva" : "")
    : "";
function cityWeather(refresh) {
  const box = document.createElement("dialog");
  box.innerHTML =
    '<header><h2>Clima de hoje</h2><button>Fechar</button></header><p>A consulta envia a cidade e as coordenadas do município ao Open-Meteo. Sem GPS. A seleção dura até fechar ou recarregar o app.</p><form><label>Cidade<input required minlength=3 maxlength=90></label><button>Buscar cidade</button></form><div class="actions"></div><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Dados do Open-Meteo</a>';
  document.body.append(box);
  box.onclose = () => box.remove();
  box.querySelector("button").onclick = () => box.close();
  const out = box.querySelector(".actions");
  async function request(url) {
    const r = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!r.ok) throw Error();
    return r.json();
  }
  box.querySelector("form").onsubmit = async (ev) => {
    ev.preventDefault();
    out.textContent = "Consultando…";
    try {
      const { results } = await request(
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
          encodeURIComponent(box.querySelector("input").value.trim()) +
          "&count=5&language=pt",
      );
      out.textContent = results?.length ? "" : "Cidade não encontrada.";
      for (const city of results || []) {
        const btn = document.createElement("button");
        btn.textContent = [city.name, city.admin1, city.country]
          .filter(Boolean)
          .join(" · ");
        btn.onclick = async () => {
          out.textContent = "Buscando temperatura…";
          try {
            const { current } = await request(
              "https://api.open-meteo.com/v1/forecast?latitude=" +
                Number(city.latitude) +
                "&longitude=" +
                Number(city.longitude) +
                "&current=temperature_2m,precipitation",
            );
            if (!box.isConnected || !Number.isFinite(current.temperature_2m))
              throw Error();
            climate = {
              city: city.name,
              temp: current.temperature_2m,
              rain: current.precipitation > 0,
            };
            box.close();
            refresh();
          } catch {
            out.textContent =
              "Clima indisponível. Escolha a estação no provador.";
          }
        };
        out.append(btn);
      }
    } catch {
      out.textContent = "Não foi possível consultar. Use a estação manual.";
    }
  };
  box.showModal();
}
let layout = 0;
let zoom = 1,
  studio = 0,
  locks = new Set(),
  variant = 0;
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
    climate = undefined;
    locks.clear();
    why = "";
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
  const worn = (r, p) =>
    r.type === "vestir" && ids(r).includes(p.id) && !r.shared?.includes(p.id);
  const owned = (p) => p.owned === "Sim" || purchases(p).length > 0;
  const info = new Map();
  for (const p of pieces) {
    const history = events.filter((r) => ids(r).includes(p.id)),
      uses = history.filter((r) => worn(r, p)),
      wash = history.findIndex((r) => r.clean);
    const since = history
      .slice(0, wash < 0 ? history.length : wash)
      .filter((r) => worn(r, p)).length;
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
          : history[0]?.destinations?.[p.id] ||
            history[0]?.status ||
            "Disponível";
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
  function snapshotUse(r, ps) {
    r.names = ps.map((p) => p.title);
    r.styleColors = ps.map((p) => p.color || "");
    r.pieceGroups = ps.map(category);
    const same = events.filter(
      (x) => x.date === r.date && x.type === "vestir" && x.id !== r.id,
    );
    if (
      same.some(
        (x) =>
          ids(x).length === ps.length && ps.every((p) => ids(x).includes(p.id)),
      ) &&
      !confirm(
        "Este look já foi usado nessa data. Registrar outra utilização completa?",
      )
    )
      return false;
    r.shared = ps
      .filter(
        (p) =>
          stat(p).status === "Em uso" &&
          same.some(
            (x) =>
              ids(x).includes(p.id) &&
              ids(x).length !== 0 &&
              !(
                ids(x).length === ps.length &&
                ps.every((q) => ids(x).includes(q.id))
              ),
          ),
      )
      .map((p) => p.id);
    return true;
  }
  const use = (ps, plan = false, old = {}) => {
    const record = {
      title: ps.map((p) => p.title).join(" · "),
      event: occasion,
      weather: conditions(),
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
      (r) => {
        if (!plan && r.date > today)
          return "Use Planejar look para uma data futura.";
        if (
          plan &&
          rows.some(
            (x) =>
              x.type === "planoLook" &&
              x.id !== r.id &&
              x.date === r.date &&
              ps.some((p) => ids(x).includes(p.id)),
          ) &&
          !confirm(
            "Há peças reservadas em outro look nesse dia. Manter os dois planos?",
          )
        )
          return "Revise a data ou as peças.";
        if (!plan && old.type !== "vestir" && !snapshotUse(r, ps))
          return "Uso repetido cancelado.";
      },
    );
  };
  const quick = (ps, old = {}) => {
    if (!ps.length || !ps.every(ready)) throw Error("Há peças indisponíveis.");
    const entry = {
      ...old,
      ...snapshot(ps),
      ids: ps.map((p) => p.id),
      title: old.title || ps.map((p) => p.title).join(" · "),
      event: old.event || occasion,
      weather: old.weather || conditions(),
      type: "vestir",
      date: today,
      time: ctx.clock(),
      order: Date.now(),
    };
    if (snapshotUse(entry, ps)) return save(entry);
  };
  const change = (ps, status, clean = false, label = "") => {
    if (!ps.length) throw Error("Selecione ao menos uma peça.");
    const allowed = {
      "Já secou": ["Secando"],
      Disponibilizar: ["Guardada", "Em manutenção"],
      "Marcar suja": ["Em uso", "Usada", "Disponível"],
      "Usar de novo": ["Em uso"],
      Lavando: ["Suja", "Usada", "Em uso", "Disponível"],
      Guardar: ["Disponível", "Usada"],
      Manutenção: ["Disponível", "Usada", "Em uso"],
      "Lavei hoje": ["Lavando", "Em uso", "Disponível", "Usada", "Suja"],
      "Limpei hoje": ["Lavando", "Em uso", "Disponível", "Usada", "Suja"],
    };
    if (
      label === "Disponibilizar" &&
      ps.some((p) => p.condition === "Em manutenção")
    )
      throw Error(
        "Edite a condição de manutenção na ficha da peça antes de disponibilizá-la.",
      );
    const invalid = ps.find((p) => !allowed[label]?.includes(stat(p).status));
    if (invalid)
      throw Error(
        invalid.title +
          " · " +
          stat(invalid).status +
          ". Para “" +
          label +
          "”, selecione apenas peças em " +
          allowed[label].join(" ou ") +
          ".",
      );
    if (status === "Lavando" || clean) {
      const tags = [...new Set(ps.map((p) => p.basket).filter(Boolean))];
      const warnings = ps
        .filter((p) => ["À mão", "Profissional"].includes(p.method))
        .map((p) => p.title + " · " + p.method);
      if (tags.length > 1)
        warnings.push("Cestos diferentes: " + tags.join(", "));
      if (
        warnings.length &&
        !confirm(warnings.join("\n") + "\nContinuar mesmo assim?")
      )
        return;
    }
    bag = [];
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
      (r.names && ps.some((p, i) => p.title !== r.names[i])
        ? "<p>Na data · " + e(r.names.join(" / ")) + "</p>"
        : "") +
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
        !planned &&
          r.date === today &&
          ps.some((p) => stat(p).status === "Em uso")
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
        active
          .filter((p) => p.repair && p.repair <= today)
          .map(
            (p) => "<p>Revisar · " + e(p.title) + " · " + br(p.repair) + "</p>",
          )
          .join("") +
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
    queueMicrotask(() => {
      const panel = document.querySelector(".closet");
      const update = () => {
        if (!panel?.isConnected) return;
        const timers = panel.querySelectorAll("[data-end]");
        for (const el of timers) {
          const n = Math.ceil((Number(el.dataset.end) - Date.now()) / 60000);
          el.textContent =
            n > 0 ? " · Faltam " + n + " min" : " · Ciclo concluído";
        }
        if (timers.length) setTimeout(update, 15000);
      };
      update();
    });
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
      controls(
        ...[...new Set(active.map((p) => p.basket).filter(Boolean))].map(
          (tag) =>
            a(tag, () => {
              bag = active
                .filter(
                  (p) =>
                    p.basket === tag &&
                    ["Suja", "Usada", "Em uso"].includes(stat(p).status),
                )
                .map((p) => p.id);
              redraw();
            }),
        ),
      ) +
        (bag.length && list(bag).every((p) => stat(p).status === "Em uso")
          ? a(
              "Definir destino individual",
              () => {
                const batch = list(bag);
                form(
                  "Finalizar utilização",
                  "cuidado",
                  batch.map((p, i) => [
                    "s" + i,
                    p.title,
                    options(["Usada", "Suja", "Disponível", "Em manutenção"]),
                    true,
                  ]),
                  {
                    title: "Finalizar utilização",
                    ids: bag,
                    order: Date.now(),
                    ...Object.fromEntries(
                      batch.map((p, i) => [
                        "s" + i,
                        stat(p).due
                          ? "Suja"
                          : groups.indexOf(category(p)) >= 3
                            ? "Disponível"
                            : "Usada",
                      ]),
                    ),
                  },
                  (r) => {
                    if (r.date !== today) return "Use a data de hoje.";
                    r.destinations = Object.fromEntries(
                      batch.map((p, i) => [p.id, r["s" + i]]),
                    );
                  },
                );
              },
              "primary",
            )
          : "") +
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
              e(
                [
                  p.basket,
                  p.method,
                  p.temperature && p.temperature + " °C",
                  p.care,
                ]
                  .filter(Boolean)
                  .map((v) => " · " + v)
                  .join(""),
              ) +
              (s.status === "Lavando" && s.history[0]?.finish
                ? '<span data-end="' + Number(s.history[0].finish) + '"></span>'
                : "") +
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
                    return change(ps, status, clean, label);
                  },
                  clean ? "primary" : "",
                ),
              ),
              a("Ciclo detalhado", () => {
                const ps = selected();
                if (
                  !ps.length ||
                  ps.some(
                    (p) =>
                      !["Suja", "Usada", "Disponível", "Em uso"].includes(
                        stat(p).status,
                      ),
                  )
                )
                  throw Error(
                    "Selecione peças disponíveis, em uso, usadas ou sujas.",
                  );
                form(
                  "Novo ciclo",
                  "cuidado",
                  [
                    ["minutes", "Duração em minutos", "number", true],
                    ["product", "Produtos utilizados"],
                    ["external", "Lavanderia externa"],
                    ["pickup", "Retirada", "date"],
                    ["amount", "Custo R$", "number"],
                    ["notes", "Manchas e observações", "textarea"],
                  ],
                  {
                    title: "Ciclo de lavagem",
                    status: "Lavando",
                    ids: ps.map((p) => p.id),
                    order: Date.now(),
                    minutes: 60,
                  },
                  (r) => {
                    if (r.date !== today || r.minutes <= 0 || r.amount < 0)
                      return "Confira data, duração e custo.";
                    if (
                      (new Set(ps.map((p) => p.basket)).size > 1 ||
                        ps.some((p) =>
                          ["Profissional", "À mão"].includes(p.method),
                        )) &&
                      !confirm(
                        "Revise os cestos e cuidados especiais. Confirmar ciclo?",
                      )
                    )
                      return "Separe as peças.";
                    r.finish =
                      Date.parse(r.date + "T" + r.time) + 60000 * r.minutes;
                  },
                );
              }),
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
              e(
                [
                  r.title,
                  r.product,
                  r.external,
                  r.pickup,
                  r.amount && "R$ " + r.amount,
                  r.notes,
                ]
                  .filter(Boolean)
                  .join(" · "),
              ) +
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
    const thisMonth = today.slice(0, 7);
    const budget = rows.find(
      (r) => r.type === "orcamentoEstilo" && r.date.startsWith(thisMonth),
    );
    const spending = pieces
      .flatMap(purchases)
      .filter((r) => r.date.startsWith(thisMonth))
      .reduce((n, r) => n + cost(r), 0);
    const totals = active.reduce((s, p) => s + stat(p).spent, 0),
      unused = active.filter((p) => !stat(p).uses.length);
    return wrap(
      "Seu estilo em números",
      controls(
        a("Orçamento do mês", () =>
          form(
            "Orçamento do mês",
            "orcamentoEstilo",
            [["amount", "Limite de compras em R$", "number", true]],
            budget || { title: "Orçamento de estilo" },
            (r) =>
              !r.date.startsWith(thisMonth) || r.amount <= 0
                ? "Use o mês atual e um limite positivo."
                : null,
          ),
        ),
      ) +
        "<p>Compras do mês · " +
        fmt(spending) +
        (budget
          ? " · Saldo " + fmt(Math.round(budget.amount * 100) - spending)
          : "") +
        "</p>" +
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
    const [top, jacket, bottom, shoe] = fabric;
    const cut = (p) =>
      /oversized|ampla|relax/.test(norm(p?.model))
        ? 1.8
        : /slim/.test(norm(p?.model))
          ? -0.45
          : 0;
    const accent = (re) => {
      const p = ps.find(
        (q) =>
          category(q) === "Acessório" &&
          re.test(norm(q.category + " " + q.title)),
      );
      return p ? tone(p) : null;
    };
    const cloth = {
      specs: accent(/oculos/),
      hat: accent(/bone|chapeu/),
      watch: accent(/relogio/),
      ease: cut(jacket || top),
      cut: cut(bottom),
      long: /longa/.test(norm(top?.model)),
      texture: /trico|malha/.test(norm((jacket || top)?.material))
        ? 1
        : /linho|jeans/.test(norm((jacket || top)?.material))
          ? 2
          : 0,
      top: top && tone(top),
      outer: jacket && tone(jacket),
      bottom: bottom && tone(bottom),
      shoe: shoe && tone(shoe),
      short: /short|bermuda/.test(norm(bottom?.title + " " + bottom?.category)),
      boot: /bota|coturno/.test(norm(shoe?.title + " " + shoe?.category)),
      belt: accent(/cinto/),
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
      zoom,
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
      el.dataset.studio = studio;
      el.style.setProperty("--size", zoom);
      if (lite) return;
      if (cleanup && el.querySelector("canvas")) {
        cleanup.dress(opts);
        return;
      }
      try {
        const { mount } = await import("./model.js?v=3000");
        if (el.isConnected && !cleanup) {
          cleanup = mount(el, opts);
          cleanup.dress(opts);
        }
      } catch {
        if (el.isConnected) el.querySelector("canvas")?.remove();
      }
    });
    const select = (g, p) => {
      const remaining = ps.filter((x) => category(x) !== g);
      if (p && remaining.length >= 8) throw Error("Escolha até oito peças.");
      chosen = remaining.map((x) => x.id);
      if (p) chosen.push(p.id);
      else locks.delete(g);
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
        (cur
          ? a(
              locks.has(g) ? "Soltar" : "Fixar",
              () => {
                if (locks.has(g)) locks.delete(g);
                else locks.add(g);
                redraw();
              },
              locks.has(g) ? "selected" : "",
            )
          : "") +
        "</div>"
      );
    };
    const suggest = () => {
      const target = climate
        ? climate.temp < 17
          ? "Inverno"
          : climate.temp > 25
            ? "Verão"
            : season
        : season;
      why = [
        "Disponibilidade e usos recentes",
        target,
        occasion,
        conditions(),
        variant === 2
          ? "Prioridade às menos usadas"
          : variant === 1
            ? "Alternativas à seleção anterior"
            : "Preferência por favoritas e tons neutros",
      ]
        .filter(Boolean)
        .join(" · ");
      const avail = active.filter(ready).filter((p) => !stat(p).due);
      chosen = ps
        .filter((p) => locks.has(category(p)) && ready(p))
        .map((p) => p.id);
      for (const g of groups) {
        if (list(chosen).some((p) => category(p) === g)) continue;
        if (
          chosen.length >= 8 ||
          (g === "Sobreposição" && climate?.temp > 25 && !climate.rain)
        )
          continue;
        const rank = (p) =>
          (climate?.rain &&
          /impermeavel|bota/.test(norm(p.material + " " + p.category))
            ? 4
            : 0) +
          (target && norm(p.season).includes(norm(target)) ? 5 : 0) +
          (occasion && norm(p.style).includes(norm(occasion)) ? 4 : 0) +
          (chosen.length && /preto|branco|bege|cinza|jeans/.test(norm(p.color))
            ? 2
            : 0) -
          stat(p).uses.length * (variant === 2 ? 2 : 0.25) -
          (stat(p).uses[0]?.date === today ? 5 : 0) +
          (p.starred ? 2 : 0) +
          (variant === 1 && !ps.includes(p) ? 8 : 0);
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
        controls(
          a("−", () => {
            zoom = Math.max(0.8, zoom - 0.2);
            redraw();
          }),
          a("+", () => {
            zoom = Math.min(1.8, zoom + 0.2);
            redraw();
          }),
          a(["Luz de estúdio", "Luz clara", "Luz editorial"][studio], () => {
            studio = (studio + 1) % 3;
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
          ps.length
            ? a("Mesa de composição", async () => {
                const { atelier } = await import("./atelier.js");
                return atelier(ctx, ps, "board", tone);
              })
            : "",
          add(groups[0]),
          a("Limpar", () => navigate([])),
        ) +
        controls(
          a("Consultar clima", () => cityWeather(redraw)),
          climate
            ? a("Limpar clima", () => {
                climate = null;
                why = "";
                redraw();
              })
            : "",
        ) +
        (climate
          ? "<p>" +
            e(conditions()) +
            " · <a href='https://open-meteo.com/' rel='noreferrer' target='_blank'>Open-Meteo</a></p>"
          : "") +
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
          a("Sugerir combinação", () => {
            variant = 0;
            suggest();
          }),
          a("Variar", () => {
            variant = 1;
            suggest();
          }),
          a("Redescobrir", () => {
            variant = 2;
            suggest();
          }),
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
        (why ? "<p>" + e(why) + "</p>" : "") +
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
    const equipment = {
      Calçado: [
        ["eu", "Numeração EU"],
        ["us", "Numeração US"],
        ["foot", "Comprimento do pé (cm)", "number"],
        ["inside", "Comprimento interno (cm)", "number"],
        ["sole", "Desgaste do solado"],
        ["waterproof", "Impermeabilização", "date"],
        ["laces", "Cadarços e palmilhas"],
        ["limitKm", "Limite pessoal em km", "number"],
      ],
      Acessório: [
        ["mechanism", "Mecanismo ou tipo de lente"],
        ["frame", "Pulseira ou armação"],
        ["battery", "Troca de bateria", "date"],
        ["service", "Revisão", "date"],
        ["resistance", "Resistência informada"],
      ],
      Fragrância: [
        ["family", "Família olfativa"],
        ["opening", "Notas de saída"],
        ["heart", "Notas de corpo"],
        ["baseNote", "Notas de fundo"],
        ["volume", "Volume inicial em ml", "number"],
        ["dose", "Consumo por uso em ml", "number"],
        ["longevity", "Fixação percebida"],
        ["climate", "Clima preferido"],
        [
          "inventory",
          "Produto do estoque",
          options([]).concat(
            rows
              .filter((x) => x.type === "produto")
              .map((x) => [x.id, x.title]),
          ),
        ],
      ],
    }[category(p)] || [
      ["chest", "Peito da peça (cm)", "number"],
      ["waist", "Cintura da peça (cm)", "number"],
      ["shoulders", "Ombros (cm)", "number"],
      ["stretch", "Elasticidade"],
    ];
    const attributes = [
      ...equipment,
      ["collection", "Coleção pessoal"],
      ["finish", "Acabamento e conservação"],
      ["repair", "Próximo cuidado", "date"],
      ["returnBy", "Prazo para troca", "date"],
      ["warranty", "Garantia até", "date"],
      ["invoice", "Link da nota fiscal", "url"],
      ["expected", "Usos previstos", "number"],
    ];
    const extras = attributes
      .filter(([key]) => p[key])
      .map(
        ([key, label]) =>
          "<p>" +
          label +
          " · " +
          e(key === "inventory" ? byId.get(p[key])?.title : p[key]) +
          "</p>",
      )
      .join("");
    const km = rows
      .filter((x) => x.type === "distancia" && x.ref === p.id)
      .reduce((n, x) => n + (+x.km || 0), 0);
    const slack = [
      ["waist", "med6", "Cintura"],
      ["chest", "med5", "Peito"],
      ["shoulders", "med4", "Ombros"],
    ]
      .map(([k, m, title]) => {
        const current = measurements.find((x) => x[m] > 0);
        if (!(+p[k] > 0 && current)) return "";
        const v = p[k] - current[m];
        return (
          "<p>" +
          title +
          " · folga de " +
          v.toFixed(1) +
          " cm · " +
          (v < 0
            ? "possivelmente apertada"
            : v < 4
              ? "ajustada"
              : v < 10
                ? "regular"
                : v < 16
                  ? "relaxada"
                  : "ampla") +
          "</p>"
        );
      })
      .join("");
    return wrap(
      e(p.title),
      controls(
        p.photo
          ? a("Estúdio de fotos", async () => {
              const { atelier } = await import("./atelier.js");
              return atelier(ctx, [p], "photo", tone);
            })
          : "",
        a("Ficha técnica", () =>
          form("Ficha técnica", "roupa", attributes, p, (r) =>
            attributes.some(([key, , type]) => type === "number" && r[key] < 0)
              ? "Revise os valores."
              : null,
          ),
        ),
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
        (extras || slack
          ? "<details open><summary>Ficha técnica</summary>" +
            extras +
            slack +
            (slack
              ? "<small>Estimativa por diferença de medidas. Confira o corte e a elasticidade.</small>"
              : "") +
            "</details>"
          : "") +
        (category(p) === "Calçado"
          ? "<p>" +
            km.toFixed(1) +
            " km " +
            (p.limitKm && km >= p.limitKm ? " · Revise o desgaste" : "") +
            "</p>" +
            a("Somar distância", () =>
              form(
                "Distância percorrida",
                "distancia",
                [["km", "Quilômetros", "number", true]],
                { title: p.title, ref: p.id },
                (r) => (r.km > 0 ? null : "Informe a distância."),
              ),
            )
          : "") +
        (p.volume && p.dose
          ? "<p>Saldo estimado · " +
            Math.max(0, p.volume - p.dose * s.uses.length).toFixed(1) +
            " ml</p>"
          : "") +
        (!owned(p)
          ? "<p>" +
            active.filter(
              (x) => category(x) === category(p) && tone(x) === tone(p),
            ).length +
            " peças do mesmo grupo e cor aproximada · " +
            saved.filter(
              (r) =>
                !keys(r).includes(p.id) &&
                !list(keys(r)).some((x) => category(x) === category(p)),
            ).length +
            " looks com espaço para este grupo" +
            (p.expected && p.price
              ? " · " + fmt((100 * p.price) / p.expected) + " por uso previsto"
              : "") +
            "</p>"
          : "") +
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
    let page = 0;
    const cards = [...document.querySelectorAll(".closetGrid article")];
    const pager = document.querySelector(".closetPager");
    function update() {
      let total = 0;
      const [q, ...values] = [...root.querySelectorAll("input,select")].map(
        (el) => el.value,
      );
      cards.forEach((el, i) => {
        const p = subset[i];
        el.hidden =
          !norm(
            [
              p.title,
              p.brand,
              p.style,
              p.category,
              p.collection,
              p.starred ? "favorita" : "",
            ].join(" "),
          ).includes(norm(q)) ||
          values.some(
            (v, j) => v && v !== (j === 5 ? stat(p).status : p[filters[j]]),
          );
        if (!el.hidden) el.hidden = Math.floor(total++ / 24) !== page;
      });
      pager.hidden = total <= 24;
      pager.querySelector("span").textContent =
        page + 1 + " / " + Math.ceil(total / 24);
      pager.firstElementChild.disabled = page === 0;
      pager.lastElementChild.disabled = (page + 1) * 24 >= total;
    }
    root.oninput = () => {
      page = 0;
      update();
    };
    pager.firstElementChild.onclick = () => {
      page--;
      update();
      root.scrollIntoView();
    };
    pager.lastElementChild.onclick = () => {
      page++;
      update();
      root.scrollIntoView();
    };
    update();
  });
  return wrap(
    view === "calcados"
      ? "Calçados"
      : view === "acessorios"
        ? "Acessórios"
        : "Meu Closet",
    controls(
      add(selectedGroup[0]),
      a(["Grade", "Lista", "Galeria"][layout], () => {
        layout = (layout + 1) % 3;
        redraw();
      }),
      a("Favoritas", () => {
        const el = document.querySelector(".closetFilters input");
        el.value = "favorita";
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }),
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
      '</div><div class="closetGrid layout' +
      layout +
      '">' +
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
            a(p.starred ? "★ Favorita" : "☆ Favoritar", () =>
              save({ ...p, starred: !p.starred }),
            ) +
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
      '<div class="closetPager" hidden><button>Voltar</button> <span></span> <button>Avançar</button></div>' +
      (!subset.length
        ? "<p>Comece com uma foto e o nome de uma peça. Escolha o grupo para encontrá-la no provador.</p>"
        : ""),
  );
}

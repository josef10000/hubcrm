import { menu } from "./essential.js";
import { icons as ic } from "./icons.js";
import { figure, regions, scales } from "./figure.js";
import { lens } from "./lens.js";
let rotation = 0,
  frame = 0;
function turn(n, opts) {
  cancelAnimationFrame(frame);
  const host = document.querySelector("#anatomy");
  const start = angle + rotation;
  const delta = ((((n - start) % 360) + 540) % 360) - 180;
  angle = n;
  rotation = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("#camera button").forEach((b, i) => {
    if (i > 2) return;
    b.classList.toggle("selected", i === n / 90);
    b.setAttribute("aria-pressed", String(i === n / 90));
    b.removeAttribute("aria-current");
  });
  if (!dispose?.rotate || !host.querySelector("canvas")) {
    host.innerHTML = figure({ ...opts, angle: n });
    if (!reduce)
      host
        .querySelector("svg")
        ?.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 180 });
    return;
  }
  const model = dispose,
    begin = performance.now();
  function step(now) {
    if (model !== dispose || !host.isConnected) return;
    const t =
      reduce || !delta ? 1 : Math.max(0, Math.min(1, (now - begin) / 460));
    const current = start + delta * t * t * (3 - 2 * t);
    rotation = t === 1 ? 0 : current - angle;
    model.rotate(t === 1 ? n : current);
    if (t < 1) frame = requestAnimationFrame(step);
  }
  frame = requestAnimationFrame(step);
}
let key = "med6",
  angle = 0,
  female = false,
  layer = "Medidas",
  lite = false,
  dispose,
  month = "",
  asOf = "",
  since = "";
const fmt = (n) => Number(n.toFixed(2)).toLocaleString("pt-BR"),
  br = (d) => d.split("-").reverse().join("/"),
  days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const values = (rows, k) =>
  rows.filter((x) => x.type === "corpo" && Number(x[k]) > 0);
const sample = (rows, end) =>
  Object.fromEntries(
    regions.map(([k]) => [k, values(rows, k).find((x) => x.date <= end)?.[k]]),
  );
const record = (n, unit = " cm") => (n > 0 ? fmt(+n) + unit : "—");
const layers = [
  "Medidas",
  "Evolução",
  "Metas",
  "Simetria",
  "Treinos",
  "Recuperação",
  "Cuidados",
  "Fotos",
];
const signal = ["#43777b", "#468b87", "#68be96", "#c1e988", "#ffbb72"];
function chart(list, k) {
  if (list.length < 2)
    return "<p>Registre duas medidas nesta região para ver a curva.</p>";
  const points = list.slice().reverse(),
    low = Math.min(...points.map((x) => +x[k])),
    high = Math.max(...points.map((x) => +x[k]));
  const coords = points.map((r, i) => [
    10 +
      300 *
        (days(list[0].date, points[0].date)
          ? days(r.date, points[0].date) / days(list[0].date, points[0].date)
          : i / (points.length - 1)),
    high === low ? 48 : 84 - (70 * (r[k] - low)) / (high - low),
  ]);
  return (
    '<svg class=curve viewBox="0 0 320 100" role=img aria-label="Histórico de medidas"><path d="M0 15H320 M0 50H320 M0 85H320" stroke="#ffffff19"/><polyline points="' +
    coords.map((p) => p.join(",")).join(" ") +
    '" fill="none" stroke="#a8f4c6" stroke-width="2.5"/>' +
    coords
      .map(
        ([x, y], i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="4" fill="#cafda3"><title>' +
          br(points[i].date) +
          " · " +
          record(+points[i][k]) +
          "</title></circle>",
      )
      .join("") +
    "</svg>"
  );
}
function ratio(goal, val) {
  if (!goal || !val) return null;
  const start = +goal.initial,
    target = +goal.target;
  return Math.round(
    Math.max(
      0,
      Math.min(
        100,
        start === target
          ? val === target
            ? 100
            : 0
          : (100 * (val - start)) / (target - start),
      ),
    ),
  );
}
function radar(rows) {
  const stats = regions
    .map(([k, l]) => [
      l,
      ratio(
        rows.find((r) => r.type === "metaCorpo" && r.region === k),
        values(rows, k)[0]?.[k],
      ),
    ])
    .filter((r) => r[1] != null);
  if (stats.length < 3)
    return "<p>Defina metas em três regiões para gerar o radar.</p>";
  const pt = (i, r) =>
    [
      160 + r * Math.sin((i * 2 * Math.PI) / stats.length),
      120 - r * Math.cos((i * 2 * Math.PI) / stats.length),
    ].join(",");
  const poly = (r) => stats.map(([, v], i) => pt(i, r ?? v * 0.85)).join(" ");
  return (
    '<svg class=radar viewBox="0 0 320 248" role=img aria-label="Progresso das metas">' +
    [21, 42, 63, 85]
      .map(
        (n) =>
          '<polygon points="' + poly(n) + '" fill="none" stroke="#74969755"/>',
      )
      .join("") +
    '<polygon points="' +
    poly() +
    '" fill="#72eeb949" stroke="#aef4b8"/>' +
    stats
      .map(
        ([, v], i) =>
          '<text x="' +
          pt(i, 103).split(",")[0] +
          '" y="' +
          pt(i, 103).split(",")[1] +
          '" text-anchor="middle" fill="#fff" font-size="10">' +
          (i + 1) +
          "</text>",
      )
      .join("") +
    "</svg>" +
    stats
      .map(([n, v], i) => "<p>" + (i + 1) + " · " + n + " — " + v + "%</p>")
      .join("")
  );
}
function calendar(rows, today, a, rerender) {
  const d = new Date((month || today.slice(0, 7)) + "-01T12:00Z");
  const move = (n) => {
    d.setUTCMonth(d.getUTCMonth() + n);
    month = d.toISOString().slice(0, 7);
    rerender();
  };
  const m = d.toISOString().slice(0, 7);
  const length = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return (
    "<div class=controls>" +
    a("Anterior", () => move(-1)) +
    "<b>" +
    d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) +
    "</b>" +
    a("Próximo", () => move(1)) +
    "</div><div class=dates>" +
    ["D", "S", "T", "Q", "Q", "S", "S"]
      .map((t) => "<small>" + t + "</small>")
      .join("") +
    "<span></span>".repeat(d.getUTCDay()) +
    Array.from({ length }, (_, i) => {
      const date = m + "-" + String(i + 1).padStart(2, "0");
      const has = rows.some((x) => x.type === "corpo" && x.date === date);
      return a(
        i + 1,
        () => {
          asOf = date;
          since = "";
          layer = "Medidas";
          rerender();
        },
        has ? "selected" : "",
      );
    }).join("") +
    "</div><p>Dias de avaliação destacados. Selecione uma data para consultar as últimas medidas até esse dia.</p>"
  );
}
export function digital(ctx) {
  const { rows, today, action: a, form, esc: e, remove, redraw, go } = ctx;
  const end = asOf || today,
    valid = rows.filter((x) => x.date <= end),
    range = valid.filter((x) => !since || x.date >= since);
  const label = Object.fromEntries(regions)[key];
  const vals = values(range, key),
    last = vals[0],
    now = +last?.[key],
    first = +vals.at(-1)?.[key],
    delta = now - first;
  const goal = valid.find((r) => r.type === "metaCorpo" && r.region === key),
    progress = ratio(goal, now);
  const trainings = (k) =>
    range.filter((x) => x.type === "treino" && x.region === k);
  const linked = (k, t) =>
    range.filter(
      (x) =>
        (t ? x.type === t : x.photo) &&
        (x.region === k ||
          x.zona?.trim().toLowerCase() ===
            Object.fromEntries(regions)[k].toLowerCase()),
    );
  const compareKey = (k) =>
    +k.slice(3) > 8 ? "med" + (+k.slice(3) + (+k.slice(3) % 2 ? 1 : -1)) : null;
  const colors = {};

  const base = Object.fromEntries(
    regions.map(([k]) => [k, values(range, k).at(-1)?.[k]]),
  );
  const actual = sample(range, end);
  for (const [k] of regions) {
    const n = +actual[k],
      tr = trainings(k).filter((x) => days(end, x.date) < 28),
      other = +actual[compareKey(k)];

    let heat =
      layer === "Treinos"
        ? tr.length
        : layer === "Fotos"
          ? linked(k).length
          : layer === "Cuidados"
            ? linked(k, "estetica").length
            : 0;
    if (heat) colors[k] = signal[Math.min(4, heat)];
    if (layer === "Metas") {
      const v = ratio(
        valid.find((r) => r.type === "metaCorpo" && r.region === k),
        n,
      );
      if (v != null) colors[k] = signal[Math.min(3, Math.floor(v / 25))];
    }
    if (layer === "Evolução" && base[k] && n !== +base[k])
      colors[k] = n > base[k] ? "#7cdbc3" : "#afadf5";
    if (layer === "Recuperação" && trainings(k).length)
      colors[k] = signal[Math.max(0, 4 - days(end, trainings(k)[0].date))];
    if (layer === "Simetria" && other && n)
      colors[k] = n > other ? "#79e4c7" : "#abb5ea";
  }
  colors[key] = "#ccf39a";
  const opts = {
    angle,
    female,
    colors,
    selected: key,
    scales: scales(actual, base),
    onRotate: (deg) => {
      cancelAnimationFrame(frame);
      rotation = deg - angle;
    },
  };
  const pick = (k) => {
    if (k === key || !regions.some(([name]) => name === k)) return;
    key = k;
    redraw("region");
  };
  const timeline = Array.from(
    new Set(
      rows
        .filter(
          (x) =>
            x.type === "corpo" &&
            x.date <= today &&
            (!since || x.date >= since),
        )
        .map((x) => x.date),
    ),
  ).sort();
  const measure = () =>
    form(
      "Medir · " + label,
      "corpo",
      [
        [key, "Centímetros", "number", true],
        ["photo", "Foto", "photo"],
        ["notes", "Observações", "textarea"],
      ],
      {
        date: end,
        region: key,
        pose: angle === 180 ? "Costas" : angle === 90 ? "Perfil" : "Frente",
      },
      (r) => {
        r.title = label + " · " + fmt(+r[key]) + " cm";
        return r[key] > 0 ? null : "Informe uma medida positiva.";
      },
    );
  const target = () =>
    form(
      "Meta · " + label,
      "metaCorpo",
      [
        ["initial", "Ponto de partida (cm)", "number", true],
        ["target", "Objetivo (cm)", "number", true],
        ["deadline", "Prazo", "date"],
      ],
      goal || { region: key, initial: now || "", date: end },
      (r) => {
        r.title = label + " · " + r.target + " cm";
        return r.initial > 0 && r.target > 0 && r.target !== r.initial
          ? null
          : "Informe medidas positivas e diferentes.";
      },
    );
  const tr = trainings(key),
    peer = compareKey(key),
    list = linked(key, "estetica");
  const info = {
    Medidas: "Toque no corpo ou escolha uma região.",
    Evolução:
      "Verde indica aumento e lilás indica redução. Forma ilustrativa, limitada a 12% de variação.",
    Metas: "O tom fica mais claro conforme a medida se aproxima da meta.",
    Simetria:
      "Comparação entre lados com medidas disponíveis. Datas podem variar.",
    Treinos:
      "Últimos 28 dias do intervalo. Tons quentes indicam mais exercícios registrados.",
    Recuperação:
      "Tons quentes indicam treinos recentes. O tempo decorrido não mede recuperação muscular.",
    Fotos: "Regiões com mais imagens recebem tons mais quentes.",
    Cuidados: "Tons quentes indicam mais cuidados registrados por região.",
  };
  let detail = chart(vals, key);
  if (layer === "Simetria")
    detail = peer
      ? "<h3>" +
        Object.fromEntries(regions)[peer] +
        "</h3>" +
        record(+actual[peer]) +
        "<p>" +
        (now && actual[peer]
          ? "Diferença de " +
            fmt(Math.abs(now - actual[peer])) +
            " cm · " +
            br(values(valid, peer)[0].date)
          : "Meça os dois lados para comparar.") +
        "</p>"
      : "<p>Selecione braço, antebraço, coxa ou panturrilha.</p>";
  if (["Treinos", "Recuperação"].includes(layer))
    detail =
      "<h3>" +
      (tr.length
        ? days(end, tr[0].date) + " dias desde o último treino"
        : "Sem treino vinculado") +
      "</h3>" +
      tr
        .slice(0, 4)
        .map(
          (x) =>
            "<p>" +
            br(x.date) +
            " · " +
            e(x.title) +
            " · " +
            record(+x.kg, " kg") +
            "</p>",
        )
        .join("") +
      (tr.some((r) => +r.kg > 0)
        ? "<details><summary>Recordes de carga</summary>" +
          Array.from(new Set(tr.filter((x) => +x.kg > 0).map((r) => r.title)))
            .map((t) => {
              const best = tr
                .filter((x) => x.title === t && +x.kg > 0)
                .sort((x, y) => y.kg - x.kg)[0];
              return (
                "<p>" +
                e(t) +
                " · " +
                fmt(+best.kg) +
                " kg · " +
                br(best.date) +
                "</p>"
              );
            })
            .join("") +
          "</details>"
        : "") +
      a("Abrir treinos", () => go("treino"));
  if (layer === "Cuidados")
    detail =
      list
        .map(
          (x) =>
            "<p>" +
            br(x.date) +
            " · " +
            e(x.title) +
            " · " +
            e(rows.find((y) => y.id === x.ref)?.title || "Sem produto") +
            "</p>",
        )
        .join("") + a("Registrar cuidado", () => go("estetica"));
  if (layer === "Metas") detail = radar(valid);
  if (layer === "Fotos")
    detail =
      "<p>" + linked(key).length + " imagens vinculadas a esta região.</p>";
  const mobile =
    matchMedia(
      "(max-width: 850px), (display-mode: standalone), (pointer: coarse)",
    ).matches ||
    navigator.standalone ||
    navigator.connection?.saveData;
  const three = !mobile && !lite;
  queueMicrotask(() =>
    activate(three, { ...opts, onSelect: pick }, redraw, timeline),
  );
  const layerButton = (l) =>
    a(
      l,
      () => {
        layer = l;
        redraw();
      },
      layer === l ? "selected" : "",
    );
  const visible = ["Medidas", "Evolução", "Metas", "Fotos"];
  const regionList = (start, end) =>
    regions
      .slice(start, end)
      .map(([k, l]) => a(l, () => pick(k), k === key ? "selected" : ""))
      .join("");
  return (
    "<section class=digital><header><div><small>SAÚDE · " +
    br(end) +
    "</small><h1>Corpo Digital</h1></div><div class=controls>" +
    menu(
      "bodyActions",
      "Opções do corpo",
      (range.length
        ? a(
            "Evolution Replay",
            async () => {
              const { replay } = await import("./replay.js");
              replay(range, key, female);
            },
            "primary",
          )
        : "") +
        a("Relatório mensal", () => printReport(ctx)) +
        a("Retrospectiva", () => go("retrospectiva")),
    ) +
    '</div></header><div class="controls tabs">' +
    visible.map(layerButton).join("") +
    menu(
      "otherLayers",
      "Mais camadas",
      layers
        .filter((l) => !visible.includes(l))
        .map(layerButton)
        .join(""),
      (visible.includes(layer) ? "Mais" : layer) + ic.ChevronDown,
      visible.includes(layer) ? "" : "selected",
    ) +
    "</div><div class=lab><div class=stage><div class=controls>" +
    menu(
      "camera",
      "Perspectiva",
      [0, 90, 180]
        .map((n, i) =>
          a(
            ["Frente", "Perfil", "Costas"][i],
            () => {
              turn(n, opts);
            },
            angle === n ? "selected" : "",
          ),
        )
        .join("") +
        '<button type="button" data-zoom="1">Aproximar</button><button type="button" data-zoom="-1">Afastar</button>' +
        a(
          "Restaurar câmera",
          () => {
            turn(0, opts);
          },
          "resetCamera",
        ) +
        a(female ? "Feminino" : "Masculino", () => {
          female = !female;
          redraw();
        }) +
        (!mobile
          ? a(three ? "Usar 2D" : "Ativar 3D", () => {
              lite = !lite;
              redraw();
            })
          : "") +
        "",
      ic.Camera + ic.ChevronDown,
    ) +
    "</div><div id=anatomy>" +
    figure(opts) +
    "</div><small id=modelState>" +
    (three ? "Preparando 3D…" : "Mapa vetorial · proporções ilustrativas") +
    "</small></div><div class=reading>" +
    "<small>" +
    layer.toUpperCase() +
    " · CM</small><h2>" +
    menu(
      "regions",
      "Escolher região",
      '<input type=search aria-label="Buscar região" placeholder="Buscar região"><small>Tronco</small>' +
        regionList(0, 6) +
        "<small>Braços</small>" +
        regionList(6, 10) +
        "<small>Pernas</small>" +
        regionList(10, 14),
      label + ic.ChevronDown,
    ) +
    "</h2><div class=number>" +
    record(now) +
    "</div><p>" +
    (last
      ? br(last.date) +
        (vals.length > 1
          ? " · " +
            (delta > 0 ? "+" : "") +
            fmt(delta) +
            " cm desde " +
            br(vals.at(-1).date)
          : "")
      : "Sem medida neste intervalo") +
    "</p>" +
    detail +
    (goal
      ? "<p>Meta de " +
        record(+goal.target) +
        (goal.deadline ? " até " + br(goal.deadline) : "") +
        (progress != null ? " · " + progress + "%" : "") +
        '</p><progress max=100 value="' +
        (progress || 0) +
        '"></progress>'
      : "") +
    "<div class=actions>" +
    a("Medir agora", measure, "primary") +
    a(goal ? "Editar meta" : "Definir meta", target) +
    (goal ? a("Excluir meta", () => remove(goal), "danger") : "") +
    "</div><p>" +
    info[layer] +
    "</p></div></div>" +
    (timeline.length >= 2
      ? "<label class=scrub>Histórico corporal · " +
        br(end) +
        '<input type=range id=scrubber min=0 max="' +
        (timeline.length - 1) +
        '" value="' +
        Math.max(0, timeline.filter((x) => x <= end).length - 1) +
        '"><span>' +
        br(timeline[0]) +
        " — " +
        br(timeline.at(-1)) +
        "</span></label>"
      : "") +
    (layer === "Fotos" ? lens({ ...ctx, key, label, female }, figure) : "") +
    '<details class="period"><summary>Período e filtros</summary><div class=range><label>De<input type=date id=bodyStart value="' +
    since +
    '" max="' +
    end +
    '"></label><label>Até<input type=date id=bodyEnd value="' +
    end +
    '" min="' +
    since +
    '" max="' +
    today +
    '"></label>' +
    a("Todo o período", () => {
      since = asOf = "";
      redraw();
    }) +
    "</div></details>" +
    "<details><summary>Calendário de avaliações</summary>" +
    calendar(rows, today, a, () => {
      redraw();
      document.querySelector(".digital > details:not(.period)").open = true;
    }) +
    "</details><details><summary>Histórico · " +
    label +
    "</summary>" +
    vals
      .map(
        (x) =>
          "<div class=row>" +
          br(x.date) +
          " · " +
          record(+x[key]) +
          " " +
          e(x.notes) +
          "</div>",
      )
      .join("") +
    "</details></section>"
  );
}

export function release() {
  cancelAnimationFrame(frame);
  dispose?.();
  dispose = null;
}
async function activate(three, opts, redraw, timeline) {
  const scrub = document.querySelector("#scrubber");
  if (scrub) {
    scrub.oninput = () =>
      (scrub.nextElementSibling.textContent = br(timeline[+scrub.value]));
    scrub.onchange = () => {
      asOf = timeline[+scrub.value];
      redraw();
    };
  }
  const host = document.querySelector("#anatomy");
  if (!host) return;
  const from = document.querySelector("#bodyStart"),
    to = document.querySelector("#bodyEnd");
  from.onchange = () => {
    if (from.validity.valid) {
      since = from.value;
      redraw();
    }
  };
  to.onchange = () => {
    if (to.validity.valid) {
      asOf = to.value;
      redraw();
    }
  };
  host.onclick = (ev) => {
    if (ev.target.dataset.region) opts.onSelect(ev.target.dataset.region);
  };
  const regionPanel = document.querySelector("#regions");
  if (regionPanel) {
    const preview = (k) => {
      if (three && dispose?.update)
        dispose.update(
          k
            ? {
                ...opts,
                selected: k,
                colors: { ...opts.colors, [k]: "#ccffad" },
              }
            : opts,
        );
      else
        host
          .querySelectorAll("[data-region]")
          .forEach(
            (node) =>
              (node.style.filter =
                node.dataset.region === k ? "brightness(1.5)" : ""),
          );
    };
    const buttons = [...regionPanel.querySelectorAll("button")];
    regionPanel.onpointerover = (ev) => {
      if (ev.pointerType === "mouse")
        preview(regions[buttons.indexOf(ev.target)]?.[0]);
    };
    regionPanel.onpointerleave = () => preview();
    regionPanel.addEventListener("toggle", () => {
      if (!regionPanel.matches(":popover-open") && regionPanel.isConnected)
        preview();
    });
  }
  if (!three) return;
  if (dispose?.update && host.querySelector("canvas")) {
    dispose.update(opts);
    return;
  }
  try {
    const { mount } = await import("./model.js?v=10000");
    if (!host.isConnected) return;
    dispose = mount(host, { ...opts, angle: angle + rotation });
    document.querySelector("#modelState").textContent =
      "Arraste para girar · proporções ilustrativas";
  } catch {
    if (host.isConnected) {
      lite = true;
      host.innerHTML = figure(opts);
      document.querySelector("#modelState").textContent =
        "Modo leve · 3D indisponível neste navegador";
    }
  }
}
export function moviePanel(data, a, visible) {
  const play = async () => {
    const host = document.querySelector("#screening");
    if (!host || host.dataset.loading) return;
    host.dataset.loading = "1";
    release();
    const include =
      !document.body.classList.contains("discreet") &&
      document.querySelector("#includePhotos").checked;
    host.textContent = "Preparando retrospectiva…";
    try {
      const { show } = await import("./movie.js?v=10000");
      delete host.dataset.loading;
      if (!host.isConnected) return;
      const chapters = [
        ...document.querySelectorAll(".movieOptions [data-kind]:checked"),
      ].map((el) => el.dataset.kind);
      const chosen = new Set(
        [
          ...document.querySelectorAll(".movieOptions [data-photo]:checked"),
        ].map((el) => visible[+el.dataset.photo]),
      );
      const rows = data.map((x) => ({
        ...x,
        photo: include && chosen.has(x) ? x.photo : undefined,
      }));
      const first = Object.fromEntries(
        regions.map(([k]) => [
          k,
          rows.find((x) => x.type === "corpo" && x[k] > 0)?.[k],
        ]),
      );
      dispose = show(
        host,
        rows,
        (x) => figure({ female, scales: scales(x, first) }),
        { chapters, format: document.querySelector("#rpFormat").value },
      );
      host.scrollIntoView({ block: "nearest" });
    } catch {
      delete host.dataset.loading;
      host.textContent =
        "Não foi possível abrir a retrospectiva. Confira a conexão.";
    }
  };
  return (
    "<section class=cinematic><small>EVOLUTION REPLAY</small><h2>Seu período em movimento</h2>" +
    (data.length
      ? a("Reviver período", async () => {
          const { replay } = await import("./replay.js");
          replay(data, key, female);
        }) +
        '<details><summary>Personalizar capítulos e formato</summary><div class=movieOptions><select id=rpFormat aria-label="Formato do filme"><option>Automático</option><option>Vertical</option><option>Horizontal</option></select>' +
        ["Corpo", "Treinos", "Leitura", "Diário", "Metas", "Estilo"]
          .map(
            (l, i) =>
              '<label><input type=checkbox data-kind="' +
              l +
              '" ' +
              (i < 3 ? "checked" : "") +
              ">" +
              l +
              "</label>",
          )
          .join("") +
        "<label><input type=checkbox id=includePhotos " +
        (document.body.classList.contains("discreet") ? "disabled" : "") +
        "> Incluir fotos selecionadas</label>" +
        (document.body.classList.contains("discreet")
          ? ""
          : visible
              .map(
                (x, i) =>
                  '<label><input type=checkbox data-photo="' +
                  i +
                  '" ' +
                  (i < 4 ? "checked" : "") +
                  ">" +
                  br(x.date) +
                  " · Foto " +
                  (i + 1) +
                  "</label>",
              )
              .join("")) +
        "</div></details>" +
        a("Assistir retrospectiva", play, "primary") +
        "<div id=screening></div>"
      : "<p>Selecione um período com registros para assistir.</p>") +
    "</section>"
  );
}
function countLabel(n, one, many) {
  return n + " " + (n === 1 ? one : many);
}
function printReport(ctx) {
  const box = document.querySelector("dialog");
  box.innerHTML =
    '<h2>Relatório corporal</h2><label>Mês<input type=month value="' +
    (month || (asOf || ctx.today).slice(0, 7)) +
    '"></label><article id=monthly></article><div class=controls><button type=button class=primary>Imprimir ou salvar PDF</button><button type=button>Fechar</button></div>';
  const input = box.querySelector("input"),
    report = box.querySelector("#monthly");
  const update = () => {
    const rows = ctx.rows.filter(
      (x) => input.value && x.date.startsWith(input.value),
    );
    const workouts = rows.filter((x) => x.type === "treino");
    report.innerHTML =
      "<small>SYMPLES EVOLUTION · " +
      ctx.esc(input.value) +
      "</small><h2>Minha evolução corporal</h2><p>" +
      [
        countLabel(
          rows.filter((r) => r.type === "corpo").length,
          "avaliação",
          "avaliações",
        ),
        countLabel(workouts.length, "exercício", "exercícios"),
        countLabel(rows.filter((x) => x.photo).length, "foto", "fotos"),
      ].join(" · ") +
      "</p><table><thead><tr><th>Indicador</th><th>Inicial</th><th>Último</th><th>Variação</th></tr></thead><tbody>" +
      [["peso", "Peso (kg)"], ["med2", "Gordura (%)"], ...regions]
        .map(([k, l]) => {
          const vals = values(rows, k);
          return (
            "<tr><td>" +
            l +
            "</td><td>" +
            record(+vals.at(-1)?.[k], "") +
            "</td><td>" +
            record(+vals[0]?.[k], "") +
            "</td><td>" +
            (vals.length > 1 ? fmt(vals[0][k] - vals.at(-1)[k]) : "—") +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table><p>Circunferências em cm. O traço indica dados insuficientes.</p>";
  };
  update();
  input.onchange = update;
  box.querySelector(".primary").onclick = () => {
    const copy = report.cloneNode(true);
    copy.id = "printed";
    document.body.append(copy);
    try {
      window.print();
    } finally {
      copy.remove();
    }
  };
  box.querySelector("button:last-child").onclick = () => box.close();
  box.showModal();
}

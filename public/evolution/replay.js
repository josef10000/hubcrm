import { figure, regions, scales } from "./figure.js";
const br = (d) => d.split("-").reverse().join("/"),
  fmt = (n) => Number(n.toFixed(1)).toLocaleString("pt-BR");
const day = (d) => Date.parse(d) / 86400000;
const metrics = [
  ...regions,
  ["peso", "Peso"],
  ["treino", "Treino"],
  ["sono", "Sono"],
  ["leitura", "Leitura"],
];
const unit = (k) =>
  ({ peso: "kg", treino: "min", sono: "h", leitura: "pág." })[k] || "cm";
export function replay(rows, selected = "med6", female = false) {
  const dates = new Map(),
    base = {},
    body = {},
    goals = {};
  for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!dates.has(r.date))
      dates.set(r.date, { date: r.date, items: [], values: {} });
    const d = dates.get(r.date);
    d.items.push(r);
    if (r.type === "corpo")
      for (const [k] of metrics.slice(0, 15))
        if (+r[k] > 0) {
          base[k] ??= +r[k];
          body[k] = d.values[k] = +r[k];
        }
    if (r.type === "metaCorpo" && +r.target > 0) goals[r.region] = +r.target;
    if (["sono", "treino", "leitura"].includes(r.type)) {
      const n = +(r.type === "leitura" ? r.paginas : r.minutos);
      if (n > 0)
        d.values[r.type] =
          (d.values[r.type] || 0) + n / (r.type === "sono" ? 60 : 1);
    }
    d.body = { ...body };
    d.goals = { ...goals };
  }
  const days = [...dates.values()];
  if (!days.length) return alert("Ainda não há registros neste período.");
  const box = document.createElement("dialog");
  box.className = "replay";
  document.body.append(box);
  const $ = (id) => box.querySelector("#rp" + id);
  const available = metrics.filter(([k]) => days.some((d) => d.values[k]));
  if (!available.length) available.push(["items", "Registros"]);
  box.innerHTML = `<header><div><small>SYMPLES EVOLUTION · REPLAY</small><h2 id=rpDate></h2></div><button id=rpClose>Fechar</button></header>
 <div class=rpGrid><div><div id=rpStage></div><div class=controls><select aria-label="Comparação" id=rpMode><option>Antes e agora</option><option>Fantasma</option><option>Meta</option></select><select id=rpAngle aria-label="Câmera"><option value=0>Frente</option><option value=90>Perfil</option><option value=180>Costas</option></select><button id=rpTwin>Comparar 3D</button><button id=rpSave hidden>Fixar ângulo</button><button id=rpRecall hidden>Meu ângulo</button></div><small id=rpNote></small></div>
 <div><select id=rpMetric aria-label="Indicador">${available.map(([k, l]) => '<option value="' + k + '">' + l + "</option>").join("")}</select>
 <h2 id=rpValue></h2><svg id=rpChart viewBox="0 0 330 105" role=img aria-label="Toque na curva para visitar uma data"></svg>
 <div id=rpStats></div><div id=rpHeat></div><div id=rpDay></div></div></div>
 <footer><input id=rpTime type=range min=0 max="${days.length - 1}" value="${days.length - 1}" aria-label="Data do Replay"><div class=controls><button id=rpPlay class=primary>Reviver</button><button id=rpPrev>Anterior</button><button id=rpNext>Próximo</button><label><input type=checkbox id=rpPhoto> Fotos</label><button id=rpPrint>Imprimir / PDF</button></div></footer>`;
  const other = document.createElement("select");
  other.id = "rpOther";
  other.setAttribute("aria-label", "Segundo indicador");
  other.innerHTML =
    '<option value="">+ Comparar curva</option>' + $("Metric").innerHTML;
  $("Metric").after(other);
  const legend = document.createElement("small");
  $("Chart").after(legend);
  box.showModal();
  if (available.some(([k]) => k === selected)) $("Metric").value = selected;
  const lite =
    matchMedia("(max-width:850px),(pointer:coarse),(display-mode:standalone)")
      .matches || navigator.connection?.saveData;
  $("Twin").hidden = !!lite;
  $("Photo").disabled = document.body.classList.contains("discreet");
  let timer,
    models = [],
    token = 0,
    points = [],
    angle = 0,
    favorite;
  $("Save").onclick = () => {
    favorite = angle;
    $("Recall").hidden = false;
  };
  $("Recall").onclick = () => {
    angle = favorite;
    models.forEach((m) => m.rotate(angle));
  };
  function reset() {
    $("Save").hidden = $("Recall").hidden = true;
    token++;
    models.forEach((m) => m());
    models = [];
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    $("Play").textContent = "Reviver";
  }
  function seek(i) {
    $("Time").value = i;
    draw();
  }
  function draw() {
    reset();
    const i = +$("Time").value,
      d = days[i],
      k = $("Metric").value,
      mode = $("Mode").selectedIndex;
    const goal = mode === 2,
      ghost = mode === 1,
      cur = scales(d.body, base),
      past = goal ? cur : {},
      next = goal ? scales({ ...d.body, ...d.goals }, base) : cur;
    const colors = {};
    for (const [key] of regions)
      if (d.goals[key] && d.body[key])
        colors[key] =
          Math.abs(d.body[key] - d.goals[key]) <=
          Math.abs(base[key] - d.goals[key]) * 0.1
            ? "#caff91"
            : "#67b9ae";
    const opts = [past, next].map((s, j) => ({
      female,
      angle: +$("Angle").value,
      selected: k,
      colors: j ? colors : {},
      scales: s,
    }));
    $("Date").textContent = br(d.date);
    const stage = $("Stage");
    stage.className = ghost ? "ghost" : "";
    const priorTransforms = [...stage.querySelectorAll("[data-region]")].map(
      (p) => p.parentNode.transform.baseVal.consolidate()?.matrix,
    );
    stage.innerHTML = opts
      .map(
        (o, j) =>
          "<div><div class=rpFigure>" +
          figure(o) +
          "</div><small>" +
          (j
            ? goal
              ? "Objetivo"
              : br(d.date)
            : goal
              ? "Atual"
              : "Base inicial") +
          "</small></div>",
      )
      .join("");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const matrix = (m) =>
        "matrix(" + [m.a, m.b, m.c, m.d, m.e, m.f].join(",") + ")";
      stage.querySelectorAll("[data-region]").forEach((p, i) => {
        const old = priorTransforms[i],
          next = p.parentNode.transform.baseVal.consolidate()?.matrix;
        if (old && next && matrix(old) !== matrix(next))
          p.parentNode.animate(
            [{ transform: matrix(old) }, { transform: matrix(next) }],
            { duration: 380, easing: "ease-out" },
          );
      });
    }
    $("Note").textContent =
      (goal && !Object.keys(d.goals).length ? "Sem metas nesta data. " : "") +
      (d.body.peso ? fmt(d.body.peso) + " kg · " : "") +
      "Últimas medidas até a data. Forma ilustrativa, até ±12% por região. Peso não altera a forma.";
    $("Twin").onclick = async () => {
      pause();
      reset();
      const seq = token;
      try {
        const { mount } = await import("./model.js?v=10000");
        if (seq !== token) return;
        $("Save").hidden = false;
        $("Recall").hidden = favorite == null;
        angle = angle || opts[0].angle;
        stage.querySelectorAll(".rpFigure").forEach((el, j) => {
          models.push(
            mount(el, {
              ...opts[j],
              angle: angle || opts[j].angle,
              onRotate: (a) => {
                angle = a;
                models[1 - j]?.rotate(a);
              },
            }),
          );
        });
      } catch {
        draw();
        $("Note").textContent = "3D indisponível. Comparação leve ativa.";
      }
    };
    const u = k === "items" ? "registros" : unit(k);
    points = days.flatMap((x, j) => {
      const n = k === "items" ? x.items.length : x.values[k];
      return n ? [{ j, n, t: day(x.date) }] : [];
    });
    const history = points.filter((p) => p.j <= i),
      last = history.at(-1),
      first = history[0];
    $("Value").textContent = last
      ? fmt(last.n) +
        " " +
        u +
        (last.j !== i ? " · " + br(days[last.j].date) : "")
      : "Sem dados até aqui";
    const low = Math.min(...points.map((p) => p.n)),
      high = Math.max(...points.map((p) => p.n));
    const x = (t) =>
      12 +
      (305 * (t - day(days[0].date))) /
        Math.max(1, day(days.at(-1).date) - day(days[0].date));
    const y = (n) => (high === low ? 50 : 89 - (73 * (n - low)) / (high - low));
    const coord = (p) => x(p.t) + "," + y(p.n);
    const slope =
      history.length > 1 ? (last.n - first.n) / (last.t - first.t) : 0;
    const eta = slope ? (d.goals[k] - last.n) / slope : 0;
    $("Chart").innerHTML =
      '<path d="M12 16H317M12 52H317M12 89H317" stroke="#ffffff19"/><polyline fill="none" stroke="#486165" points="' +
      points.map(coord).join(" ") +
      '"/><polyline fill="none" stroke="#bdffab" stroke-width="2.5" points="' +
      history.map(coord).join(" ") +
      '"/><path stroke="#fff8" stroke-dasharray="3 4" d="M' +
      x(day(d.date)) +
      ' 0v105"/>' +
      points
        .map(
          (p) =>
            '<circle fill="' +
            (p.j <= i ? "#cefda8" : "#65827e") +
            '" cx="' +
            x(p.t) +
            '" cy="' +
            y(p.n) +
            '" r="' +
            (p.j === i ? 6 : 3) +
            '"/>',
        )
        .join("");
    legend.textContent = "";
    const second = other.value;
    if (second && second !== k) {
      const series = days.slice(0, i + 1).filter((r) => r.values[second]);
      if (series.length) {
        const vals = series.map((r) => r.values[second]),
          min = Math.min(...vals),
          max = Math.max(...vals);
        const xy = series.map(
          (r) =>
            x(day(r.date)) +
            "," +
            (max === min
              ? 52
              : 89 - (73 * (r.values[second] - min)) / (max - min)),
        );
        $("Chart").insertAdjacentHTML(
          "beforeend",
          '<polyline stroke="#ffbd80" fill="none" stroke-width="2" points="' +
            xy.join(" ") +
            '"/>' +
            xy
              .map(
                (p) =>
                  '<circle fill="#ffbd80" r="3" cx="' +
                  p.split(",")[0] +
                  '" cy="' +
                  p.split(",")[1] +
                  '"/>',
              )
              .join(""),
        );
        legend.textContent =
          "Laranja · " +
          other.selectedOptions[0].text +
          " · " +
          fmt(vals.at(-1)) +
          " " +
          unit(second) +
          " em " +
          br(series.at(-1).date) +
          ". Escalas independentes.";
      } else
        legend.textContent = "Segundo indicador sem registros até este dia.";
    }
    const prior = history.filter(
        (p) => day(d.date) - p.t >= 30 && day(d.date) - p.t < 60,
      ),
      recent = history.filter((p) => day(d.date) - p.t < 30);
    const avg = (a) => fmt(a.reduce((s, p) => s + p.n, 0) / a.length);
    $("Stats").textContent =
      (history.length > 1
        ? "Variação " +
          fmt(last.n - first.n) +
          " " +
          u +
          " · " +
          fmt(slope * 7) +
          " por semana. "
        : "") +
      (recent.length
        ? "Média de 30 dias " +
          avg(recent) +
          (prior.length ? " · anteriores " + avg(prior) : "") +
          ". "
        : "") +
      (eta > 0 && eta < 3650 && history.length >= 3
        ? "Meta em cerca de " +
          Math.ceil(eta) +
          " dias desde a medição, se o ritmo continuar."
        : "");
    $("Heat").replaceChildren();
    for (let n = 34; n >= 0; n--) {
      const date = new Date((day(d.date) - n) * 86400000)
          .toISOString()
          .slice(0, 10),
        item = dates.get(date);
      const dot = document.createElement("button");
      dot.title = br(date) + " · " + (item?.items.length || 0) + " registros";
      dot.setAttribute("aria-label", dot.title);
      dot.disabled = !item;
      dot.style.opacity = item
        ? Math.min(1, 0.4 + item.items.length * 0.15)
        : 0.12;
      dot.onclick = () => {
        pause();
        seek(days.indexOf(item));
      };
      $("Heat").append(dot);
    }
    const feed = $("Day");
    feed.replaceChildren();
    const summary = document.createElement("small");
    summary.textContent = Object.entries(d.values)
      .map(
        ([k, n]) =>
          Object.fromEntries(metrics)[k] + " " + fmt(n) + " " + unit(k),
      )
      .join(" · ");
    feed.append(summary);
    for (const r of d.items) {
      const el = document.createElement("p");
      el.textContent = [
        r.title || r.type,
        r.notes || r.texto || r.nota || r.obs,
        r.minutos && r.minutos + " min",
        r.paginas && r.paginas + " pág.",
      ]
        .filter(Boolean)
        .join(" · ");
      if (
        $("Photo").checked &&
        !$("Photo").disabled &&
        /^data:image\/jpeg;base64,/.test(r.photo)
      ) {
        const img = new Image();
        img.loading = "lazy";
        img.alt = "Foto de " + br(d.date);
        img.src = r.photo;
        el.prepend(img);
      }
      feed.append(el);
    }
    $("Prev").disabled = !i;
    $("Next").disabled = i === days.length - 1;
  }
  $("Chart").onpointerdown = (e) => {
    pause();
    const b = $("Chart").getBoundingClientRect(),
      t =
        day(days[0].date) +
        ((((e.clientX - b.left) / b.width) * 330 - 12) / 305) *
          (day(days.at(-1).date) - day(days[0].date));
    seek(
      points.reduce((a, p) => (Math.abs(p.t - t) < Math.abs(a.t - t) ? p : a))
        .j,
    );
  };
  for (const id of ["Time", "Mode", "Metric", "Angle", "Photo", "Other"])
    $(id).oninput = () => {
      pause();
      angle = 0;
      draw();
    };
  $("Prev").onclick = () => {
    pause();
    seek(+$("Time").value - 1);
  };
  $("Next").onclick = () => {
    pause();
    seek(+$("Time").value + 1);
  };
  $("Play").onclick = () => {
    if (timer) return pause();
    if (+$("Time").value === days.length - 1) seek(0);
    $("Play").textContent = "Pausar";
    timer = setInterval(() => {
      if (+$("Time").value >= days.length - 1) return pause();
      seek(+$("Time").value + 1);
    }, 2300);
  };
  $("Print").onclick = () => {
    pause();
    window.print();
  };
  $("Close").onclick = () => box.close();
  const hide = () => {
    if (document.hidden) {
      pause();
      $("Photo").checked = false;
      draw();
    }
  };
  document.addEventListener("visibilitychange", hide);
  box.onclose = () => {
    pause();
    reset();
    document.removeEventListener("visibilitychange", hide);
    box.remove();
  };
  draw();
}

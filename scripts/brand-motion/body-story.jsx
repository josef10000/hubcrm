import React from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@remotion/player";
import {
  AbsoluteFill,
  Html5Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";

const date = (s) => s.split("-").reverse().join("/");
const fps = 24,
  length = 5 * fps;
const mint = "#cdffb7";
const positive = (n) => (Number.isFinite(+n) && +n > 0 ? +n : 0);
function sample(items, max) {
  if (items.length <= max) return items;
  return Array.from(
    { length: max },
    (_, i) => items[Math.round((i * (items.length - 1)) / (max - 1))],
  );
}
function lifeChapters(rows) {
  const short = (t, n) =>
    String(t ?? "").length > n
      ? String(t).slice(0, n - 1) + "…"
      : String(t ?? "");
  const priority = [
    "capitulo",
    "marco",
    "sonho",
    "decisao",
    "carreira",
    "pessoa",
    "carta",
    "estudo",
    "cultura",
  ];
  const special = rows.filter((r) => priority.includes(r.type));
  const memory = rows.filter(
    (r) =>
      !priority.includes(r.type) &&
      (r.photo ||
        r.type === "diario" ||
        r.type === "livro" ||
        r.type === "vestir"),
  );
  const pick = new Set([...sample(special, 14), ...sample(memory, 7)]);
  if (!pick.size) for (const r of sample(rows, 5)) pick.add(r);
  const list = [
    {
      kind: "cover",
      tag: "Evolution Replay",
      title: "Minha História",
      detail: date(rows[0].date) + " — " + date(rows.at(-1).date),
    },
  ];
  for (const r of rows.filter((r) => pick.has(r))) {
    const photo = /^data:image\/jpeg;base64,/.test(r.photo);
    list.push({
      kind: photo ? "photo" : "cover",
      src: photo ? r.photo : undefined,
      tag:
        (r.precision === "Aproximada" ? "≈ " : "") +
        date(r.date) +
        " · " +
        short(r.storyLabel, 20),
      title: short(r.storyTitle, photo ? 32 : 54),
      detail: short(r.storyText, photo ? 62 : 116),
    });
  }
  const sum = (type, k) =>
    rows.reduce((n, r) => n + (r.type === type ? positive(r[k]) : 0), 0);
  const stats = [
    [sum("leitura", "paginas"), "páginas"],
    [sum("treino", "minutos"), "min de treino"],
    [rows.filter((r) => r.type === "vestir").length, "looks usados"],
    [
      rows.filter((r) => r.type === "sonho" && r.achieved).length,
      "sonhos realizados",
    ],
  ]
    .filter((x) => x[0])
    .map((x) => x.join(" "));
  list.push({
    kind: "cover",
    tag: "O caminho percorrido",
    title:
      new Set(rows.map((r) => r.date)).size.toLocaleString("pt-BR") +
      " " +
      (rows[0].date === rows.at(-1).date ? "dia" : "dias"),
    detail: stats.join(" · ") || "de memórias registradas",
  });
  list.push({
    kind: "cover",
    tag: "Symples Evolution",
    title: "E a história continua.",
    detail: "",
  });
  return list;
}
function chapters(rows, svg, enabled) {
  const days = new Set(rows.map((x) => x.date)).size;
  const out = [
    {
      tag: "Minha retrospectiva",
      title: "Minha história",
      detail: date(rows[0].date) + " — " + date(rows.at(-1).date),
      kind: "cover",
    },
  ];
  const measures = rows.filter(
    (x) =>
      x.type === "corpo" &&
      Object.keys(x).some((k) => /^med\d+$/.test(k) && positive(x[k])),
  );
  const weights = rows.filter((x) => x.type === "corpo" && positive(x.peso));
  if (enabled.includes("Corpo") && measures.length && svg) {
    for (const row of sample(measures, 3)) {
      const n = Object.keys(row).filter(
        (k) => /^med\d+$/.test(k) && positive(row[k]),
      ).length;
      out.push({
        kind: "body",
        tag: "Corpo digital",
        title: date(row.date),
        detail: n === 1 ? "1 medida registrada" : n + " medidas registradas",
        src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(row)),
      });
    }
  }
  if (enabled.includes("Corpo") && weights.length) {
    const first = weights[0],
      last = weights.at(-1);
    out.push({
      kind: "plot",
      tag: "Peso registrado",
      title: Number(last.peso).toLocaleString("pt-BR") + " kg",
      detail:
        weights.length > 1
          ? date(first.date) + " — " + date(last.date)
          : date(last.date),
      values: weights.map((r) => +r.peso),
    });
  }
  for (const [type, tag, key] of [
    ["treino", "Treinos", "minutos"],
    ["leitura", "Leitura", "paginas"],
  ]) {
    const matches = rows.filter((x) => x.type === type);
    if (!enabled.includes(tag) || !matches.length) continue;
    const counts = new Map();
    for (const x of matches) counts.set(x.date, (counts.get(x.date) || 0) + 1);
    const sum = matches.reduce((s, r) => s + positive(r[key]), 0);
    const detail = [
      counts.size === 1 ? "1 dia ativo" : counts.size + " dias ativos",
    ];
    if (sum)
      detail.push(
        sum.toLocaleString("pt-BR") + (key === "paginas" ? " pág." : " min"),
      );
    out.push({
      tag,
      kind: "bars",
      title: matches.length === 1 ? "1 sessão" : matches.length + " sessões",
      detail: detail.join("  ·  "),
      values: [...counts.values()],
    });
  }
  if (enabled.includes("Estilo")) {
    const styled = rows.filter((r) => r.type === "vestir");
    const days = [...new Set(styled.map((r) => r.date))];
    if (styled.length)
      out.push({
        kind: "bars",
        tag: "Meu estilo",
        title:
          styled.length === 1
            ? "1 look usado"
            : styled.length + " looks usados",
        detail:
          days.length === 1
            ? "1 dia registrado"
            : days.length + " dias registrados",
        values: days.map((d) => styled.filter((r) => r.date === d).length),
      });
  }
  if (enabled.includes("Estilo")) {
    const uses = rows.filter((r) => r.type === "vestir");
    const pieces = new Map(),
      colors = new Map(),
      occasions = new Map();
    function add(map, label) {
      if (label) map.set(label, (map.get(label) || 0) + 1);
    }
    for (const r of uses) {
      add(occasions, r.event);
      r.ids?.forEach((id, i) => {
        if (!r.shared?.includes(id)) {
          add(pieces, r.names?.[i]);
          add(colors, r.styleColors?.[i]);
        }
      });
    }
    for (const [tag, records] of [
      ["Minhas peças", pieces],
      ["Minha paleta", colors],
      ["Ocasiões", occasions],
    ]) {
      const top = [...records].sort((a, b) => b[1] - a[1]).slice(0, 4);
      if (top.length)
        out.push({
          kind: "bars",
          tag,
          title: String(top[0][0]).slice(0, 25),
          detail: top
            .map(([key, n]) => key + " × " + n)
            .join(" · ")
            .slice(0, 88),
          values: top.map((t) => t[1]),
        });
    }
  }
  const photos = sample(
    rows.filter((x) => /^data:image\/jpeg;base64,/.test(x.photo)),
    rows.length,
  );
  for (const row of photos)
    out.push({
      kind: "photo",
      tag: row.type === "vestir" ? "Meu estilo" : "Álbum pessoal",
      title: date(row.date),
      detail:
        row.type === "vestir" && enabled.includes("Estilo")
          ? String(row.event || row.title).slice(0, 48)
          : "",
      src: row.photo,
    });
  if (enabled.includes("Diário"))
    for (const r of rows.filter((r) => r.type === "diario" && r.notes))
      out.push({
        kind: "cover",
        tag: date(r.date),
        title: "Meu diário",
        detail: String(r.notes).slice(0, 94),
      });
  if (enabled.includes("Metas"))
    for (const r of rows.filter((r) => r.type === "metaCorpo"))
      out.push({
        kind: "cover",
        tag: "Meu objetivo",
        title: r.title,
        detail: r.target + " cm",
      });
  const notes = rows.filter((x) => x.type === "diario").length;
  out.push({
    kind: "cover",
    tag: "Minha jornada",
    title: days === 1 ? "1 dia" : days + " dias",
    detail:
      "com registros" +
      (notes
        ? "  ·  " + notes + (notes === 1 ? " texto" : " textos") + " no diário"
        : ""),
  });
  return out;
}
const ease = (t, a, b) =>
  interpolate(t, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
function Marks({ scene, progress }) {
  const bars = scene.kind === "bars",
    values = scene.values,
    lo = bars ? 0 : Math.min(...values),
    hi = Math.max(...values);
  const step = 480 / values.length;
  const points = values.map((v, i) => [
    10 + step * (i + 0.5),
    hi === lo ? 180 : 292 - ((v - lo) * 230) / (hi - lo),
  ]);
  return (
    <svg
      viewBox="0 0 500 380"
      width="100%"
      height="100%"
      style={{ overflow: "visible" }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={"M10 " + (292 - i * 57.5) + "h480"}
          stroke="#fff"
          opacity=".14"
          strokeDasharray="4 6"
        />
      ))}
      {bars ? (
        points.map(([x, y], i) => {
          const h =
            (292 - y) *
            ease(
              progress,
              (i / points.length) * 0.55,
              (i / points.length) * 0.55 + 0.45,
            );
          return (
            <rect
              key={i}
              x={x - Math.min(23, step * 0.36)}
              y={292 - h}
              width={Math.min(46, step * 0.72)}
              height={h}
              rx={Math.min(10, step * 0.25)}
              fill={i === points.length - 1 ? mint : "#64c8b6"}
            />
          );
        })
      ) : (
        <>
          <polyline
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={1 - progress}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            stroke={mint}
            fill="none"
            points={points.map((p) => p.join(",")).join(" ")}
          />
          {points.map(([x, y], i) =>
            i === 0 || i === points.length - 1 ? (
              <g key={i} opacity={i ? ease(progress, 0.88, 1) : 1}>
                <circle cx={x} cy={y} r="8" fill={mint} />
                <text
                  x={x}
                  y={y - 20}
                  textAnchor={!i ? "start" : "end"}
                  fill="white"
                  fontSize="26"
                >
                  {values[i].toLocaleString("pt-BR")}
                </text>
              </g>
            ) : null,
          )}
        </>
      )}
      <text x="250" y="350" textAnchor="middle" fontSize="21" fill="#b7d9d5">
        {bars ? "Sessões por dia ativo" : "Peso por avaliação · kg"}
      </text>
    </svg>
  );
}
function Story({ list, reduce, audio }) {
  const frame = useCurrentFrame(),
    { width, height } = useVideoConfig();
  const i = Math.floor(frame / length),
    t = (frame % length) / length,
    scene = list[i],
    portrait = width < height;
  const intro = reduce ? 1 : ease(t, 0, 0.24),
    progress = reduce ? 1 : ease(t, 0.08, 0.78);
  const opacity = reduce
    ? 1
    : Math.min(
        i === 0 ? 1 : intro,
        i === list.length - 1 ? 1 : 1 - ease(t, 0.89, 1),
      );
  const cover = scene.kind === "cover",
    photo = scene.kind === "photo",
    body = scene.kind === "body";
  const center = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };
  return (
    <AbsoluteFill
      style={{
        background: "#0c1919",
        color: "white",
        fontFamily: "system-ui,sans-serif",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 75% 32%, #276154, transparent 64%), linear-gradient(120deg,#071112,#19333a)",
        }}
      />
      {audio && <Html5Audio src={audio} volume={0.6} />}
      {photo && (
        <AbsoluteFill
          style={{
            backgroundImage: "url(" + scene.src + ")",
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.23 * opacity,
            filter: "blur(28px)",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          height: 5,
          width: (100 * (i + t)) / list.length + "%",
          background: mint,
        }}
      />
      <AbsoluteFill style={{ opacity }}>
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1000 800"
          preserveAspectRatio="xMidYMid slice"
        >
          {Array.from({ length: 28 }, (_, k) => (
            <ellipse
              key={k}
              cx="820"
              cy="535"
              rx={160 + k * 18}
              ry={130 + k * 12}
              fill="none"
              stroke="#a5f3cf"
              opacity={cover ? 0.17 : 0.08}
              transform={
                "rotate(" +
                (-32 + k * 1.6 + (reduce ? 0 : t * 12)) +
                " 820 535)"
              }
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: portrait ? "12% 7% 13%" : "12% 6% 13%",
            ...center,
            flexDirection: portrait ? "column" : "row",
            gap: 20,
          }}
        >
          <div
            style={{
              width: portrait ? "100%" : cover ? "100%" : "54%",
              textAlign: portrait || cover ? "center" : "left",
              transform: "translateY(" + (1 - intro) * 24 + "px)",
            }}
          >
            <div
              style={{
                color: mint,
                fontSize: portrait ? 26 : 23,
                fontWeight: 600,
                letterSpacing: 4,
                textTransform: "uppercase",
              }}
            >
              {scene.tag}
            </div>
            <div
              style={{
                fontFamily: "Georgia,serif",
                overflowWrap: "anywhere",
                fontSize:
                  scene.title?.length > 22
                    ? portrait
                      ? 44
                      : 56
                    : portrait
                      ? 66
                      : cover
                        ? 100
                        : 74,
                letterSpacing: "-.045em",
                lineHeight: 1.08,
                margin: "18px 0",
              }}
            >
              {scene.title}
            </div>
            <div
              style={{
                overflowWrap: "anywhere",
                fontSize: portrait ? 25 : 29,
                color: "#d0e6e0",
              }}
            >
              {scene.detail}
            </div>
            {body && (
              <div style={{ fontSize: 24, marginTop: 15, color: "#b6d5cc" }}>
                Proporções ilustrativas
              </div>
            )}
          </div>
          {!cover && (
            <div
              style={{
                ...center,
                width: portrait ? "98%" : "44%",
                height: portrait ? "64%" : "95%",
                minHeight: 0,
              }}
            >
              {body || photo ? (
                <img
                  src={scene.src}
                  alt=""
                  style={{
                    maxWidth: "100%",
                    height: "100%",
                    objectFit: "contain",
                    borderRadius: photo ? 22 : 0,
                    transform:
                      "scale(" + (reduce ? 1 : 0.965 + 0.035 * progress) + ")",
                  }}
                />
              ) : (
                <Marks scene={scene} progress={progress} />
              )}
            </div>
          )}
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: "5%",
          left: "6%",
          right: "6%",
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 550,
          color: "#eefdf3",
          fontSize: 24,
        }}
      >
        <span>Symples Evolution</span>
        <span>
          {String(i + 1).padStart(2, "0")} /{" "}
          {String(list.length).padStart(2, "0")}
        </span>
      </div>
    </AbsoluteFill>
  );
}
export function show(host, rows, svg, options) {
  if (!rows.length) {
    host.textContent =
      "Adicione registros neste período para criar a retrospectiva.";
    return () => host.replaceChildren();
  }
  const audio = options.soundtrack
    ? URL.createObjectURL(options.soundtrack)
    : null;
  const list = options.life
    ? lifeChapters(rows)
    : chapters(rows, svg, options.chapters);
  const small =
    options.format === "Vertical" ||
    (options.format === "Automático" && host.clientWidth < 560);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shell = document.createElement("div");
  host.replaceChildren(shell);
  const root = createRoot(shell.attachShadow({ mode: "open" }));
  root.render(
    <Player
      component={Story}
      inputProps={{ list, reduce, audio }}
      durationInFrames={list.length * length}
      compositionWidth={small ? 720 : 1280}
      compositionHeight={small ? 1000 : 760}
      fps={fps}
      controls
      initiallyMuted={!audio}
      showVolumeControls={!!audio}
      initialVolume={audio ? 1 : 0}
      numberOfSharedAudioTags={audio ? 1 : 0}
      initiallyShowControls
      autoPlay={!reduce && !audio}
      moveToBeginningWhenEnded={false}
      style={{ width: "100%", borderRadius: 22, overflow: "hidden" }}
    />,
  );
  const abort = new AbortController();
  const save = document.createElement("button");
  if (window.VideoEncoder && window.VideoFrame) {
    host.append(save);
    save.textContent = "Exportar prévia em WebM";
    save.onclick = async () => {
      save.disabled = true;
      save.textContent = "Preparando vídeo…";
      try {
        const { renderMediaOnWeb } = await import("@remotion/web-renderer");
        const Track = audio ? (await import("@remotion/media")).Audio : null;
        const ExportStory = (props) => (
          <>
            <Story {...props} audio={null} />
            {Track && <Track src={props.audio} volume={0.6} />}
          </>
        );
        const result = await renderMediaOnWeb({
          licenseKey: "free-license",
          composition: {
            id: "Evolution",
            component: ExportStory,
            defaultProps: { list, reduce, audio },
            width: small ? 720 : 1280,
            height: small ? 1000 : 760,
            fps,
            durationInFrames: list.length * length,
          },
          inputProps: { list, reduce, audio },
          signal: abort.signal,
          container: "webm",
          videoCodec: "vp8",
          muted: !audio,
          ...(audio ? { audioCodec: "opus" } : {}),
          onProgress: ({ progress }) =>
            (save.textContent =
              "Exportando · " + Math.round(progress * 100) + "%"),
        });
        const blob = await result.getBlob();
        if (abort.signal.aborted) return;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "Evolution.webm";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        save.textContent = "Exportar novamente";
      } catch (err) {
        save.textContent = "Exportação indisponível neste navegador";
        console.warn(err.name);
      } finally {
        save.disabled = false;
      }
    };
  }
  return () => {
    abort.abort();
    save.remove();
    root.unmount();
    if (audio) URL.revokeObjectURL(audio);
    shell.remove();
  };
}

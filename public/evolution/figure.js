export const regions = [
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
].map((label, i) => ["med" + (i + 3), label]);
export function scales(row, base) {
  return Object.fromEntries(
    regions.map(([k]) => [
      k,
      base?.[k] > 0 && row?.[k] > 0
        ? Math.max(0.88, Math.min(1.12, row[k] / base[k]))
        : 1,
    ]),
  );
}
let counter = 0;
export function figure({
  angle = 0,
  female = false,
  colors = {},
  selected,
  scales = {},
} = {}) {
  const back = angle === 180,
    side = angle === 90,
    offset =
      selected && +selected.slice(3) >= 9 && +selected.slice(3) % 2 === 0
        ? 1
        : 0,
    id = "skin" + ++counter;
  const shape = (n, d, center = 0, extra = "") => {
    const k = "med" + n,
      c = colors[k],
      scale = scales[k] || 1;
    return (
      '<g transform="translate(' +
      center +
      " 0) scale(" +
      scale +
      " 1) translate(" +
      -center +
      ' 0)"><path d="' +
      d +
      '" data-region="' +
      k +
      '" fill="' +
      (c || "url(#" + id + ")") +
      '" stroke="' +
      (k === selected ? "#f1ffcd" : "#0c252a") +
      '" stroke-width="' +
      (k === selected ? 1.8 : 1) +
      '"/>' +
      extra +
      "</g>"
    );
  };
  const line = (d) =>
    '<path d="' +
    d +
    '" fill="none" stroke="#0a2529" stroke-opacity=".45" stroke-width="1.4" pointer-events="none"/>';
  const head = side
    ? "M-12 56L-14 44Q-24 33 -19 15Q-11 0 7 6Q19 9 18 26L23 34L18 36L16 48L6 49L6 58Z"
    : "M-18 29Q-23 4 0 4T18 29Q24 25 18 37L14 39Q8 53 0 53T-14 39L-18 37Q-24 25 -18 29Z";
  function half(sign) {
    const s = (back ? -sign : sign) > 0 ? 0 : 1;
    const shoulder = female ? 44 : 54,
      w = female ? 28 : 35,
      h = female ? 50 : 44;
    return (
      '<g transform="scale(' +
      sign +
      ' 1)">' +
      shape(3, "M0 81L-1 47L12 39L14 57L36 70L19 85Z") +
      shape(
        4,
        "M21 68Q" +
          (shoulder + 13) +
          " 68 " +
          (shoulder + 11) +
          " 110L" +
          (shoulder - 6) +
          " 105L29 89Z",
        35,
      ) +
      shape(
        9 + s,
        "M" +
          (shoulder - 6) +
          " 104L" +
          (shoulder + 10) +
          " 98Q" +
          (shoulder + 16) +
          " 119 73 158L58 164Q46 142 " +
          (shoulder - 6) +
          " 104Z",
        57,
        line("M53 111Q55 134 65 151"),
      ) +
      shape(
        11 + s,
        "M58 162L73 156Q85 174 90 217L79 220Q56 181 58 162Z",
        74,
        line("M70 164L81 203"),
      ) +
      '<path d="M79 220L90 217Q103 230 100 249L96 257L90 238L86 245L82 241Z"/>' +
      shape(
        5,
        "M-.5 77L24 67Q" +
          shoulder +
          " 85 " +
          (shoulder - 6) +
          " 113L" +
          (w + 5) +
          " 138H0Z",
        0,
        line(
          back
            ? "M0 124L30 91L36 110L5 137"
            : "M3 90Q25 82 40 95M0 120Q20 129 40 116",
        ),
      ) +
      shape(
        6,
        "M0 132L" + (w + 7) + " 126L" + w + " 164L" + (w + 3) + " 176H0Z",
        0,
        line("M3 149L20 150L29 142"),
      ) +
      shape(
        7,
        "M0 170L" + w + " 164L" + h + " 205L0 214Z",
        0,
        line("M2 182L20 182L32 171"),
      ) +
      shape(
        8,
        "M0 201L" + (h - 2) + " 196L" + h + " 238L0 251Z",
        0,
        line("M0 205L41 200"),
      ) +
      shape(
        13 + s,
        "M2 244L" +
          h +
          " 222Q" +
          (h + 6) +
          " 261 35 322L31 340L12 340Q8 316 6 297Z",
        24,
        line(
          back
            ? "M35 250L21 316M13 261L19 316"
            : "M36 244Q22 272 23 312M41 256Q44 276 29 314M15 324Q23 334 31 323",
        ),
      ) +
      shape(
        15 + s,
        "M12 336L32 334Q43 366 31 400L28 439L16 439L11 396Q4 364 12 336Z",
        22,
        line(
          back
            ? "M23 343L23 393M13 377L22 392L33 374"
            : "M17 345L21 421M30 350Q35 371 26 397",
        ),
      ) +
      '<path class="foot" d="M16 437L28 435Q30 449 42 461Q43 470 14 466Z"/></g>'
    );
  }
  const profile =
    shape(3, "M-12 39L8 46L12 76H-20Z") +
    shape(5, "M-19 66Q26 64 34 115L24 133H-24Z") +
    shape(6, "M-24 130L24 128L21 172L-21 175Z") +
    shape(7, "M-21 167H21L31 209H-32Z") +
    shape(8, "M-32 201L30 199L26 242L-34 246Q-44 226 -32 201") +
    shape(13 + offset, "M-34 238L26 232L23 339L0 342Z") +
    shape(15 + offset, "M0 336L23 333L8 438H-5Q-25 360 0 336Z") +
    '<path class="foot" d="M-5 437H9L37 460Q42 468 -7 465Z"/>' +
    shape(4, "M-20 102Q-24 69 -3 69Q17 70 12 104Z") +
    shape(9 + offset, "M-20 100L11 102L-7 166H-28Z") +
    shape(11 + offset, "M-28 164H-6L12 223H-2Z") +
    '<path d="M-2 223H12L16 254H6Z"/>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" class="silhouette" viewBox="-114 0 228 478" role="img" aria-label="Mapa de medidas"><defs><linearGradient id="' +
    id +
    '"><stop stop-color="#437079"/><stop offset=".37" stop-color="#96bbae"/><stop offset=".76" stop-color="#648f8d"/><stop offset="1" stop-color="#324f58"/></linearGradient></defs><g fill="url(#' +
    id +
    ')" stroke="#14323a" stroke-linejoin="round">' +
    (side ? profile : half(-1) + half(1)) +
    '<path d="' +
    head +
    '"/></g></svg>'
  );
}

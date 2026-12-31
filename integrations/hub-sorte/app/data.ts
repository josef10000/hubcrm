import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  games,
  keys,
  valid,
  source,
  check,
  months,
  type Extra,
  type Game,
} from "./games";
export type Row = [
  number,
  string,
  number[],
  Extra,
  [number | null, number | null][],
  number | null,
  number | null,
  number | null,
  string | null,
];
type Raw = {
  mirror?: string;
  numero: number;
  tipoJogo: string;
  dataApuracao: string;
  dataProximoConcurso: string;
  listaDezenas: string[];
  listaDezenasSegundoSorteio?: string[];
  nomeTimeCoracaoMesSorte?: string;
  trevosSorteados?: string[];
  listaRateioPremio: { numeroDeGanhadores: number; valorPremio: number }[];
  listaMunicipioUFGanhadores?: {
    municipio: string;
    uf: string;
    ganhadores: number;
  }[];
  valorEstimadoProximoConcurso: number;
  valorAcumuladoProximoConcurso: number;
  valorArrecadado: number;
  acumulado: boolean;
};
type Archive = { latest: Raw; rows: Row[]; sha256: string; updatedAt: string };
const memory = new Map<Game, Archive>();
export function archive(k: Game) {
  if (!valid(k)) throw Error("Modalidade inválida");
  if (!memory.has(k))
    memory.set(
      k,
      JSON.parse(
        gunzipSync(
          readFileSync(process.cwd() + "/data/" + k + ".gz"),
        ).toString(),
      ),
    );
  return memory.get(k)!;
}
const labels: Record<Game, string[]> = {
  "mega-sena": ["6", "5", "4"],
  lotofacil: ["15", "14", "13", "12", "11"],
  quina: ["5", "4", "3", "2"],
  lotomania: ["20", "19", "18", "17", "16", "15", "0"],
  "dupla-sena": [1, 2].flatMap((i) => [6, 5, 4, 3].map((n) => i + "º · " + n)),
  timemania: ["7", "6", "5", "4", "3", "Time"],
  "dia-de-sorte": ["7", "6", "5", "4", "Mês"],
  "super-sete": ["7", "6", "5", "4", "3"],
  "mais-milionaria": [
    "6 + 2",
    "6 + 0/1",
    "5 + 2",
    "5 + 0/1",
    "4 + 2",
    "4 + 0/1",
    "3 + 2",
    "3 + 1",
    "2 + 2",
    "2 + 1",
  ],
  federal: ["1º", "2º", "3º", "4º", "5º"],
};
export function format(k: Game, row: Row) {
  const [
    number,
    date,
    numbers,
    extra,
    p,
    revenue,
    estimate,
    accumulated,
    city,
  ] = row;
  check(k, numbers);
  if (k === "dupla-sena" && Array.isArray(extra)) check(k, extra);
  if (
    p.length !== labels[k].length ||
    !Number.isSafeInteger(number) ||
    number <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  )
    throw Error("Concurso inválido");
  const tiers = p.map(([winners, cents], i) => ({
    tier: i + 1,
    hits: labels[k][i],
    winners,
    cents,
  }));
  return {
    game: k,
    number,
    date,
    numbers,
    extra,
    tiers,
    revenue,
    estimate,
    accumulated,
    city,
    rollover: k !== "federal" && p[0][0] === 0 && !!accumulated,
    source: source(k),
    updatedAt: archive(k).updatedAt,
    version: archive(k).sha256.slice(0, 8),
    nextDate: null as string | null,
  };
}
export type Published = ReturnType<typeof format>;
function iso(s: string) {
  return s.split("/").reverse().join("-");
}
export function current(k: Game, r: Raw) {
  const c = (v: number) => {
    if (!Number.isFinite(v) || v < 0) throw Error("Valor inválido");
    return Math.round(v * 100);
  };
  if (
    r.tipoJogo !== games[k].code ||
    !r.listaDezenas.every((n) => /^\d+$/.test(n))
  )
    throw Error("Tipo incorreto");
  const name = r.nomeTimeCoracaoMesSorte?.trim().replace(/\s+/g, "") || "";
  const extra =
    k === "dupla-sena"
      ? r.listaDezenasSegundoSorteio!.map(Number)
      : k === "mais-milionaria"
        ? r.trevosSorteados!.map(Number)
        : k === "dia-de-sorte"
          ? months.findIndex((m) => m.toLowerCase() === name.toLowerCase()) + 1
          : k === "timemania"
            ? name
            : null;
  if (
    (k === "dia-de-sorte" && !extra) ||
    (k === "timemania" && !name) ||
    (k === "mais-milionaria" &&
      Array.isArray(extra) &&
      (new Set(extra).size !== 2 ||
        extra.length !== 2 ||
        extra.some((n) => !Number.isInteger(n) || n < 1 || n > 6)))
  )
    throw Error("Complemento inválido");
  const p = r.listaRateioPremio.map((t) => {
    if (!Number.isInteger(t.numeroDeGanhadores) || t.numeroDeGanhadores < 0)
      throw Error("Rateio inválido");
    return [
      k === "federal" ? null : t.numeroDeGanhadores,
      c(t.valorPremio),
    ] as [number | null, number];
  });
  const d = format(k, [
    r.numero,
    iso(r.dataApuracao),
    r.listaDezenas.map(Number),
    extra,
    p,
    c(r.valorArrecadado),
    c(r.valorEstimadoProximoConcurso) || null,
    c(r.valorAcumuladoProximoConcurso),
    r.listaMunicipioUFGanhadores
      ?.map((t) => [t.municipio, t.uf].filter(Boolean).join("/"))
      .join(" · ") || null,
  ]);
  if (r.mirror === "Guidi") d.version += " via API Guidi";
  d.nextDate = r.dataProximoConcurso ? iso(r.dataProximoConcurso) : null;
  d.rollover = r.acumulado && k !== "federal";
  return d;
}
export function baselineDraw(k: Game) {
  const a = archive(k);
  if (a.rows[0][0] <= a.latest.numero) return current(k, a.latest);
  const d = format(k, a.rows[0]);
  d.version += " via loterias.json · parcial";
  return d;
}
export function list(k: Game) {
  const a = archive(k),
    last = baselineDraw(k);
  return [
    last,
    ...a.rows
      .filter((row) => row[0] < last.number)
      .map((row) => format(k, row)),
  ];
}
async function refresh(k: Game, n?: number) {
  for (const host of ["servicebus2", "servicebus3"]) {
    try {
      const url =
        "https://" +
        host +
        ".caixa.gov.br/portaldeloterias/api/" +
        k.replaceAll("-", "") +
        (n ? "/" + n : "");
      const r = await fetch(url, {
        next: { revalidate: n ? 86400 : 600, tags: ["draws"] },
        signal: AbortSignal.timeout(3000),
      });
      if (!r.ok) continue;
      const d = current(k, await r.json());
      if (
        (n && d.number !== n) ||
        !Number.isFinite(Date.parse(d.date)) ||
        d.date > new Date().toISOString().slice(0, 10)
      )
        return;
      d.updatedAt = new Date(r.headers.get("date") || Date.now()).toISOString();
      d.version = "CAIXA · " + d.number;
      return d;
    } catch {
      continue;
    }
  }
}
async function additions(k: Game) {
  const baseline = baselineDraw(k);
  if (!process.env.VERCEL && process.env.LIVE_CAIXA !== "true")
    return [baseline];
  const last = await refresh(k);
  if (!last || last.number < baseline.number || last.date < baseline.date)
    return [baseline];
  if (last.number === baseline.number)
    return [
      JSON.stringify(last.numbers) === JSON.stringify(baseline.numbers)
        ? last
        : baseline,
    ];
  const count = Math.min(15, last.number - baseline.number - 1);
  const older = await Promise.all(
    Array.from({ length: count }, (_, i) => refresh(k, last.number - i - 1)),
  );
  return [last, ...older.filter((d): d is Published => !!d), baseline];
}
export async function history(k: Game) {
  return [...(await additions(k)), ...list(k).slice(1)];
}
export async function latest() {
  return Promise.all(keys.map(async (k) => (await additions(k))[0]));
}
export function summary(k: Game, updates = [baselineDraw(k)]) {
  const a = archive(k),
    d = updates[0],
    total =
      a.rows.length + updates.filter((x) => x.number > a.rows[0][0]).length;
  return {
    id: k,
    label: games[k].label,
    number: d.number,
    date: d.date,
    total,
    gaps: d.number - total,
    estimate: d.estimate,
    revenue: d.revenue,
    updatedAt: d.updatedAt,
  };
}
export function summaries() {
  return Promise.all(keys.map(async (k) => summary(k, await additions(k))));
}
export async function api<T>(path: string): Promise<T | undefined> {
  const u = new URL("https://local/" + path),
    [, k, a, n] = u.pathname.split("/");
  if (k === "status") return (await summaries()) as T;
  if (k === "calendar")
    return (await latest())
      .filter((d) => d.nextDate)
      .map((d) => ({
        lottery_id: d.game,
        contest_number: d.number + 1,
        expected_on: d.nextDate!,
      }))
      .sort((a, b) => a.expected_on.localeCompare(b.expected_on)) as T;
  if (k === "results" && a === "latest") return (await latest()) as T;
  if (k === "lotteries") return games as T;
  if (!valid(k)) return;
  if (a === "latest") return (await additions(k))[0] as T;
  const rows = await history(k);
  if (a === "draws") return rows.find((d) => d.number === Number(n)) as T;
  if (a === "history") {
    const limit = Math.min(
      50,
      Math.max(1, Number(u.searchParams.get("limit") || 20)),
    );
    const all = rows.filter(
      (d) => d.number < Number(u.searchParams.get("cursor") || Infinity),
    );
    return {
      items: all.slice(0, limit),
      next: all.length > limit ? all[limit - 1].number : null,
    } as T;
  }
  if (a === "statistics") {
    const freq = new Map<number, number>();
    for (const d of rows)
      for (const x of [
        ...d.numbers,
        ...(k === "dupla-sena" ? (d.extra as number[]) : []),
      ])
        freq.set(x, (freq.get(x) || 0) + 1);
    return {
      total: rows.length,
      frequencies: [...freq]
        .map(([number, frequency]) => ({ number, frequency }))
        .sort((a, b) => b.frequency - a.frequency || a.number - b.number)
        .slice(0, 100),
    } as T;
  }
}

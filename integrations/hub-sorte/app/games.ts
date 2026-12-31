import { games as core } from "../packages/lottery-engine";
export const games = {
  ...core,
  lotomania: {
    label: "Lotomania",
    code: "LOTOMANIA",
    page: "Lotomania",
    size: 20,
    pool: 100,
    min: 50,
    max: 50,
  },
  "dupla-sena": {
    label: "Dupla Sena",
    code: "DUPLA_SENA",
    page: "Dupla-Sena",
    size: 6,
    pool: 50,
    max: 15,
  },
  timemania: {
    label: "Timemania",
    code: "TIMEMANIA",
    page: "Timemania",
    size: 7,
    pool: 80,
    max: 10,
  },
  "dia-de-sorte": {
    label: "Dia de Sorte",
    code: "DIA_DE_SORTE",
    page: "Dia-de-Sorte",
    size: 7,
    pool: 31,
    max: 15,
  },
  "super-sete": {
    label: "Super Sete",
    code: "SUPER_7",
    page: "Super-Sete",
    size: 7,
    pool: 10,
    max: 7,
  },
  "mais-milionaria": {
    label: "+Milionária",
    code: "MAIS_MILIONARIA",
    page: "Mais-Milionaria",
    size: 6,
    pool: 50,
    max: 12,
  },
  federal: {
    label: "Federal",
    code: "LOTERIA_FEDERAL",
    page: "Federal",
    size: 5,
    pool: 1000000,
    max: 1,
  },
} as const;
export type Game = keyof typeof games;
export const keys = Object.keys(games) as Game[];
export const valid = (x: string): x is Game => Object.hasOwn(games, x);
export const source = (k: Game) =>
  "https://loterias.caixa.gov.br/Paginas/" + games[k].page + ".aspx";
export const minimum = (k: Game) =>
  k === "lotomania"
    ? 50
    : k === "timemania"
      ? 10
      : k === "federal"
        ? 1
        : games[k].size;
export const digits = (k: Game, n: number) =>
  String(n).padStart(k === "federal" ? 6 : k === "super-sete" ? 1 : 2, "0");
export const months =
  "Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro".split(
    " ",
  );
export type Extra = string | number | number[] | null;
export function suffix(k: Game, x: Extra) {
  if (x === null) return "";
  if (typeof x === "number") return "Mês da Sorte · " + months[x - 1];
  if (typeof x === "string") return "Time do Coração · " + x;
  return (
    (k === "dupla-sena" ? "2º sorteio · " : "Trevos · ") +
    x.map((n) => digits(k, n)).join(" ")
  );
}
export function check(k: Game, ns: number[]) {
  const g = games[k],
    lo = ["super-sete", "lotomania", "federal"].includes(k) ? 0 : 1;
  if (
    ns.length !== g.size ||
    ns.some((n) => !Number.isInteger(n) || n < lo || n >= lo + g.pool) ||
    (!["super-sete", "federal"].includes(k) && new Set(ns).size !== ns.length)
  )
    throw Error("Dezenas inválidas " + k);
}
function choose(n: number, k: number) {
  let a = 1;
  for (let i = 1; i <= k; i++) a = (a * (n + 1 - i)) / i;
  return a;
}
export function chance(k: Game, n: number, t = 2) {
  if (k === "super-sete") return 10000000;
  if (k === "federal") throw Error("Escolha a extração");
  if (n < minimum(k) || n > games[k].max) throw Error("Quantidade inválida");
  return (
    (choose(games[k].pool, games[k].size) / choose(n, games[k].size)) *
    (k === "mais-milionaria" ? 15 / choose(t, 2) : 1)
  );
}

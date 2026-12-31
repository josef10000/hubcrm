export const games = {
  "mega-sena": {
    label: "Mega-Sena",
    code: "MEGA_SENA",
    page: "Mega-Sena",
    pool: 60,
    size: 6,
    max: 20,
    minimumHits: 4,
  },
  lotofacil: {
    label: "Lotofácil",
    code: "LOTOFACIL",
    page: "Lotofacil",
    pool: 25,
    size: 15,
    max: 20,
    minimumHits: 11,
  },
  quina: {
    label: "Quina",
    code: "QUINA",
    page: "Quina",
    pool: 80,
    size: 5,
    max: 15,
    minimumHits: 2,
  },
} as const;
export type Game = keyof typeof games;
export const keys = Object.keys(games) as Game[];
export function valid(k: string): k is Game {
  return Object.hasOwn(games, k);
}
export const source = (k: Game) =>
  "https://loterias.caixa.gov.br/Paginas/" + games[k].page + ".aspx";
export function validate(k: Game, numbers: number[], draw = false) {
  const g = games[k];
  if (
    numbers.length < g.size ||
    numbers.length > (draw ? g.size : g.max) ||
    new Set(numbers).size !== numbers.length ||
    numbers.some((n) => !Number.isInteger(n) || n < 1 || n > g.pool)
  )
    throw Error("Números inválidos ou repetidos.");
}
export function hits(k: Game, ticket: number[], numbers: number[]) {
  validate(k, ticket);
  validate(k, numbers, true);
  return ticket.filter((n) => numbers.includes(n));
}
function choose(n: number, r: number) {
  let count = 1;
  for (let i = 1; i <= r; i++) count = (count * (n - i + 1)) / i;
  return count;
}
export function odds(k: Game, count: number) {
  const g = games[k];
  if (!Number.isInteger(count) || count < g.size || count > g.max)
    throw Error("Quantidade inválida");
  return choose(g.pool, g.size) / choose(count, g.size);
}

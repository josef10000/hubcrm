import { games, validate, source, type Game } from "../lottery-engine/index";
import { z } from "zod";
const integer = z.number().int().nonnegative();
const cents = z
  .number()
  .nonnegative()
  .transform((x) => {
    const n = Math.round(x * 100);
    if (!Number.isSafeInteger(n) || Math.abs(x * 100 - n) > 0.0001)
      throw Error("invalid amount");
    return n;
  });
const date = z
  .string()
  .regex(/^\d{2}\/\d{2}\/\d{4}$/)
  .transform((s) => s.split("/").reverse().join("-"))
  .pipe(z.iso.date());
const schema = z.object({
  tipoJogo: z.string(),
  numero: integer.positive(),
  dataApuracao: date,
  dataProximoConcurso: date.nullish(),
  listaDezenas: z.array(
    z
      .string()
      .regex(/^\d{1,2}$/)
      .transform(Number),
  ),
  acumulado: z.boolean(),
  listaRateioPremio: z.array(
    z.object({
      descricaoFaixa: z.string(),
      faixa: integer.positive(),
      numeroDeGanhadores: integer,
      valorPremio: cents,
    }),
  ),
  listaMunicipioUFGanhadores: z
    .array(
      z.object({
        municipio: z.string().max(150),
        uf: z.string().max(16),
        ganhadores: integer,
      }),
    )
    .nullish(),
  valorEstimadoProximoConcurso: cents.nullish(),
  valorArrecadado: cents.nullish(),
  valorAcumuladoProximoConcurso: cents.nullish(),
});
export function parse(
  game: Game,
  raw: string,
  requested?: number,
  now = new Date(),
) {
  const x = schema.parse(JSON.parse(raw)),
    g = games[game];
  if (
    g.code !== x.tipoJogo ||
    (requested !== undefined && x.numero !== requested) ||
    x.dataApuracao >
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/Sao_Paulo",
      }).format(now) ||
    (x.dataProximoConcurso && x.dataProximoConcurso <= x.dataApuracao)
  )
    throw Error("invalid contest");
  validate(game, x.listaDezenas, true);
  const tiers = x.listaRateioPremio
    .sort((a, b) => a.faixa - b.faixa)
    .map((t, i) => {
      if (
        t.faixa !== i + 1 ||
        t.descricaoFaixa.trim() !== g.size - i + " acertos" ||
        t.numeroDeGanhadores > 0 !== t.valorPremio > 0
      )
        throw Error("invalid prize");
      return {
        tier: t.faixa,
        hits: g.size - i,
        winners: t.numeroDeGanhadores,
        cents: t.valorPremio,
      };
    });
  if (
    tiers.length !== g.size - g.minimumHits + 1 ||
    (x.acumulado && tiers[0].winners)
  )
    throw Error("incomplete");
  const locations = (x.listaMunicipioUFGanhadores || [])
    .map((t) => ({
      city: t.municipio.trim(),
      state: t.uf.trim(),
      winners: t.ganhadores,
    }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (locations.reduce((n, l) => n + l.winners, 0) > tiers[0].winners)
    throw Error("locations");
  return {
    game,
    number: x.numero,
    date: x.dataApuracao,
    numbers: x.listaDezenas.sort((a, b) => a - b),
    tiers,
    locations,
    rollover: x.acumulado,
    nextDate: x.dataProximoConcurso ?? null,
    estimate: x.valorEstimadoProximoConcurso ?? null,
    revenue: x.valorArrecadado ?? null,
    accumulated: x.valorAcumuladoProximoConcurso ?? null,
    source: source(game),
  };
}
export type Draw = ReturnType<typeof parse>;
export type Published = Draw & { updatedAt: string; version: number };
export interface LotteryProvider {
  read(k: Game, n?: number): Promise<string>;
}
export const caixa: LotteryProvider = {
  async read(k, n) {
    const url =
      "https://servicebus3.caixa.gov.br/portaldeloterias/api/" +
      games[k].code.toLowerCase().replaceAll("_", "") +
      (n ? "/" + n : "");
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("json"))
      throw Error("source unavailable");
    const raw = await res.text();
    if (raw.length > 2000000) throw Error("payload too large");
    return raw;
  },
};

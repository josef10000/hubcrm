import { readFileSync } from "node:fs";
import { archive, baselineDraw, format, type Row } from "../app/data";
import { type Game } from "../app/games";
type Mirror = {
  concurso: number;
  data: string;
  resultado: string[];
  resultado_1: string[];
  resultado_2: string[];
  trevos: string[];
  time_do_coracao: string;
};
export function supplemental(k: Game, dir: string) {
  const prior = baselineDraw(k),
    a = archive(k);
  const incoming: Mirror[] = JSON.parse(
    readFileSync(dir + "/" + k + ".json", "utf8"),
  );
  const rows = [...a.rows];
  if (rows[0][0] < prior.number)
    rows.unshift([
      prior.number,
      prior.date,
      prior.numbers,
      prior.extra,
      prior.tiers.map((t) => [t.winners, t.cents]),
      prior.revenue,
      prior.estimate,
      prior.accumulated,
      prior.city,
    ]);
  const selected = incoming
    .filter((x) => x.concurso >= prior.number)
    .sort((x, y) => x.concurso - y.concurso);
  if (selected[0]?.concurso !== prior.number)
    throw Error("Fonte secundária atrasada " + k);
  for (const r of selected) {
    const date = r.data.split("/").reverse().join("-");
    if (
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date > new Date().toISOString().slice(0, 10) ||
      date < rows[0][1]
    )
      throw Error("Data inválida");
    const nums = (r.resultado || r.resultado_1).map(Number);
    const extra =
      k === "dupla-sena"
        ? r.resultado_2.map(Number)
        : k === "mais-milionaria"
          ? r.trevos.map(Number)
          : k === "timemania"
            ? r.time_do_coracao.replace(/\s+/g, "")
            : null;
    if (
      k === "mais-milionaria" &&
      (!Array.isArray(extra) ||
        extra.length !== 2 ||
        new Set(extra).size !== 2 ||
        extra.some((x) => !Number.isInteger(x) || x < 1 || x > 6))
    )
      throw Error("Trevos inválidos");
    if (k === "timemania" && (!extra || extra.length > 90))
      throw Error("Time inválido");
    const row: Row = [
      r.concurso,
      date,
      nums,
      extra,
      prior.tiers.map(() => [null, null]),
      null,
      null,
      null,
      null,
    ];
    format(k, row);
    if (r.concurso === prior.number) {
      if (
        date !== prior.date ||
        JSON.stringify(nums) !== JSON.stringify(prior.numbers) ||
        (extra !== null &&
          JSON.stringify(extra) !== JSON.stringify(prior.extra))
      )
        throw Error("Revisar divergência " + k);
      continue;
    }
    if (r.concurso !== rows[0][0] + 1)
      throw Error("Concurso intermediário ausente");
    rows.unshift(row);
  }
  return rows;
}

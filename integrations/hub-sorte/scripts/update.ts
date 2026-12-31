import { supplemental } from "./backup";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { archive, current, type Row } from "../app/data";
import { keys, type Game } from "../app/games";
async function get(k: Game, n?: number) {
  for (const host of ["servicebus2", "servicebus3", "Guidi"]) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    try {
      const url =
        host === "Guidi"
          ? "https://api.guidi.dev.br/loteria/" +
            k.replaceAll("-", "") +
            "/" +
            (n || "ultimo")
          : "https://" +
            host +
            ".caixa.gov.br/portaldeloterias/api/" +
            k.replaceAll("-", "") +
            (n ? "/" + n : "");
      const raw = JSON.parse(
        execFileSync("curl", ["--max-time", "15", "-fsS", url], {
          encoding: "utf8",
        }),
      );
      if (host === "Guidi") raw.mirror = "Guidi";
      console.log(k, host);
      const result = current(k, raw);
      if (
        !Number.isFinite(Date.parse(result.date)) ||
        result.date > new Date().toISOString().slice(0, 10) ||
        (n && result.number !== n) ||
        result.number < archive(k).latest.numero
      )
        continue;
      return { raw, result };
    } catch {
      console.warn(k, host, "indisponível");
    }
  }
  throw Error("Falha na consulta de " + k);
}
for (const k of keys) {
  const a = archive(k);
  const latest = await get(k).catch((e) => {
    if (!process.env.DRAW_BACKUP) throw e;
    return null;
  });
  if (!latest) {
    const rows = supplemental(k, process.env.DRAW_BACKUP!);
    console.log(k, "loterias.json", rows[0][0]);
    if (rows[0][0] > Math.max(a.latest.numero, a.rows[0][0])) {
      const sha256 = createHash("sha256")
        .update(JSON.stringify(rows))
        .digest("hex");
      writeFileSync(
        "data/" + k + ".gz",
        gzipSync(
          JSON.stringify({
            ...a,
            rows,
            sha256,
            updatedAt: new Date().toISOString(),
          }),
        ),
      );
    }
    continue;
  }
  const { raw, result } = latest;
  const prior = current(k, a.latest);
  if (result.date < prior.date || result.number - prior.number > 90)
    throw Error("Revisar sequência " + k);
  if (result.number === prior.number) {
    if (
      JSON.stringify(result.numbers) !== JSON.stringify(prior.numbers) ||
      JSON.stringify(result.extra) !== JSON.stringify(prior.extra)
    )
      throw Error("Divergência em " + k);
    console.log(k, "confirmado", prior.number);
    continue;
  }
  if (a.rows[0][0] > result.number)
    throw Error("Aguardar atualização do rateio");
  const rows = a.rows.filter((r) => r[0] <= prior.number);
  for (let i = prior.number; i <= result.number; i++) {
    const d =
      i === prior.number
        ? prior
        : i === result.number
          ? result
          : (await get(k, i)).result;
    const archived = a.rows[0][0] >= i ? a.rows.find((r) => r[0] === i) : null;
    if (
      archived &&
      i > prior.number &&
      (archived[1] !== d.date ||
        JSON.stringify(archived[2]) !== JSON.stringify(d.numbers) ||
        (archived[3] !== null &&
          JSON.stringify(archived[3]) !== JSON.stringify(d.extra)))
    )
      throw Error("Divergência na reconciliação");
    if (rows[0][0] === i) continue;
    if (rows[0][0] + 1 !== i || rows[0][1] > d.date)
      throw Error("Sequência inválida");
    const row: Row = [
      d.number,
      d.date,
      d.numbers,
      d.extra,
      d.tiers.map((t) => [t.winners, t.cents]),
      d.revenue,
      d.estimate,
      d.accumulated,
      d.city,
    ];
    rows.unshift(row);
  }
  const sha256 = createHash("sha256")
    .update(JSON.stringify(rows))
    .digest("hex");
  const updatedAt = new Date().toISOString();
  writeFileSync(
    "data/" + k + ".gz",
    gzipSync(JSON.stringify({ rows, latest: raw, sha256, updatedAt })),
  );
  console.log(k, "atualizado", result.number);
}

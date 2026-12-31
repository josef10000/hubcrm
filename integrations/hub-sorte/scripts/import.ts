// Offline preparation for reviewed CAIXA snapshots; never sends data to remote D1.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parse } from "../packages/data-providers/index";
import { valid } from "../packages/lottery-engine/index";
import { hash } from "../packages/database/index";
const [, , game, ...files] = process.argv;
if (!valid(game) || !files.length)
  throw Error("tsx scripts/import.ts <modalidade> <arquivos.json...>");
const sql = (s: string) => "'" + s.replaceAll("'", "''") + "'";
mkdirSync(".wrangler/archive", { recursive: true });
let result = "";
for (const f of files) {
  const raw = readFileSync(f, "utf8"),
    body = parse(game, raw),
    digest = await hash(JSON.stringify(body)),
    rawHash = await hash(raw);
  writeFileSync(".wrangler/archive/" + rawHash + ".json", raw);
  result +=
    "INSERT INTO draw_versions SELECT " +
    [
      sql(game),
      body.number,
      1,
      sql(digest),
      sql(rawHash),
      sql("caixa"),
      sql(new Date().toISOString()),
      sql(JSON.stringify(body)),
    ].join(",") +
    " WHERE NOT EXISTS(SELECT 1 FROM draws WHERE lottery_id=" +
    sql(game) +
    " AND contest_number=" +
    body.number +
    ");\n";
}
writeFileSync(".wrangler/" + game + ".sql", result);

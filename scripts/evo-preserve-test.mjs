import { chromium } from "playwright";
import { tap } from "./evo-ui.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { legacy } from "../public/evolution/vault.js";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
try {
  const p = await b.newPage({ ignoreHTTPSErrors: true });
  p.setDefaultTimeout(12000);
  let rows = [],
    rev = 0;
  await p.route("**/api/system_handler?action=evolution", (r) => {
    const { op, row } = r.request().postDataJSON();
    if (op === "save") {
      rows.push(row);
      rev++;
    }
    return r.fulfill({ json: { space: "simulated", rows, rev, history: [] } });
  });
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (err) => console.log(err.message));
  const url = process.argv[2] || "http://localhost:3192/evolution/index.html";
  await p.goto(url);
  const click = (n) => tap(p, n);
  await click("Guardar momento");
  await p
    .locator("dialog[open] input[type=text]")
    .first()
    .fill("Teste de lembrança");
  await click("Gravar voz · até 20 s");
  await p.waitForTimeout(900);
  await p.getByRole("button", { name: "Parar gravação" }).click();
  await p.locator("dialog audio").waitFor();
  await p.waitForFunction(
    () => document.querySelector("dialog audio").readyState > 0,
  );
  await click("Salvar");
  await p.locator("dialog[open]").waitFor({ state: "detached" });
  assert.match(rows[0].voice, /^data:audio/);
  await click("Evolução");
  await click("Dados na nuvem");
  await click("Backup protegido");
  const pass = "fixture-backup-demo";
  for (const el of await p.locator("dialog[open] input").all())
    await el.fill(pass);
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    click("Baixar backup"),
  ]);
  const path = await download.path(),
    file = JSON.parse(await readFile(path, "utf8"));
  assert.deepEqual((await legacy(pass, file)).rows, rows);
  await assert.rejects(legacy("incorrect", file));
  const expected = structuredClone(rows);
  rows = [];
  rev++;
  await click("Restaurar backup ou cofre");
  await p.locator("dialog[open] input[type=password]").fill(pass);
  await p.locator("dialog[open] input[type=file]").setInputFiles(path);
  await click("Verificar");
  await p.locator("dialog[open]").waitFor({ state: "detached" });
  assert.deepEqual(rows, expected);
  console.log("Voice, encrypted backup, wrong password and restore OK");
} finally {
  await b.close();
}

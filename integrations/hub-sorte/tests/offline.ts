import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({ viewport: { width: 375, height: 840 } });
  p.setDefaultTimeout(10000);
  const host = process.env.TEST_URL || "http://localhost:3012";
  await p.goto(host + "/ferramentas/conferidor");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  for (const n of ["01", "02", "03", "04", "05", "06"])
    await p.getByRole("button", { name: n, exact: true }).click();
  await p.getByText("Salvar jogo").click();
  await p.getByText("Excluir", { exact: true }).waitFor();
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText(/Sem conexão/).waitFor();
  await p.getByText("Excluir", { exact: true }).click();
  assert.equal(await p.getByText("Excluir", { exact: true }).count(), 0);
  await p.goto(host + "/");
  await p.locator(".balls").first().waitFor();
  assert.equal(await p.locator(".balls").count(), 10);
  console.log("PASS PWA offline, salvar, recuperar e excluir");
} finally {
  await b.close();
}

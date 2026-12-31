import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7000);
    await p.goto((process.env.TEST_URL || "http://localhost:3012") + "/");
    await p.locator(".balls").first().waitFor();
    await p.screenshot({
      path: "/tmp/hub-sorte-" + width + ".png",
      fullPage: true,
    });
    if (width > 1000)
      assert.equal(
        (await p.locator(".lotofacil").first().boundingBox())?.y,
        (await p.locator(".quina").first().boundingBox())?.y,
      );
    const numbers = await p.locator(".feature .balls span").allTextContents();
    assert.equal(numbers.length, 6);
    await p.getByText("Conferir meu jogo →").click();
    for (const n of numbers)
      await p.getByRole("button", { name: n, exact: true }).click();
    await p.getByText("Conferir · 6 marcados").click();
    await p.getByText(/6 acertos/).waitFor();
    await p.getByText("Limpar").click();
    await p.getByText("Probabilidades", { exact: true }).click();
    await p.getByText("1 em 50.063.860").waitFor();
    for (const path of [
      "/",
      "/lotofacil",
      "/quina/historico",
      "/calendario",
      "/mega-sena/estatisticas",
    ]) {
      const resp = await p.goto(
        (process.env.TEST_URL || "http://localhost:3012") + path,
      );
      assert.equal(resp?.status(), 200, path);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      );
    }
    assert.deepEqual(errors, []);
    console.log("PASS", width);
    await p.close();
  }
} finally {
  await browser.close();
}

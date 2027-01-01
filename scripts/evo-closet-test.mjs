import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1420]) {
    const p = await browser.newPage({
      viewport: { width, height: 950 },
      ignoreHTTPSErrors: true,
    });
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err.message);
      console.error(err.message);
    });
    p.on("dialog", async (d) => {
      console.log(d.message());
      await d.dismiss();
    });
    p.setDefaultTimeout(9000);
    let rev = 0;
    let rows = ["Camisa", "Blazer", "Jeans", "Bota", "Cinto", "Perfume"].map(
      (title, i) => ({
        type: "roupa",
        id: "p" + i,
        title,
        owned: "Sim",
        color: ["Branco", "Marinho", "Azul", "Marrom", "Preto", "Verde"][i],
        group: [
          "Superior",
          "Sobreposição",
          "Inferior",
          "Calçado",
          "Acessório",
          "Fragrância",
        ][i],
        date: "2025-01-02",
        time: "10:00",
      }),
    );
    await p.route("**/api/system_handler?action=evolution", async (route) => {
      const { op, row, deleting } = route.request().postDataJSON();
      if (op === "save") {
        rows = rows.filter((r) => r.id !== row.id);
        if (!deleting) rows.push(row);
        rev++;
      }
      await route.fulfill({ json: { space: "test", rev, rows, history: [] } });
    });
    await p.goto(
      process.argv[2] || "http://localhost:3192/evolution/index.html",
    );
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    const click = (name) => btn(name).click();
    await click("Estilo");
    await click("Calçados");
    await btn("Bota").waitFor();
    await click("Closet");
    await click("Nova peça");
    await p.locator("dialog input").first().fill("Polo");
    await click("Salvar");
    await btn("Polo").waitFor();
    await click("Provador");
    await click("Sugerir combinação");
    await p.locator(width > 850 ? "#dress canvas" : "#dress svg").waitFor();
    await p
      .locator(".fitting")
      .screenshot({ path: "/tmp/closet" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Salvar look");
    await p.locator("dialog input").first().fill("Look teste");
    await click("Salvar");
    await click("Planejar look");
    await click("Salvar");
    await click("Meu dia");
    await btn("Vestir agora").waitFor();
    assert(!rows.some((r) => r.type === "vestir"));
    await click("Vestir agora");
    await click("Foto e avaliação");
    await p
      .locator("dialog input[type=file]")
      .setInputFiles("public/evolution/192.png");
    await click("Salvar");
    await p.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(rows.filter((r) => r.type === "vestir" && r.photo).length, 1);
    await click("Finalizar uso");
    assert.equal(await p.locator(".wash input:checked").count(), 6);
    await click("Marcar suja");
    await click("Selecionar sujas");
    await click("Lavei hoje");
    await p.locator(".wash").filter({ hasText: "Secando" }).first().waitFor();
    assert.equal(
      await p.locator(".wash").filter({ hasText: "0 usos · Limpeza" }).count(),
      6,
    );
    await p.locator(".wash input").first().check();
    await click("Já secou");
    await click("Calendário");
    await p.locator(".lookMonth img").first().waitFor();
    await click("Análises");
    await click("Acessórios");
    await btn("Cinto").waitFor();
    assert.deepEqual(errors, []);
    console.log("OK", width);
    await p.close();
  }
} finally {
  await browser.close();
}

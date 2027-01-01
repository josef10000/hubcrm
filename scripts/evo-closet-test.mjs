import { tap } from "./evo-ui.mjs";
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
    const errors = [],
      dialogs = [];
    p.on("pageerror", (err) => {
      errors.push(err.message);
      console.error(err.message);
    });
    p.on("dialog", async (d) => {
      dialogs.push(d.message());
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
    await p.route("https://geocoding-api.open-meteo.com/**", (r) =>
      r.fulfill({
        json: {
          results: [{ name: "Cidade Teste", latitude: 0, longitude: 0 }],
        },
      }),
    );
    await p.route("https://api.open-meteo.com/**", (r) =>
      r.fulfill({
        json: { current: { temperature_2m: 19, precipitation: 0 } },
      }),
    );
    await p.goto(
      process.argv[2] || "http://localhost:3192/evolution/index.html",
    );
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    const click = (name) => tap(p, name);
    await click("Estilo");
    await click("Closet");
    await click("Calçados");
    await btn("Bota").waitFor();
    await click("Closet");
    await click("Nova peça");
    await p.locator("dialog input").first().fill("Polo");
    await p
      .locator("dialog input[type=file]")
      .setInputFiles("public/evolution/192.png");
    await click("Salvar");
    await btn("Polo").waitFor();
    await click("Polo");
    await click("Estúdio de fotos");
    await p.locator(".atelier canvas").waitFor();
    await click("Guia");
    await click("Salvar cópia no álbum");
    await p.locator(".atelier").waitFor({ state: "detached" });
    assert.equal(rows.filter((x) => x.type === "galeria").length, 1);
    await click("Provador");
    await click("Consultar clima");
    await p.getByLabel("Cidade", { exact: true }).fill("Teste");
    await click("Buscar cidade");
    await click("Cidade Teste");
    await p
      .getByText(/Cidade Teste · 19/)
      .first()
      .waitFor();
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
    const model = p.locator(width > 850 ? "#dress canvas" : "#dress svg");
    await model.evaluate((el) => (el.dataset.test = "original"));
    await click("Superior seguinte");
    assert.equal(await model.getAttribute("data-test"), "original");
    await click("Sugerir combinação");
    await click("Mesa de composição");
    await p.locator(".atelier canvas").waitFor();
    await click("Trazer à frente");
    await click("Salvar cópia no álbum");
    await p.locator(".atelier").waitFor({ state: "detached" });
    assert.equal(rows.filter((r) => r.type === "galeria" && r.photo).length, 2);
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
    await click("Estou usando");
    await p.waitForFunction(() => !document.hidden);
    assert.equal(rows.filter((r) => r.type === "vestir").length, 1);
    assert.match(dialogs.shift() || "", /já foi usado/);
    await click("Finalizar uso");
    assert.equal(await p.locator(".wash input:checked").count(), 6);
    await click("Marcar suja");
    await click("Selecionar sujas");
    const before = rev;
    await click("Já secou");
    assert.match(dialogs.shift() || "", /Secando/);
    assert.equal(rev, before);
    await click("Lavei hoje");
    await p.locator(".wash").filter({ hasText: "Secando" }).first().waitFor();
    assert.equal(
      await p.locator(".wash").filter({ hasText: "0 usos · Limpeza" }).count(),
      6,
    );
    await p.locator(".wash input").first().check();
    await click("Já secou");
    await click("Meu dia");
    await click("Calendário");
    await p.locator(".lookMonth img").first().waitFor();
    await click("Análises");
    await click("Closet");
    await click("Acessórios");
    await btn("Cinto").waitFor();
    assert.deepEqual(dialogs, []);
    assert.deepEqual(errors, []);
    console.log("OK", width);
    await p.close();
  }
} finally {
  await browser.close();
}

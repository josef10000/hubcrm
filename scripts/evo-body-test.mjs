import { tap } from "./evo-ui.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1420]) {
    const p = await browser.newPage({ viewport: { width, height: 940 } });
    p.setDefaultTimeout(8000);
    const errors = [],
      assets = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("request", (r) => assets.push(r.url()));
    let rev = 1,
      rows = Array.from({ length: 5 }, (_, i) => ({
        type: "corpo",
        title: "Avaliação",
        id: "r" + i,
        date: new Date(Date.now() - i * 86400000 * 6)
          .toISOString()
          .slice(0, 10),
        time: "11:00",
        peso: 75 + i,
        med6: 83 + i * 2,
        med15: 34 - i * 0.5,
        med16: 33 - i * 0.4,
      }));
    await p.route("**/api/system_handler?action=evolution", (r) => {
      const data = r.request().postDataJSON();
      if (data.op === "save") {
        rows.unshift(data.row);
        rev++;
      }
      return r.fulfill({ json: { space: "test", rev, rows, history: [] } });
    });
    await p.goto(
      process.argv[2] || "http://localhost:3191/evolution/index.html",
    );
    const click = (name) => tap(p, name);
    await click("Saúde");
    if (width > 900) await p.locator("#anatomy canvas").waitFor();
    else assert(!assets.some((x) => x.includes("/model.js")));
    await click("Evolution Replay");
    await p.locator("#rpTime").press("Home");
    await p.locator("#rpOther").selectOption("peso");
    assert.match(await p.locator("#rpValue").innerText(), /91 cm/);
    await p.locator("#rpTime").press("End");
    assert.match(await p.locator("#rpValue").innerText(), /83 cm/);
    await p.locator("#rpMode").selectOption({ label: "Fantasma" });
    if (width > 900) {
      await click("Comparar 3D");
      await p.locator("#rpStage canvas").nth(1).waitFor();
    }
    assert(
      await p
        .locator(".replay")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.locator(".replay").screenshot({ path: "/tmp/rp" + width + ".png" });
    await p.locator("#rpClose").click();
    const selector = width > 900 ? "#anatomy canvas" : "#anatomy svg";
    const body = p.locator(selector);
    const before = await body.evaluate((el) => ({
      y: el.getBoundingClientRect().top + scrollY,
    }));
    await body.evaluate((el) => (el.dataset.probe = "original"));
    for (const region of [
      "Peito",
      "Cintura",
      "Quadril",
      "Panturrilha direita",
      "Cintura",
    ]) {
      await click(region);
      await body.waitFor();
      const after = await body.evaluate((el) => ({
        y: el.getBoundingClientRect().top + scrollY,
      }));
      assert.equal(
        await body.getAttribute("data-probe"),
        "original",
        "recriou o corpo",
      );
      assert(Math.abs(before.y - after.y) < 1, "deslocou o corpo");
      assert.equal(
        await p.locator(".reading h2>.trigger").first().innerText(),
        region,
      );
    }
    await p
      .locator(".digital")
      .screenshot({ path: "/tmp/body" + width + ".png" });
    await p.locator("#scrubber").press("Home");
    assert.equal(await p.locator(".number").innerText(), "91 cm");
    await p.locator(".period summary").click();
    await click("Todo o período");
    assert.equal(await p.locator(".number").innerText(), "83 cm");
    const canvas = await p.locator("#anatomy canvas").elementHandles();
    for (const name of [
      "Costas",
      "Perfil",
      "Frente",
      "Panturrilha esquerda",
      "Simetria",
      "Treinos",
      "Recuperação",
      "Cuidados",
      "Fotos",
      "Metas",
      "Evolução",
    ]) {
      if (name === "Evolução")
        await p
          .locator(".digital .tabs")
          .getByRole("button", { name, exact: true })
          .click();
      else await click(name);
      if (canvas.length && ["Costas", "Perfil", "Frente"].includes(name))
        assert(await canvas[0].evaluate((c) => c.isConnected));
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    }
    await click("Definir meta");
    await p.getByLabel("Objetivo (cm)").fill("38");
    await click("Salvar");
    await p.getByText(/Meta de 38/).waitFor();
    await click("Relatório mensal");
    await p.locator("#monthly table").waitFor();
    await click("Fechar");
    assert(!assets.some((x) => x.includes("/movie.js")));
    await click("Retrospectiva");
    await click("Assistir retrospectiva");
    await p.locator("#screening button").first().waitFor();
    await p
      .locator("#screening")
      .screenshot({ path: "/tmp/movie" + width + ".png" });
    if (process.env.EXPORT_TEST && width > 900) {
      p.on("console", (msg) => console.log(msg.text().slice(0, 160)));
      await p.getByText("Personalizar capítulos e formato").click();
      await p
        .locator(".movieOptions input:checked")
        .evaluateAll((els) => els.forEach((el) => (el.checked = false)));
      await click("Assistir retrospectiva");
      const download = p.waitForEvent("download", { timeout: 100000 });
      await click("Exportar prévia em WebM");
      await (await download).saveAs("/tmp/evo.webm");
    }
    await click("Hoje");
    assert.deepEqual(errors, []);
    console.log("OK", width);
    await p.close();
  }
} finally {
  await browser.close();
}

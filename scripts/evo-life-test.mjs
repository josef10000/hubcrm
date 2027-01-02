import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      ignoreHTTPSErrors: true,
    });
    p.setDefaultTimeout(9000);
    let rows = [
      ["pessoa", "Joana"],
      ["capitulo", "Recomeços"],
      ["marco", "Primeiro projeto"],
      ["carta", "Envelope"],
    ].map(([type, title], i) => ({
      id: "t" + i,
      type,
      title,
      date: "2022-05-0" + (i + 1),
      time: "11:00",
      ...(i === 3
        ? { openOn: "2099-01-01", notes: "TEXTO FECHADO" }
        : i === 2
          ? { person: "t0", chapter: "t1" }
          : {}),
    }));
    let rev = 1;
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.route("**/api/system_handler?action=evolution", (r) => {
      const { op, row, deleting } = r.request().postDataJSON();
      if (op === "save") {
        rows = rows.filter((x) => x.id !== row.id);
        if (!deleting) rows.push(row);
        rev++;
      }
      return r.fulfill({ json: { space: "sample", history: [], rev, rows } });
    });
    await p.goto(
      process.argv[2] || "http://localhost:3192/evolution/index.html",
    );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await click("Minha História");
    await p.locator("#lifeList article").first().waitFor();
    assert(
      !(await p
        .locator("body")
        .innerText()
        .then((s) => s.includes("TEXTO FECHADO"))),
    );
    await p.locator("#lifePatterns>summary").click();
    await p.locator("[data-who]").first().waitFor();
    await p.locator("#lifePatterns>summary").click();
    await click("Nossa história");
    assert.equal(await p.locator("#lifeList article").count(), 2);
    await click("Limpar");
    await click("Novo momento");
    await p
      .locator("dialog[open] input[type=text]")
      .first()
      .fill("Uma conquista");
    await click("Salvar");
    await p.locator("dialog[open]").waitFor({ state: "detached" });
    await p.getByText("Uma conquista", { exact: true }).waitFor();
    await p.locator("#lifeList summary").first().click();
    await click("Mover para a lixeira");
    await p.locator(".life>details").last().locator("summary").click();
    await click("Restaurar");
    await p.getByText("Uma conquista", { exact: true }).waitFor();
    await p.locator("#weekPanel summary").click();
    await p.locator("[data-week]").first().click();
    assert.equal(await p.locator("#lifeList article").count(), 4);
    await click("Limpar");
    await click("Assistir minha história");
    await p
      .locator("#lifeFilm video, #lifeFilm span")
      .first()
      .waitFor({ state: "attached" });
    await p.waitForTimeout(700);
    await p.screenshot({ path: "/tmp/life" + width + ".jpg" });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await click("Início");
    assert.deepEqual(errors, []);
    console.log("OK", width);
    await p.close();
  }
} finally {
  await browser.close();
}

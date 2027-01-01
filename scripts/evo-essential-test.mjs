import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      ignoreHTTPSErrors: true,
    });
    const errors = [];
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.route("**/api/system_handler?action=evolution", (r) =>
      r.fulfill({
        json: {
          space: "sample",
          rev: 1,
          history: [],
          rows: Array.from({ length: 5 }, (_, i) => ({
            type: "corpo",
            title: "Avaliação",
            id: "r" + i,
            date: "2025-01-0" + (i + 1),
            time: "11:00",
            med6: 91 - 2 * i,
          })),
        },
      }),
    );
    await p.goto(
      process.argv[2] || "http://localhost:3192/evolution/index.html",
    );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await p.locator("#intro").waitFor({ state: "detached" });
    await click("Saúde");
    if (!process.env.BASE) await click("Corpo Digital");
    await p.locator(width > 900 ? "#anatomy canvas" : "#anatomy svg").waitFor();
    console.log(
      width,
      await p.evaluate(() => ({
        above: [...document.querySelectorAll("button")].filter(
          (el) =>
            el.getClientRects().length &&
            el.getBoundingClientRect().top < innerHeight,
        ).length,
        top: document.querySelector("#anatomy").getBoundingClientRect().top,
      })),
    );
    await p.screenshot({ path: "/tmp/essential" + width + ".png" });
    if (process.env.BASE) continue;
    await click("Escolher região");
    await p.locator("#regions input").fill("pant");
    await click("Panturrilha direita");
    for (const group of ["Estilo", "Saúde", "Estilo"]) {
      await click(group);
      assert.equal(
        await p
          .locator(".mast [aria-expanded=true]")
          .getAttribute("aria-label"),
        group,
      );
    }
    await click("Estilo");
    assert.equal(await p.locator(".mast [aria-expanded=true]").count(), 0);
    await click("Modo foco");
    await p.keyboard.press("Escape");
    for (const name of [
      "Medida",
      "Treino",
      "Refeição",
      "Água",
      "Diário",
      "Foto",
      "Peça",
      "Leitura",
    ]) {
      await click("Registrar");
      await p
        .locator("#newEntry")
        .getByRole("button", { name, exact: true })
        .click();
      if (!(await p.locator("dialog[open]").count())) {
        console.log(name, await p.locator(".body button").allTextContents());
        errors.push(name);
      } else await p.keyboard.press("Escape");
    }
    const targets = await p
      .locator(".mast [data-view]")
      .evaluateAll((bs) => [
        ...new Map(
          bs
            .filter(
              (b) =>
                innerWidth <= 850 || b.closest(".fly").id !== "moreSections",
            )
            .map((b) => [
              b.dataset.view,
              [b.closest(".fly").id, b.dataset.view],
            ]),
        ).values(),
      ]);
    assert.equal(targets.length, 22);
    const seen = new Set();
    for (const [id, v, parent] of targets) {
      const btn = p.locator('[data-menu="' + id + '"]');
      await btn.click();
      await p
        .locator("#" + id + ' [data-view="' + (parent || v) + '"]')
        .click();
      if (parent) await p.locator('[data-category="' + v + '"]').click();
      else
        for (const child of await p
          .locator(".sectionNav [data-category]")
          .evaluateAll((bs) => bs.map((b) => b.dataset.category)))
          if (child !== v) targets.push([id, child, v]);
      seen.add(v);
      await p.locator('.body[data-screen="' + v + '"]').waitFor();
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 1) errors.push(v + " overflow " + overflow);
      await p.screenshot({
        path: "/tmp/screen-" + width + "-" + v + ".jpg",
        quality: 40,
      });
    }
    for (const selector of [".mast .brand", ".mast .homeLink"]) {
      await click("Saúde");
      await click("Corpo Digital");
      await p.locator(selector).click();
      await p.locator(".body[data-screen=hoje] .spark").waitFor();
    }
    console.log("screens", targets.length, errors);

    assert.equal(seen.size, 33);
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}

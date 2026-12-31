import { chromium } from "playwright";
import assert from "node:assert/strict";
const host = process.env.TEST_URL || "http://localhost:3015";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 880 },
      serviceWorkers: "block",
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/_next/static/**/*.js*", async (route) => {
      await gate;
      await route.continue();
    });
    const res = await page.goto(host + "/", { waitUntil: "commit" });
    assert.equal(res?.status(), 200);
    const splash = page.locator(".opening");
    await splash.waitFor({ state: "attached" });
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".opening")!).position ===
        "fixed",
    );
    const started = Date.now();
    await page.waitForTimeout(210);
    assert.equal(await splash.isVisible(), width !== 320);
    if (width === 390) {
      const transform = () =>
        splash.locator("svg").evaluate((n) => getComputedStyle(n).transform);
      const t = await transform();
      await page.waitForTimeout(150);
      assert.notEqual(t, await transform());
      await page.screenshot({ path: "/tmp/sorte-intro.png" });
    }
    release();
    await splash.waitFor({ state: "detached", timeout: 18000 });
    if (width === 390)
      assert.ok(Date.now() - started >= 1950, "Trevo encerrou cedo demais");
    assert.equal(await page.locator(".panel").count(), 10);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: "/tmp/sorte-ui-" + width + ".png" });
    await page.getByText("Calendário", { exact: true }).click();
    await page
      .getByRole("heading", { name: "Calendário", exact: true })
      .waitFor();
    assert.equal(await splash.count(), 0);
    assert.deepEqual(errors, []);
    console.log("PASS", width);
    await page.close();
  }
  const p = await browser.newPage({ javaScriptEnabled: false });
  await p.goto(host + "/");
  assert.equal(await p.locator(".opening").isVisible(), false);
  assert.equal(await p.locator(".balls").count(), 10);
  console.log("PASS HTML sem JavaScript");
} finally {
  await browser.close();
}

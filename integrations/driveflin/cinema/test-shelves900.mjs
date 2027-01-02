import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const width of [1250, 360]) {
    const p = await browser.newPage({
      viewport: { width, height: 780 },
      ignoreHTTPSErrors: true,
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const items = ["Viagem à Lua", "O grande roubo do trem"].map(
      (title, n) => ({
        id: "m" + n,
        title,
        position: 90,
        duration: 600,
        kind: "Movie",
        meta: {
          genres: [
            "Ação",
            "Crime",
            "Ficção científica",
            "Aventura",
            "Terror",
            "Fantasia",
            "Faroeste",
            "Drama",
            "Comédia",
            "Suspense",
            "Musical",
            "Documentário",
            "Família",
            "Guerra",
          ],
          people: [
            { Name: "Georges Méliès", Type: "Director" },
            { Name: "Mary Fuller", Type: "Actor" },
          ],
        },
      }),
    );
    await p.route("**/cinema/**", (r) =>
      r.fulfill({
        json: r.request().url().endsWith("/me")
          ? {
              owner: true,
              active: "p",
              profiles: [{ id: "p", name: "Teste" }],
              style: {},
            }
          : { items, history: [], top: [], wishes: [], notes: [] },
      }),
    );
    await p.goto(process.env.PLAY_URL || "http://localhost:8802/");
    await p.waitForSelector(".hero");
    assert.equal(await p.locator('[data-rail="Em cartaz"] article').count(), 2);
    await p.locator('nav [data-action=hub12]:visible').first().click()
    const exploreMenu=p.locator('dialog.explore500[open]')
    await exploreMenu.waitFor()
    assert.equal(await exploreMenu.locator('[data-action=liked]').count(),1)
    assert.equal(await exploreMenu.locator('[data-action=world25],[data-action=blind12],[data-action=lab40]').count(),0)
    assert.equal(await p.locator('[data-action=room900]:visible').count(),1)
    await p.keyboard.press("Escape")
    const poster = await p.locator('[data-rail="Em cartaz"] article').first().boundingBox();
    assert(poster.width <= (width < 760 ? 156 : 210));
    const second = await p.locator('[data-rail="Em cartaz"] article').nth(1).boundingBox();
    assert(Math.abs(second.x - poster.x - poster.width - Math.max(14, Math.min(32, width * 0.02))) < 1);
    const order=()=>p.locator("#rails12 > section").evaluateAll(xs=>xs.map(x=>x.dataset.rail).slice(0,2))
    assert.deepEqual(await order(),["resume","Em cartaz"])
    await p.evaluate(()=>reconcile17("Continue assistindo",[],true))
    assert.equal((await order())[0],"Em cartaz")
    await p.evaluate(()=>reconcile17("Continue assistindo",queue12(library.items).queue,true))
    assert.deepEqual(await order(),["resume","Em cartaz"])
    // Home now has a single immersive layout.
    assert.equal(await p.locator('body').getAttribute('data-cinema'),'immersive')
    assert.equal(await p.locator('[data-action=mode900]').count(),0)
    const rect=await p.locator("#feature12 .hero").boundingBox()
    assert(Math.abs(rect.width-width)<1,JSON.stringify(rect))
    assert(await p.locator('[data-rail="Em cartaz"] .tile .art').first().evaluate(el=>el.offsetHeight>el.offsetWidth))
    await p.evaluate(() => explore());
    const strip = p.locator(".topics900 .flow900").first();
    assert.equal(await strip.locator("button").count(), 14);
    assert(!(await strip.innerText().then((t) => t.includes("Mary"))));
    await strip.hover();
    await p.mouse.wheel(0, 350);
    await p.waitForFunction(
      () => document.querySelector(".topics900 .flow900").scrollLeft > 0,
    );
    await p.screenshot({ path: "/tmp/genres" + width + ".jpg" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}

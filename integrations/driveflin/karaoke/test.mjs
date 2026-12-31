import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.STAGE_URL || "http://127.0.0.1:8810";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const pages = [];
  for (let width of [390, 360, 1920]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 1920 ? 1080 : 810 },
    });
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.route("https://i.ytimg.com/**", (r) => r.abort());
    await p.route("https://www.youtube.com/iframe_api", (r) =>
      r.fulfill({
        body: `window.YT={Player:class{constructor(el,opts){window.mock=opts;setTimeout(opts.events.onReady,10)}playVideo(){window.playing=true;window.mock.events.onStateChange({data:1})}pauseVideo(){window.playing=false}getVolume(){return 80}setVolume(){}destroy(){}}};window.onYouTubeIframeAPIReady()`,
        contentType: "text/javascript",
      }),
    );
    pages.push(p);
  }
  const [h, g, t] = pages,
    click = (p, a) =>
      p
        .locator('[data-a="' + a + '"]')
        .first()
        .click(),
    fill = (p, k, v) => p.fill('[name="' + k + '"]', v);
  await h.goto(url);
  await click(h, "createForm");
  await fill(h, "name", "Ana");
  await h.click("#create .primary");
  await h.waitForFunction(() => connected);
  let { room, pin } = await h.evaluate(() => s);
  await g.goto(url + "/sala?room=" + room);
  await fill(g, "name", "João");
  await g.click("#join .primary");
  await g.waitForFunction(() => connected);
  assert.equal(await g.evaluate(() => s.pin), undefined);
  assert.equal(await g.evaluate(() => s.people.some((x) => x.token)), false);
  assert.equal(
    await g.evaluate(() =>
      api("end").then(
        () => true,
        () => false,
      ),
    ),
    false,
  );
  await t.goto(url + "/palco?room=" + room);
  await fill(t, "pin", pin);
  await t.click("#pair .primary");
  await t.waitForFunction(() => connected);
  await t.waitForTimeout(650);
  await t.screenshot({ path: "/tmp/t250.png" });
  await t.locator(".codes").click()
  assert.equal(await t.locator(".codes.large400").count(),1)
  await t.keyboard.press("Escape")
  assert.equal(await t.locator(".codes.large400").count(),0)
  await click(t, "enable");
  await g.locator('[data-id="add"]').first().click();
  await g.waitForSelector("#matches p");
  await g.screenshot({ path: "/tmp/g250.png" });
  await fill(g, "link", "https://youtu.be/testFake123");
  await fill(g, "title", "Teste");
  await g.click("#add .primary");
  await h.waitForFunction(() => s.queue.length === 1);
  await click(g, "ready");
  await h.waitForFunction(() => s.tvReady && s.queue[0].ready);
  await click(h, "start");
  await t.waitForFunction(() => window.playing);
  await click(h, "pause");
  await t.waitForFunction(() => !window.playing);
  await click(h, "pause");
  await t.waitForFunction(() => window.playing);
  await g.reload();
  await g.waitForFunction(() => connected && s.current);
  assert.equal(
    await g.evaluate(() =>
      api("emoji", { id: s.current.id, index: 5 }).then(
        () => true,
        () => false,
      ),
    ),
    false,
  );
  await h.locator('[data-a="emoji"]').last().click();
  await g.waitForFunction(() => s.current.cheers === 1);
  for (const p of pages)
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await t.evaluate(() => mock.events.onStateChange({ data: 0 }));
  await g.waitForFunction(() => s.history[0]?.points === null);
  await g.locator("[data-id=result]").click();
  const download = g.waitForEvent("download");
  await click(g, "card");
  assert.equal((await download).suggestedFilename(), "karaoke.png");
  await g.locator("[data-id=me]").click();
  await g.waitForSelector("[data-a=archive]");
  await g.locator("[data-id=add]").first().click();
  await click(g, "pick");
  assert.equal(await g.locator("[name=title]").inputValue(), "Teste");
  await h.locator("nav [data-id=sala]").click();
  await h.locator(".desk summary").click();
  await t.evaluate(()=>{
    s.showRecap=true
    updateStage()
    updateStage()
  })
  assert.equal(await t.evaluate(()=>document.querySelectorAll('[data-award-spark]').length),
    await t.evaluate(()=>SymplesUI.enabled()&&!SymplesUI.light()?12:0))
  await click(h, "eco");
  await t.waitForFunction(() => s.eco);
  await t.waitForFunction(()=>!document.querySelector('[data-award-spark]'))
  assert.equal(await t.evaluate(()=>{
    s.showRecap=true
    updateStage()
    return document.getAnimations().some(a=>a.id.startsWith('symples-'))
  }),false)
  await h.evaluate(() => act("end"));
  console.log(
    "OK host, guest, TV, permissions, queue, pause, reconnect, reactions, score, width, close",
  );
} catch (e) {
  for (const c of browser.contexts())
    console.log((await c.pages()[0].locator("body").innerText()).slice(-250));
  throw e;
} finally {
  await browser.close();
}

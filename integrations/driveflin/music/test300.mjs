import { createServer } from "node:http";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { karaokeBundle } from "./karaoke-build.mjs";
import { randomUUID } from "node:crypto";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const origin = "http://127.0.0.1:8891",
  api = process.env.TEST_KARAOKE || "http://127.0.0.1:8830";
const data = { book: randomUUID() };
const p = await browser.newPage({
  serviceWorkers: "block",
  viewport: { width: 1366, height: 850 },
});
p.setDefaultTimeout(5000);
p.on("pageerror", (e) => console.error(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 250));
});
try {
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(read("index.html").split("<script")[0] + "</body></html>");
  }).listen(8891, "127.0.0.1");
  await p.route(origin + "/cinema/**", async (r) => {
    const d = r.request().postDataJSON?.bind(r.request());
    if (r.request().method() === "POST") {
      const b = d();
      if (b.action === "karaoke300") Object.assign(data, b.changes);
      return r.fulfill({ json: b.action === "karaoke300" ? data : {} });
    }
    return r.fulfill({
      contentType: "text/html",
      body: read("index.html").split("<script")[0] + "</body></html>",
    });
  });
  await p.route("https://i.ytimg.com/**", (r) =>
    r.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  );
  await p.goto(origin);
  await p.addStyleTag({ content: read("music.css") });
  await p.addScriptTag({
    content: [
      read("app.js"),
      read("experience.js"),
      karaokeBundle().replaceAll(
        "https://symples-karaoke.hubsymples.workers.dev",
        api,
      ),
      read("recognition.js").replace(/boot\(\)\s*$/, ""),
    ].join("\n"),
  });
  await p.evaluate(() => {
    profile = { id: "demo", name: "José" };
    me = { owner: true, profiles: [profile, { id: "guest", name: "Maria" }] };
    privateM = false;
    onlineMode = true;
    tracks = [
      {
        id: "1",
        album: "Teste",
        artist: "Artista",
        title: "Exemplo",
        ext: "mp3",
      },
    ];
    byId = new Map(tracks.map((t) => [t.id, t]));
    document.querySelector("nav").innerHTML = navigation50();
    document.querySelector("nav").hidden = false;
    navigate("home");
  });
  const click = (selector) => p.locator(selector).first().click();
  const go = (v) => click('[data-a=k300][data-v="' + v + '"]');
  await click(".feature50 [data-a=karaoke200]");
  await p.waitForSelector(".hero300");
  await p.screenshot({ path: "/tmp/music300.png" });
  await go("create");
  assert.equal(await p.locator("[name=name]").inputValue(), "José");
  await p.fill('#create [name=title]',"Festa da turma")
  assert.equal(await p.locator(".setup402 aside h2").textContent(),"Festa da turma")
  for(const width of [360,1280]){
    await p.setViewportSize({width,height:800})
    await p.screenshot({path:"/tmp/setup"+width+".png",fullPage:true})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await click("#create .primary");
  await p.waitForSelector("#live");
  await click("nav [data-a=all]");
  await p.waitForSelector("#return300");
  await click("#return300 button");
  await p.waitForSelector("#live");
  await click("#tabs [data-id=add]");
  await p.locator("[name=link]").fill("https://youtu.be/testFake300");
  await p.locator("[name=title]").fill("Demo");
  await p.selectOption("[name=family]", "Maria");
  await click("#add .primary");
  await p.waitForFunction(() => k300.s.queue[0]?.name === "Maria");
  await go("songs");
  await p.waitForSelector(".tiles300 article");
  await go("store:0");
  await go("star:0");
  await p.waitForFunction(() => k300.data.stars.length === 1);
  await go("lists");
  await p.waitForSelector(".tiles300");
  await p.setViewportSize({ width: 375, height: 810 });
  for (const v of ["home", "songs", "stats", "events", "tv", "room"]) {
    await go(v);
    await p.waitForTimeout(280);
    if (v === "home" || v === "room")
      await p.screenshot({ path: "/tmp/mobile300" + v + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      v + " overflow",
    );
  }
  await p.evaluate(() => {
    k300.controller.tab("sala");
  });
  p.on("dialog", (d) => d.accept());
  await click("[data-a=end]");
  await p.waitForFunction(() => !k300.s);
  await go("events");
  await p.fill("#event300 [name=title]", "Festa de teste");
  const time = new Date(Date.now() + 86400000);
  await p.fill(
    "[name=time]",
    new Date(time - time.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16),
  );
  await click("#event300 button");
  await p.waitForSelector('[data-v^="event:"]');
  assert(data.events[0].scheduled > Date.now());
  const oldTime=data.events[0].scheduled
  await click('[data-v^="change:"]')
  await p.fill('.ask400 input',new Date(oldTime+86400000-time.getTimezoneOffset()*60000).toISOString().slice(0,16))
  await click('.ask400 .hot')
  await p.waitForFunction(old=>k300.data.events[0].scheduled>old,oldTime)
  const dl=p.waitForEvent('download')
  await click('[data-v^="calendar:"]')
  assert.equal((await dl).suggestedFilename(),'karaoke.ics')
  await click('[data-v^="event:"]');
  await p.waitForSelector("#live");
  await p.evaluate(() => k300.controller.tab("sala"));
  await click("[data-a=end]");
  await p.waitForFunction(() => !k300.s);
  console.log(
    "OK Music profile, room, library return, family, repertoire, favorites, desktop, mobile, end",
  );
} catch (e) {
  console.error((await p.locator("body").innerText()).slice(-450));
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
  process.exit(process.exitCode);
}

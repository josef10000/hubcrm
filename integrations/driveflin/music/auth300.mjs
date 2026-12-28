import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const local = "http://127.0.0.1:8802/";
if (process.env.CINEMA_DISPOSABLE_DB !== "yes")
  throw Error("Somente banco de teste");
const p = await browser.newPage({ viewport: { width: 1320, height: 840 } });
p.setDefaultTimeout(10000);
const errors = [];
p.on("response", (r) => {
  if (r.status() >= 500)
    console.log("HTTP", r.status(), new URL(r.url()).pathname);
});
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 120));
});
const click = (a) =>
  p
    .locator('[data-a="' + a + '"]:visible')
    .first()
    .click();
try {
  p.on("response", async (r) => {
    if (r.status() === 500) console.log((await r.text()).slice(0, 180));
  });
  const bytes = (await import("node:fs")).readFileSync(process.env.SAMPLE_MP3);
  await p.route("**/cinema/music?action=stream*", (r) => {
    const range = r.request().headers().range;
    const [a, end] = (range || "bytes=0-").slice(6).split("-");
    const last = Math.min(bytes.length - 1, Number(end || bytes.length - 1));
    return r.fulfill({
      status: 206,
      headers: {
        "Content-Range": "bytes " + a + "-" + last + "/" + bytes.length,
        "Accept-Ranges": "bytes",
      },
      body: bytes.subarray(+a, last + 1),
      contentType: "audio/mpeg",
    });
  });
  await p.goto(local);
  await click("login");
  await p.fill("[name=pass]", process.env.LOCAL_CINEMA_TEST_PASSWORD);
  await p.click("form button");
  await p.click("[data-a=choose][data-v=home]");
  await p.waitForSelector("[data-a=flow]");
  await p.evaluate(()=>navigate("profile95"))
  await click("theme50")
  await p.click('[data-a=themeSet50][data-v=contrast]')
  assert.equal(await p.locator("body").getAttribute("data-theme"),"contrast")
  const result = await p.evaluate(async () => {
    const x = await call("karaoke300"),
      y = await call("karaoke300", {
        changes: { preferences: { avatar: "🎸" } },
      });
    const z = await call("karaoke300");
    return !!x.book && x.book === y.book && z.preferences.avatar === "🎸";
  });
  assert(result);
  await p.reload();
  await p.waitForSelector('[data-a=flow],[data-a=choose]')
  if(await p.locator("[data-a=choose]").count())await p.click('[data-a=choose][data-v=home]')
  await p.waitForSelector('body[data-theme=contrast]')
  await p.evaluate(()=>navigate("profile95"))
  await click("theme50")
  await p.click('[data-a=themeSet50][data-v=classic]')
  await p.reload();
  await p.waitForSelector("[data-a=flow],[data-a=choose]");
  if (await p.locator("[data-a=choose]").count())
    await p.click("[data-a=choose][data-v=home]");
  await p.waitForSelector("[data-a=flow]");
  assert(
    await p.evaluate(
      async () => (await call("karaoke300")).preferences.avatar === "🎸",
    ),
  );
  console.log("authenticated MusicState + reload OK", errors);
} finally {
  await browser.close();
}

import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const codec of process.env.HD
    ? ["truehd", "dca"]
    : ["ac3", "eac3", "truehd", "dca"])
    for (const ext of ["mp4", "mkv"]) {
      console.log(codec, ext);
      let auxRequests = 0;
      const file = "/tmp/sound930." + ext;
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc2=size=320x180:rate=10",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440",
        "-t",
        "23",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-c:a",
        codec,
        "-strict",
        "-2",
        "-ar",
        "48000",
        "-ac",
        "6",
        "-metadata:s:a:0",
        "language=por",
        file,
      ]);
      const rescue = !!process.env.RESCUE && codec === "dca";
      if (rescue) execFileSync("python", ["rescue1100.py", file]);
      const original = readFileSync(file);
      const p = await browser.newPage({
        ignoreHTTPSErrors: true,
        serviceWorkers: "block",
      });
      p.on("pageerror", (e) => console.log("ERROR", e.message));
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 200));
      });
      if (rescue)
        await p.route("**/play.js*", async (r) => {
          const response = await r.fetch();
          await r.fulfill({
            response,
            body: (await response.text()).replace(
              "m.registerDtsDecoder();",
              "",
            ),
          });
        });
      p.setDefaultTimeout(15000);
      await p.route("**/cinema/**", (r) => {
        const u = new URL(r.request().url());
        if (u.pathname.endsWith("/video")) {
          const aux = u.searchParams.has("aux");
          if (aux) auxRequests++;
          if (aux && !rescue) {
            return r.fulfill({ status: 404 });
          }
          const media = aux ? readFileSync(file + ".symples.m4a") : original;
          const [, s, e] = r
            .request()
            .headers()
            .range?.match(/bytes=(\d+)-(\d*)/) || [null, "0", ""];
          const a = +s,
            b = Math.min(media.length - 1, e ? +e : media.length - 1);
          return r.fulfill({
            status: 206,
            headers: {
              "Accept-Ranges": "bytes",
              "Content-Range": "bytes " + a + "-" + b + "/" + media.length,
            },
            body: media.subarray(a, b + 1),
            contentType: aux
              ? "audio/mp4"
              : ext === "mp4"
                ? "video/mp4"
                : "video/matroska",
          });
        }
        return r.fulfill({
          json: u.pathname.endsWith("/me")
            ? {
                owner: true,
                active: "p",
                profiles: [{ id: "p", name: "Teste" }],
                style: {},
              }
            : {
                items: [
                  {
                    id: "film",
                    title: "Teste",
                    audioCodec:
                      codec === "truehd"
                        ? ext === "mp4"
                          ? "mlpa"
                          : "A_TRUEHD"
                        : codec === "dca"
                          ? ext === "mp4"
                            ? "dtsc"
                            : "A_DTS"
                          : codec === "eac3"
                            ? ext === "mp4"
                              ? "ec-3"
                              : "A_EAC3"
                            : ext === "mp4"
                              ? "ac-3"
                              : "A_AC3",
                    kind: "Movie",
                    duration: 23,
                    meta: { genres: [] },
                  },
                ],
                history: [],
                top: [],
                wishes: [],
                notes: [],
              },
        });
      });
      await p.goto(process.env.PLAY_URL || "http://localhost:8802/");
      await p.waitForSelector(".hero");
      await p.evaluate(() => play("film"));
      await p.waitForFunction(
        () => film900().currentTime > 1 && !film900().paused,
      );
      console.log(
        ext,
        await p.evaluate(() => [
          film900().currentTime,
          film900().error?.message,
          film900().tone900?.context.state,
          document.querySelector(".tools").innerText.slice(-100),
        ]),
      );
      await p.evaluate(() => {
        const v = film900();
        window.an = v.tone900.context.createAnalyser();
        v.tone900.connect(window.an);
      });
      const level = () =>
        p.evaluate(() => {
          const a = new Float32Array(2048);
          window.an.getFloatTimeDomainData(a);
          return Math.max(...a);
        });
      const sound = async () => {
        await p.waitForTimeout(650);
        const result = await level();
        console.log("level", result);
        assert(result > 0.002);
      };
      await sound();
      if(codec==="ac3" && ext==="mp4"){
        for(const [id,min,max] of [["plus",11,19],["less",0,9]]){
          await p.locator("#"+id).click()
          await p.waitForFunction(([min,max])=>{
            const v=film900()
            return !v.paused&&!v.seeking&&v.currentTime>min&&v.currentTime<max
          },[min,max])
          await sound()
        }
        await p.locator("#central").click()
        await p.locator("#plus").click()
        await p.waitForFunction(()=>film900().currentTime>10&&!film900().seeking)
        assert(await p.evaluate(()=>film900().paused&&!film900().audioHold930))
      }
      await p.evaluate(() => film900().pause());
      await p.waitForTimeout(300);
      assert((await level()) < 0.001);
      await p.evaluate(() => {
        const v = film900();
        v.currentTime = 11;
        v.playbackRate = 1.25;
        return v.play();
      });
      await sound();
      await p.evaluate(() => (film900().muted = true));
      await p.waitForTimeout(300);
      assert((await level()) < 0.001);
      await p.evaluate(() => (film900().muted = false));
      await sound();
      await p.evaluate(async () => {
        await film900().remote1100("sound", 0);
        await film900().remote1100("delay", 1);
      });
      await sound();
      assert.equal(auxRequests > 0, rescue);
      if (rescue) {
        assert(
          await p.evaluate(() => film900().tone900.context.state === "running"),
        );
        await p.close();
        continue;
      }
      await p.evaluate(() => film900().audioPanel930());
      await p.waitForSelector("dialog .row900");
      console.log(await p.locator("dialog .row900").first().textContent());
      await p.close();
    }
} finally {
  await browser.close();
}

import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = "http://localhost:8802";
if (process.env.CINEMA_DISPOSABLE_DB !== "yes")
  throw Error("D1 local obrigatório");
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const errors = [];
async function page(width, login) {
  const p = await browser.newPage({
    viewport: { width, height: 780 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("response", async (r) => {
    if (r.status() >= 400 && r.url().includes("personal"))
      console.log("personal", r.status(), (await r.text()).slice(0, 105));
  });
  if (login) {
    for (const [op, data] of [
      ["login", { password: process.env.LOCAL_CINEMA_TEST_PASSWORD }],
      ["enter", { profile: "home" }],
    ]) {
      const res = await p.request.post(url + "/cinema/" + op, {
        headers: { Origin: url, "X-Cinema": "1" },
        data,
      });
      if (!res.ok())
        throw Error(op + res.status() + (await res.text()).slice(0, 95));
    }
    const items = ["Aurora", "Sol"].map((title, n) => ({
      title,
      id: "movie" + n,
      kind: "Movie",
      duration: 35,
      meta: { genres: ["Aventura"] },
    }));
    await p.route("**/cinema/list*", (r) =>
      r.fulfill({
        json: { items, history: [], notes: [], wishes: [], top: [] },
      }),
    );
    const media = readFileSync(process.env.PLAY_TEST_VIDEO || "/tmp/p900.webm");
    await p.route("**/cinema/video*", (r) => {
      const start = Number(
        r
          .request()
          .headers()
          .range?.match(/[0-9]+/)?.[0] || 0,
      );
      return r.fulfill({
        status: 206,
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Range":
            "bytes " + start + "-" + (media.length - 1) + "/" + media.length,
        },
        body: media.subarray(start),
        contentType: "video/webm",
      });
    });
    await p.route("**/cinema/progress", (r) => r.fulfill({ json: {} }));
  }
  return p;
}
try {
  const host = await page(1320, true),
    phone = await page(360, false),
    guest = await page(960, true);
  await host.goto(url);
  await host.waitForSelector(".hero");
  await host.evaluate(() => detail("movie0",document.querySelector(".tile")));
  await host.evaluate(() => play("movie0",document.querySelector(".hero button")));
  await host.waitForFunction(() => film900()?.readyState >= 2);
  await host.keyboard.press("?");

  await host.getByText("Capítulos locais", { exact: true }).click();
  await host.getByLabel("Nome do capítulo").fill("Teste");
  await host.getByText("Marcar agora").click();
  await host.locator(".chapter900").first().getByText("Excluir").click();
  await host.keyboard.press("Escape");
  await host.evaluate(() => showInvite900("phone"));
  await host.waitForSelector(".qr900 img");
  const link = await host.locator(".pair900 input").inputValue();
  await host.keyboard.press("Escape");
  await phone.goto(link);
  await phone.waitForSelector("#choices900 button");
  assert(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await phone.locator(".keys900 button").last().click();
  await phone.waitForFunction(()=>document.querySelector("output").textContent.includes("Recebido"),null,{timeout:11000});
  console.log(
    await host.evaluate(() => [
      snapshot900(),
      room900?.errors,
      film900()?.seekable.length,
    ]),
    await phone.locator("output").textContent(),
  );
  await host.waitForFunction(() => film900().currentTime >= 10);
  console.log("PASS phone QR + seek");
  await phone.getByText("+ Fila", { exact: true }).last().click();
  await phone.locator("#lineup900 button").click({ timeout: 11000 });
  await host.waitForFunction(() => !room900.queue.length);
  console.log("PASS fila");
  await host.evaluate(() => showInvite900("invite"));
  const invite = await host.locator(".pair900 input").inputValue();
  await host.keyboard.press("Escape");
  await guest.goto(invite);
  await guest.getByText("Solicitar entrada", { exact: true }).click();
  await host.evaluate(() => roomPanel900());
  await host.getByText("Aprovar", { exact: true }).click();
  await guest.waitForSelector(".deck video");
  console.log("PASS authorized guest");
  await host.getByText("Abertura da sala", { exact: true }).click();
  await host.waitForSelector('.groupIntroUI');
  await guest.waitForSelector('.groupIntroUI');
  await host.waitForSelector('.groupIntroUI',{state:'detached',timeout:11000});
  await guest.waitForSelector('.groupIntroUI',{state:'detached',timeout:11000});
  console.log("PASS group intro");
  await host.evaluate(()=>roomPanel900());
  await host.getByText("Encerrar sala", { exact: true }).click();
  await host.waitForFunction(() => !room900);
  const res = await phone.request.post(url + "/cinema/personal", {
    headers: { Origin: url, "X-Cinema": "1" },
    data: { cine: "phone", token: link.split("=").pop() },
  });
  assert.equal(res.status(), 404);
  assert.deepEqual(errors, []);
  console.log("PASS revoke");
} finally {
  await browser.close();
}

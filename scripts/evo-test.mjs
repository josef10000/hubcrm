import { tap } from "./evo-ui.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--ignore-certificate-errors"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 820 },
    ignoreHTTPSErrors: true,
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("dialog", (d) => {
    console.log(d.message());
    d.accept();
  });
  let rev = 0,
    rows = [],
    offline = false;
  async function attach(page) {
    let logged = false;
    await page.route(
      "**/api/system_handler?action=evolution",
      async (route) => {
        if (offline) return route.abort();
        const { op, row, deleting, proof } = route.request().postDataJSON();
        if (op === "login" && proof?.length === 48) logged = true;
        if (!logged)
          return route.fulfill({ status: 401, json: { error: "Entre" } });
        if (op === "save") {
          rows = rows.filter((r) => r.id !== row.id);
          if (!deleting) rows.push(row);
          rev++;
        }
        return route.fulfill({
          json: { rows, history: [], space: "sample", rev },
        });
      },
    );
  }
  await attach(p);
  await p.goto(process.argv[2] || "http://localhost:3098/evolution/index.html");
  const click = (name) => tap(p, name);
  async function enter(page) {
    await page.getByLabel("Usuário").fill("teste.evolution");
    await page.getByLabel("Senha").fill("teste-evolution");
    await page.getByRole("button", { name: "Entrar com Symples ID" }).click();
  }
  await enter(p);
  await p.locator(".spark button").nth(12).click();
  await click("Escrever neste dia");
  await p.getByLabel("O que aconteceu").fill("Caminhei no parque");
  await p
    .locator("dialog input[type=file]")
    .setInputFiles("public/evolution/192.png");
  await click("Salvar");
  await p.locator(".memory").waitFor();
  await p.screenshot({ path: "/tmp/journal.png" });
  await click("Voltar a hoje");
  await p.locator(".spark button").nth(12).click();
  await p.locator(".mast .brand").click();
  await p.getByRole("heading", { name: "Como foi seu dia?" }).waitFor();
  assert.equal(
    await p.getByRole("button", { name: "Voltar a hoje" }).count(),
    0,
  );
  await click("Fotos");
  for (const back of [1, 0]) {
    await click("Adicionar foto");
    await p.locator("dialog select").first().selectOption("Corpo");
    await p.getByLabel("Região ou tema").fill("Braço");
    await p.getByLabel("Enquadramento").selectOption("Perfil");
    await p
      .locator("dialog input[type=date]")
      .fill(new Date(Date.now() - back * 86400000).toISOString().slice(0, 10));
    await p.getByLabel("Legenda").fill("Outra foto");
    await p
      .locator("dialog input[type=file]")
      .setInputFiles("public/evolution/512.png");
    await click("Salvar");
    await p.locator("dialog").waitFor({ state: "hidden" });
  }
  await click("Comparar fotos");
  await p.getByText("Alinhar e sobrepor").click();
  await p.getByLabel("Opacidade").press("Home");
  await p
    .locator(".lensSlide img")
    .nth(1)
    .evaluate((img) => img.decode());
  await click("Fechar");
  await click("☆ Favoritar");
  await click("Favoritas");
  await p.getByText("★ Favorita").first().waitFor();
  await click("Tudo");
  await click("Comparar");
  await click("Comparar");
  await p.locator(".pair").waitFor();
  await click("Ver retrospectiva");
  await p.locator(".story.pair").waitFor();
  await click("6 meses");
  await click("12 meses");
  await p.locator(".story.pair").waitFor();
  await click("Saúde");
  await click("Cintura");
  await click("Medir agora");
  await p.getByLabel("Centímetros").fill("85");
  await click("Salvar");
  await p
    .getByText(/^85 cm$/)
    .first()
    .waitFor();
  await click("Hoje");
  await click("+ 250 ml");
  await p.getByText("250", { exact: true }).waitFor();
  for (const g of [
    "Hoje",
    "Saúde",
    "Estilo",
    "Coleção",
    "Relatórios",
    "Intelecto",
  ]) {
    await click(g);
    for (const t of await p
      .locator(".fly button[data-view]")
      .evaluateAll(
        (bs, g) =>
          bs
            .filter(
              (b) =>
                b.closest(".fly").id ===
                "group" +
                  [
                    "Hoje",
                    "Saúde",
                    "Estilo",
                    "Coleção",
                    "Intelecto",
                    "Relatórios",
                  ].indexOf(g),
            )
            .map((b) => b.textContent),
        g,
      )) {
      await tap(p, t, true);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        t,
      );
    }
  }
  await click("Livros");
  await click("Adicionar livro");
  await p.getByLabel("Título").fill("Livro de teste");
  await p.getByLabel("Total de páginas").fill("200");
  await click("Salvar");
  await click("Registrar leitura");
  await p.getByLabel("Páginas lidas").fill("21");
  await click("Salvar");
  await p.locator(".readingHistory summary").click();
  await click("Editar");
  await p.getByLabel("Páginas lidas").fill("32");
  await click("Salvar");
  await click("Hoje");
  await p.getByText("32", { exact: true }).waitFor();
  await click("Relatórios");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.deepEqual(
    await p.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      (await indexedDB.databases()).length,
    ]),
    [0, 0, 0],
  );
  const second = await browser.newPage({ ignoreHTTPSErrors: true });
  await attach(second);
  await second.goto(p.url());
  await enter(second);
  await second.getByText("32", { exact: true }).waitFor({ timeout: 5000 });
  await tap(second, "Fotos");
  const imgs = second.locator(".album img");
  await imgs.first().waitFor();
  assert.equal(await imgs.count(), 3);
  for (const img of await imgs.all()) {
    const src = await img.getAttribute("src");
    assert(rows.some((x) => x.photo === src));
    assert(
      await img.evaluate(async (el) => {
        await el.decode();
        return el.naturalWidth > 0;
      }),
    );
  }
  await tap(second, "Hoje");
  await second.locator("[data-category=diario]").click();
  await second
    .getByText("Caminhei no parque", { exact: true })
    .waitFor({ timeout: 5000 });
  await tap(second, "Linha do tempo", true);
  await second.getByRole("button", { name: "+ 250 ml", exact: true }).click();
  await second.getByText("500", { exact: true }).waitFor({ timeout: 5000 });
  await click("Hoje");
  await click("Sincronizar");
  await p.getByText("500", { exact: true }).waitFor();
  await click("+ 250 ml");
  await p.getByText("750", { exact: true }).waitFor();
  await second.evaluate(() => window.dispatchEvent(new Event("online")));
  await second.getByText("750", { exact: true }).waitFor({ timeout: 5000 });
  async function compare(page) {
    await tap(page, "Relatórios");
    await tap(page, "Dados na nuvem");
    await tap(page, "Conferir sincronização");
    return page.locator("[data-comparison]").innerText({ timeout: 5000 });
  }
  const code = await compare(p);
  assert.equal(code, await compare(second));
  rows.find((r) => r.type === "diario").notes += "!";
  assert.notEqual(code, await compare(second));
  offline = true;
  await p.reload();
  await p.getByText(/Conecte-se à internet/).waitFor();
  assert.equal(await p.locator(".memory").count(), 0);
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}

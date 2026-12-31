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
  await p.goto(process.argv[2] || "http://localhost:3098/evolution/index.html");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const enter = async (pwd) => {
    for (const el of await p.locator("input[type=password]").all())
      await el.fill(pwd);
  };
  await enter("teste-evolution");
  await click("Criar cofre →");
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
    .getByText(/85 cm ·/)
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
    for (const t of await p.locator(".sub button").allTextContents()) {
      await click(t);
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
  await click("Leitura");
  await click("Editar");
  await p.getByLabel("Páginas lidas").fill("32");
  await click("Salvar");
  await click("Hoje");
  await p.getByText("32", { exact: true }).waitFor();
  await click("Relatórios");
  await click("Dados e backup");
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    click("Salvar backup protegido"),
  ]);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await enter("teste-incorreto");
  await click("Desbloquear →");
  await p.getByText(/Confira a senha/).waitFor();
  await enter("teste-evolution");
  await click("Desbloquear →");
  await p.getByText("32", { exact: true }).waitFor();
  await p.reload();
  await enter("teste-evolution");
  await p.locator("input[type=file]").setInputFiles(await d.path());
  await click("Desbloquear →");
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.getByText("32", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}

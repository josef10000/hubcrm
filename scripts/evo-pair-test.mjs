import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const url = process.argv[2] || "http://localhost:3189/evolution/index.html";
  const desktop = await b.newPage(),
    phone = await b.newPage({ viewport: { width: 390, height: 844 } });
  let signed = false,
    mark,
    closed = false,
    paired = false;
  for (const page of [desktop, phone]) {
    await page.route(
      "**/api/system_handler?action=evolution",
      async (route) => {
        const { op, code, mark: value } = route.request().postDataJSON();
        const ok = (json) => route.fulfill({ json });
        if (op === "pairStart")
          return ok({
            code: "0011AABB2233",
            secret: "fake",
            until: Date.now() + 300000,
          });
        if (op === "pairApprove") {
          assert.equal(code, "0011-AABB-2233");
          mark = value;
          return ok({ ok: true });
        }
        if (op === "pairClaim") {
          paired = !!mark;
          return ok({ waiting: !mark, mark });
        }
        if (op === "logout") {
          closed = true;
          return ok({ ok: true });
        }
        if (op === "adminLogin") {
          signed = true;
          return ok({ ok: true });
        }
        if ((page === desktop && !paired) || (page === phone && !signed))
          return route.fulfill({ status: 401, json: {} });
        return ok({
          space: "mock",
          rev: 1,
          rows: [
            {
              id: "note",
              type: "diario",
              date: "2026-01-01",
              time: "13:00",
              title: "Teste",
            },
          ],
          history: [],
        });
      },
    );
  }
  await desktop.goto(url);
  await desktop.getByText("Gerar código de teste").click();
  const code = await desktop.locator("[data-code]").innerText();
  await phone.goto(url + "?acesso=admin#parear");
  await phone.getByLabel("Senha").fill("test-fixture");
  assert.equal(await phone.getByLabel("Usuário").isVisible(), false);
  await phone
    .getByRole("button", { name: "Entrar como administrador", exact: true })
    .click();
  await phone.getByLabel("Código do aparelho").fill(code);
  await phone.getByText("Autorizar leitura").click();
  await desktop.getByText(/Sessão encerrada/).waitFor({ timeout: 18000 });
  assert.equal(
    await desktop.locator("[data-result]").innerText(),
    "Dados idênticos",
  );
  assert(closed);
  console.log("Pareamento simulado OK");
} finally {
  await b.close();
}

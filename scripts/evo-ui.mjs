export async function tap(p, name, nav = false) {
  if (
    name !== "Salvar" &&
    name !== "Fechar" &&
    (await p.locator("dialog[open] form footer button:disabled").count())
  )
    await p
      .locator("dialog[open] form footer button:disabled")
      .waitFor({ state: "hidden" });
  const button = (n) => p.getByRole("button", { name: n, exact: true }).first();
  const trigger = async (id) => {
    const b = p.locator('[data-menu="' + id + '"]').first();
    if (!(await b.isVisible()) && /^group[345]$/.test(id))
      return trigger("moreSections");
    if ((await b.getAttribute("aria-expanded")) !== "true") await b.click();
  };
  if (
    ["Hoje", "Saúde", "Estilo", "Coleção", "Intelecto", "Relatórios"].includes(
      name,
    )
  ) {
    const i = [
      "Hoje",
      "Saúde",
      "Estilo",
      "Coleção",
      "Intelecto",
      "Relatórios",
    ].indexOf(name);
    await trigger("group" + i);
    return p
      .locator(".mast")
      .getByRole("button", {
        name: [
          "Linha do tempo",
          "Corpo Digital",
          "Meu dia",
          "Desejos e links",
          "Livros",
          "Panorama",
        ][i],
        exact: true,
      })
      .click();
  }
  if (nav || !(await button(name).isVisible())) {
    const id = await p
      .locator(
        nav
          ? ".mast .fly button[data-view]"
          : ".body .fly button, .mast .fly:not(#newEntry) button",
      )
      .evaluateAll(
        (bs, s) =>
          (
            bs.find((b) => b.textContent === s && b.closest(".body")) ||
            bs.find((b) => b.textContent === s)
          )?.closest(".fly").id,
        name,
      );
    if (id) {
      await trigger(id);
      if (nav)
        return p
          .locator(".mast")
          .getByRole("button", { name, exact: true })
          .first()
          .click();
    }
  }
  return button(name)
    .click()
    .catch(async (err) => {
      console.log(
        name,
        await p.evaluate(() => [
          document.querySelector(".body")?.dataset.screen,
          [...document.querySelectorAll(":popover-open")].map((n) => n.id),
          document.querySelector("dialog[open]")?.innerText.slice(-80),
        ]),
      );
      throw err;
    });
}

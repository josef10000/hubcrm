import { api, load, fingerprint } from "./cloud.js";
export async function requestPair(main, brand) {
  main.innerHTML =
    "<div class=gate>" +
    brand +
    '<h1>Conferir aparelhos</h1><p role=status>Gerando código…</p><a href="./index.html">Voltar</a></div>';
  const status = main.querySelector("[role=status]");
  let session = false;
  try {
    const { code, secret, until } = await api("pairStart");
    const label = code.match(/.{4}/g).join("-");
    status.innerHTML =
      "<strong data-code>" +
      label +
      "</strong><p>Abra o Evolution no aparelho com seu Symples ID. Em Relatórios → Dados na nuvem, escolha Autorizar teste e digite o código. Válido por cinco minutos e para um único uso.</p><small>Aguardando autorização…</small>";
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 7500));
      const claim = await api("pairClaim", { code, secret });
      if (claim.waiting) continue;
      session = true;
      status.textContent = "Comparando registros e imagens…";
      const snapshot = await load();
      const same = (await fingerprint(snapshot.rows)) === claim.mark;
      const images = snapshot.rows.filter((r) => r.photo);
      for (const row of images) {
        if (!/^data:image\/jpeg;base64,/.test(row.photo))
          throw Error("Formato de imagem inesperado.");
        const img = new Image();
        img.src = row.photo;
        await img.decode();
      }
      status.innerHTML =
        "<b data-result>" +
        (same
          ? "Dados idênticos"
          : "Dados diferentes. Verifique se houve alterações durante o teste.") +
        "</b><p>" +
        snapshot.rows.length +
        " registros · " +
        images.length +
        " imagens abertas · " +
        snapshot.rows.filter((r) => r.type === "diario").length +
        " textos do diário</p>";
      return;
    }
    status.textContent = "Código expirado. Volte para gerar outro.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    if (session) {
      try {
        await api("logout");
        status.append("Sessão encerrada.");
      } catch {
        status.append(
          "Saída não confirmada. O acesso expira em até cinco minutos.",
        );
      }
    }
  }
}
export function authorize(modal, rows) {
  modal.innerHTML =
    '<form><h2>Autorizar teste</h2><p>Somente se reconhecer o solicitante, digite o código do outro aparelho. Ele poderá ler todos os registros e fotos por até cinco minutos para comparar o conteúdo. A tela exibirá apenas totais e o resultado.</p><label>Código do aparelho<input required autocomplete=off maxlength=14 placeholder="XXXX-XXXX-XXXX" autocapitalize=characters></label><p role=status></p><button class=primary>Autorizar leitura</button> <button type=button>Fechar</button></form>';
  const form = modal.querySelector("form"),
    status = form.querySelector("[role=status]"),
    submit = form.querySelector(".primary");
  form.querySelector("[type=button]").onclick = () => modal.close();
  modal.showModal();
  form.onsubmit = async (event) => {
    event.preventDefault();
    const code = form.querySelector("input").value.trim();
    if (!/^[0-9a-f]{4}[- ]?[0-9a-f]{4}[- ]?[0-9a-f]{4}$/i.test(code)) {
      status.textContent = "Confira os 12 caracteres.";
      return;
    }
    submit.disabled = true;
    status.textContent = "Conferindo os dados da conta…";
    try {
      const mark = await fingerprint(rows);
      if (!modal.open || !form.isConnected) return;
      await api("pairApprove", { code, mark });
      status.textContent = "Autorizado. Aguarde o resultado no outro aparelho.";
      submit.hidden = true;
      form.querySelector("input").disabled = true;
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
    }
  };
}

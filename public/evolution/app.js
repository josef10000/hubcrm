import { recorder } from "./voice.js";
import { types, life, welcome, releaseLife } from "./life.js";
import { shell, tidy } from "./essential.js";
import { releaseCloset } from "./closet.js";
import { release } from "./digital.js";
import { requestPair, authorize } from "./pair.js";
import { atlas, journal, syncDate } from "./atlas.js";
import { reading } from "./reading.js";
import { health } from "./health.js";
import { shop } from "./shop.js";
import { api, load, login, write, changed, fingerprint } from "./cloud.js";
const main = document.querySelector("main"),
  modal = document.querySelector("dialog"),
  intro = document.querySelector("#intro");
intro.onclick = () => intro.remove();
setTimeout(() => intro.remove(), 1900);
navigator.serviceWorker?.register("./sw.js").catch(console.warn);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const local = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString(),
  day = () => local().slice(0, 10),
  clock = () => local().slice(11, 16);
const brandContent =
  '<img width="40" height="40" alt="" src="./icon.svg">Symples <b>Evolution</b>';
const brand = '<div class="brand">' + brandContent + "</div>";
let state,
  view = "hoje",
  date = day(),
  period = 30,
  busy = false;
const actions = [];
function action(label, fn, cls = "") {
  return (
    '<button type="button" class="' +
    esc(cls) +
    '" data-a="' +
    (actions.push(fn) - 1) +
    '">' +
    esc(label) +
    "</button>"
  );
}
document.onclick = async (e) => {
  const b = e.target.closest("[data-a]");
  if (b && !busy)
    try {
      await actions[b.dataset.a]();
    } catch (err) {
      alert(err.message);
    }
};
let refreshing = false;
async function start() {
  main.innerHTML =
    "<div class=gate>" + brand + "<p>Conectando ao Symples ID…</p></div>";
  try {
    state = await load();
    const shortcut = location.hash;
    if (shortcut === "#historia") view = "vida";
    if (shortcut === "#replay") view = "retrospectiva";
    render();
    if (shortcut === "#momento")
      main.querySelector(".lifeWelcome .actions button:last-child")?.click();
    if (["#historia", "#replay", "#momento"].includes(shortcut))
      history.replaceState(null, "", location.pathname + location.search);

    if (location.hash === "#parear") {
      history.replaceState(null, "", location.pathname);
      authorize(modal, state.rows);
    }
  } catch (error) {
    main.innerHTML =
      "<div class=gate>" +
      brand +
      "<small>CONTA PESSOAL</small><h1>Symples ID</h1>" +
      (error.status === 401
        ? "<p>Use o usuário e a senha do Symples ID do Play e do Music. Seus registros ficam no Firestore.</p><form><label>Usuário<input name=user required autocapitalize=none autocomplete=username maxlength=32></label><label>Senha<input name=pass required minlength=10 type=password autocomplete=current-password></label><button class=primary>Entrar com Symples ID</button><p role=alert></p></form>"
        : "<p>Conecte-se à internet para abrir seus dados.</p><button>Reconectar</button>") +
      '<a href="/">Hub Central</a></div>';
    const f = main.querySelector("form");
    if (!f) {
      main.querySelector("button").onclick = start;
      return;
    }
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = "Entrar como administrador do Play";
    f.before(toggle);
    const hint = toggle.previousElementSibling;
    let admin = false;
    toggle.onclick = () => {
      admin = !admin;
      f.user.disabled = admin;
      f.user.parentElement.hidden = admin;
      f.user.parentElement.style.display = admin ? "none" : "block";
      f.pass.value = "";
      f.pass.minLength = admin ? 1 : 10;
      hint.textContent = admin
        ? "Use apenas a senha de administrador. O Evolution envia a senha ao Play para validar o acesso. O administrador tem um espaço separado dos perfis individuais."
        : "Entre com seu usuário e senha do Symples ID.";
      f.querySelector("button").textContent = admin
        ? "Entrar como administrador"
        : "Entrar com Symples ID";
      f.querySelector("[role=alert]").textContent = "";
      toggle.textContent = admin
        ? "Usar conta individual"
        : "Entrar como administrador do Play";
    };
    if (new URLSearchParams(location.search).get("acesso") === "admin")
      toggle.click();
    if (location.hash !== "#parear")
      f.insertAdjacentHTML(
        "afterend",
        action("Gerar código de teste", () => requestPair(main, brand)),
      );
    else
      f.insertAdjacentHTML(
        "beforebegin",
        "<p>Entre para autorizar a conferência com o código do outro aparelho.</p>",
      );
    f.onsubmit = async (event) => {
      event.preventDefault();
      const btn = f.querySelector("button");
      btn.disabled = true;
      toggle.disabled = true;
      try {
        if (admin) await api("adminLogin", { password: f.pass.value });
        else await login(f.user.value.trim().toLowerCase(), f.pass.value);
        await start();
      } catch (err) {
        f.querySelector("[role=alert]").textContent = err.message;
      } finally {
        btn.disabled = false;
        toggle.disabled = false;
        f.pass.value = "";
      }
    };
  }
}
async function refresh(manual = false) {
  if (
    !state ||
    busy ||
    modal.open ||
    document.querySelector("dialog.replay[open]") ||
    refreshing ||
    document.hidden
  )
    return;
  refreshing = true;
  try {
    if (await changed()) {
      const fresh = await load(() => !busy && !modal.open, state.rows);
      if (!fresh) return;
      state = fresh;
      render();
    }
    document.querySelector("#syncNotice")?.remove();
    if (manual === true) {
      const status = document.createElement("p");
      status.id = "syncNotice";
      status.role = "status";
      status.textContent = "Atualizado às " + clock();
      main.querySelector("header").after(status);
      setTimeout(() => status.remove(), 3000);
    }
  } catch {
    document.querySelector("#syncNotice")?.remove();
    if (!document.querySelector("#syncNotice"))
      main.insertAdjacentHTML(
        "afterbegin",
        "<p id=syncNotice>Conexão interrompida. Aguarde a reconexão para salvar.</p>",
      );
  } finally {
    refreshing = false;
  }
}
setInterval(refresh, 60000);
document.addEventListener("visibilitychange", refresh);
addEventListener("online", refresh);
addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
async function logout() {
  if (!confirm("Sair do Evolution neste dispositivo?")) return;
  releaseCloset(true);
  await api("logout");
  location.reload();
}
async function devices() {
  const { devices } = await api("devices");
  modal.innerHTML =
    '<header><h2>Sessões do Evolution</h2><button aria-label="Fechar">×</button></header><p>Encerrar bloqueia novas consultas e gravações no Evolution. O Play e o Music continuam conectados.</p>' +
    devices
      .map(
        (d, i) =>
          "<div class=row><div>" +
          esc(d.device) +
          "<small> · Até " +
          new Date(d.until).toLocaleString("pt-BR") +
          "</small></div>" +
          (d.current
            ? "Este aparelho"
            : '<button data-logout="' + i + '">Encerrar</button>') +
          "</div>",
      )
      .join("");
  modal.querySelector("button").onclick = () => modal.close();
  for (const b of modal.querySelectorAll("[data-logout]"))
    b.onclick = async () => {
      if (!confirm("Encerrar esta sessão do Evolution?")) return;
      try {
        await api("revokeDevice", { id: devices[b.dataset.logout].id });
        b.closest(".row").remove();
      } catch (err) {
        alert(err.message);
      }
    };
  modal.showModal();
}
function protectedBackup() {
  modal.innerHTML =
    "<form><h2>Backup protegido</h2><p>Inclui fotos, cartas e lixeira. Use uma senha exclusiva. Sem ela não há recuperação. O arquivo pode ser guardado no Drive.</p><label>Senha do arquivo<input type=password minlength=12 autocomplete=new-password required></label><label>Confirme a senha<input type=password autocomplete=new-password required></label><p role=alert></p><button class=primary>Baixar backup</button><button type=button>Cancelar</button></form>";
  const f = modal.querySelector("form");
  f.querySelector("[type=button]").onclick = () => modal.close();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const [one, two] = f.querySelectorAll("input");
    const button = f.querySelector(".primary");
    button.disabled = true;
    try {
      if (one.value !== two.value) throw Error("As senhas não coincidem.");
      const { protect } = await import("./vault.js");
      const file = await protect(one.value, state);
      if (!modal.open || !f.isConnected) return;
      const archive = new File(
        [file],
        "evolution-" + day() + "-protegido.json",
        { type: "application/json" },
      );
      if (navigator.canShare?.({ files: [archive] })) {
        f.innerHTML =
          "<p>Backup protegido pronto. Se o Drive estiver disponível, selecione-o em Compartilhar.</p><button type=button>Compartilhar</button><button type=button>Baixar</button><button type=button>Fechar</button>";
        const [share, get, exit] = f.querySelectorAll("button");
        share.onclick = () =>
          navigator.share({ files: [archive] }).catch((err) => {
            if (err.name !== "AbortError")
              alert("Use Baixar para guardar o arquivo.");
          });
        get.onclick = () => download(file, "protegido.json");
        exit.onclick = () => modal.close();
        return;
      }
      download(file, "protegido.json");
      modal.close();
    } catch (err) {
      f.querySelector("[role=alert]").textContent = err.message;
    } finally {
      button.disabled = false;
    }
  };
  modal.addEventListener("close", () => f.reset(), { once: true });
  modal.showModal();
}
async function migrate() {
  modal.innerHTML =
    '<form><h2>Restaurar backup ou cofre</h2><p>Use a senha antiga neste aparelho ou selecione seu backup protegido. O envio ao Symples ID atual só ocorre após confirmação. Registros diferentes com o mesmo identificador interrompem a migração.</p><label>Senha do arquivo ou cofre<input type=password required></label><input type=file accept=".json"><p role=alert></p><button class=primary>Verificar</button><button type=button>Cancelar</button></form>';
  modal.showModal();
  const f = modal.querySelector("form");
  f.querySelector("[type=button]").onclick = () => modal.close();
  f.onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    const status = f.querySelector("[role=alert]");
    try {
      const file = f.querySelector("[type=file]").files[0];
      const { legacy } = await import("./vault.js");
      const data = await legacy(
        f.querySelector("[type=password]").value,
        file && JSON.parse(await file.text()),
      );
      const before = await load();
      state = before;
      const byId = new Map(before.rows.map((x) => [x.id, x]));
      if (
        data.rows.some(
          (x) =>
            byId.has(x.id) &&
            JSON.stringify(byId.get(x.id)) !== JSON.stringify(x),
        )
      )
        throw Error(
          "Há diferenças em registros existentes. O cofre original foi preservado.",
        );
      const pending = data.rows.filter((x) => !byId.has(x.id));
      if (
        pending.length &&
        !confirm(
          "Enviar " +
            pending.length +
            " registros e suas fotos para esta conta?",
        )
      )
        return;
      let i = 0;
      for (const row of pending) {
        status.textContent = "Enviando " + ++i + " de " + pending.length;
        await write(row);
      }
      state = await load();
      const verified = new Map(
        state.rows.map((r) => [r.id, JSON.stringify(r)]),
      );
      if (!data.rows.every((x) => verified.get(x.id) === JSON.stringify(x)))
        throw Error("Verificação incompleta. Cofre preservado.");
      alert(
        "Registros e fotos conferidos. O histórico antigo de edições permanece apenas no cofre original.",
      );
      if (
        !file &&
        confirm(
          "Apagar o cofre antigo deste navegador, incluindo o histórico de edições anterior?",
        )
      )
        indexedDB.deleteDatabase("evolution-v1");
      modal.close();
      render();
    } catch (err) {
      status.textContent = err.message || "Confira a senha e a conexão.";
    } finally {
      busy = false;
    }
  };
}
async function save(item, deleting = false) {
  if (busy) throw Error("Aguarde a gravação anterior.");
  busy = true;
  try {
    const row = {
      ...item,
      id: item.id || crypto.randomUUID(),
      date: item.date || day(),
      time: item.time || clock(),
    };
    const rows = state.rows.filter((x) => x.id !== row.id);
    const event = deleting
      ? "Exclusão"
      : rows.length === state.rows.length
        ? "Criação"
        : "Edição";
    if (!deleting) rows.unshift(row);
    const next = {
      rows,
      history: [
        {
          event,
          title: row.title || row.type,
          when: new Date().toLocaleString("pt-BR"),
        },
        ...state.history,
      ].slice(0, 500),
    };
    await write(row, deleting);
    state = next;
    if (view === "hoje" && row.type === "diario" && !deleting) {
      date = row.date;
      syncDate(date, day());
    }
    modal.close();
    if (
      !deleting &&
      ["vestir", "planoLook", "look"].includes(row.type) &&
      view === "provador"
    )
      view = "closet";
    render();
    if (
      !deleting &&
      ["cuidado", "vestir", "planoLook", "look", "roupa"].includes(row.type)
    ) {
      const notice = document.createElement("div");
      notice.className = "closetToast";
      notice.setAttribute("role", "status");
      notice.textContent = {
        cuidado: "Cuidados registrados",
        vestir: "Uso registrado",
        planoLook: "Look planejado",
        look: "Look salvo",
        roupa: "Peça salva",
      }[row.type];
      main.append(notice);
      setTimeout(() => notice.remove(), 2300);
    }
  } finally {
    busy = false;
  }
}
function remove(x) {
  if (confirm("Excluir este registro da nuvem?")) return save(x, true);
}
function photo(x) {
  return /^data:image\/jpeg;base64,/.test(x.photo)
    ? '<img class=photo loading=lazy alt="Foto do registro" src="' +
        esc(x.photo) +
        '">'
    : "";
}
async function resize(file) {
  const bitmap = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const image = canvas.toDataURL("image/jpeg", quality);
    if (image.length < 860000) return image;
  }
  throw Error("Escolha uma foto menor.");
}
function form(title, type, fields, old = {}, validate = () => null) {
  const list = [
    ...fields,
    ...[
      ["date", "Data", "date", true],
      ["time", "Horário", "time", true],
    ].filter(([k]) => !fields.some(([key]) => key === k)),
  ];
  modal.innerHTML =
    "<form><header><h2>" +
    esc(title) +
    "</h2><button type=button aria-label=Fechar>×</button></header>" +
    list
      .map(([key, label, k = "text", required]) => {
        const v =
            old[key] ??
            (key === "date" ? day() : key === "time" ? clock() : ""),
          req = required ? " required" : "";
        return (
          "<label>" +
          esc(label) +
          (required ? " *" : "") +
          (Array.isArray(k)
            ? "<select" +
              req +
              ">" +
              (!required && !k.some(([value]) => value === "")
                ? '<option value="">—</option>'
                : "") +
              k
                .map(
                  ([value, l]) =>
                    '<option value="' +
                    esc(value) +
                    '" ' +
                    (String(value) === String(v) ? "selected" : "") +
                    ">" +
                    esc(l) +
                    "</option>",
                )
                .join("") +
              "</select>"
            : k === "textarea"
              ? "<textarea" + req + ">" + esc(v) + "</textarea>"
              : k === "audio"
                ? '<input type=file accept="audio/*">' +
                  (old.voice
                    ? "Áudio anexado. Escolha outro para substituir."
                    : "")
                : k === "photo"
                  ? '<input type=file accept="image/*">' + photo(old)
                  : '<input type="' +
                    k +
                    '" step="any" value="' +
                    esc(v) +
                    '"' +
                    req +
                    ">") +
          "</label>"
        );
      })
      .join("") +
    "<footer><div role=alert></div><button class=primary>Salvar</button></footer></form>";
  modal.querySelector("button").onclick = () => modal.close();
  const picker = modal.querySelector('[accept="image/*"]');
  if (picker)
    picker.onchange = async () => {
      const file = picker.files[0];
      if (!file) return;
      try {
        const preview = await resize(file);
        picker.parentElement.querySelector("img")?.remove();
        picker.insertAdjacentHTML("afterend", photo({ photo: preview }));
      } catch {
        picker.value = "";
        alert("Não foi possível ler a imagem. Tente JPEG ou PNG.");
      }
    };
  modal.showModal();
  const clip = recorder(modal);
  const f = modal.querySelector("form");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const row = { ...old, type },
      submit = f.querySelector("footer button");
    submit.disabled = true;
    try {
      const inputs = f.querySelectorAll("input,textarea,select");
      for (const [i, [key, label, k, required]] of list.entries()) {
        const el = inputs[i],
          v = el.value.trim();
        if (k === "audio") {
          const file = clip?.() || el.files[0];
          if (file) {
            if (!/^audio\/[a-z0-9.+-]+$/i.test(file.type) || file.size > 250000)
              throw Error("Escolha um áudio de até 250 KB.");
            row[key] = await new Promise((ok, no) => {
              const r = new FileReader();
              r.onload = () => ok(r.result);
              r.onerror = () => no(Error("Falha na leitura."));
              r.readAsDataURL(file);
            });
          }
          continue;
        }
        if (k === "photo") {
          if (el.files[0]) row[key] = await resize(el.files[0]);
          continue;
        }
        if (required && !v) throw Error("Preencha " + label);
        if (k === "url" && v && !/^https?:\/\//i.test(v))
          throw Error("Use um endereço HTTP ou HTTPS.");
        row[key] = k === "number" && v ? Number(v) : v;
      }
      const error = validate?.(row);
      if (error) throw Error(error);
      await save(row);
    } catch (err) {
      f.querySelector("[role=alert]").textContent = err.message;
      submit.disabled = false;
    }
  };
}
const families = [
  ["hoje", "diario"],
  ["metas", "futuro"],
  ["alimentacao", "agua"],
  ["armario", "calcados", "acessorios", "looks", "roupas"],
  ["closet", "agendaLook", "analisesLook"],
  ["desejos", "links"],
  ["resumo", "historico"],
];
const groups = [
  [
    "Hoje",
    {
      hoje: "Linha do tempo",
      diario: "Diário",
      fotos: "Fotos",
      metas: "Metas e futuro",
      futuro: "Visão de futuro",
    },
  ],
  [
    "Saúde",
    {
      corpo: "Corpo Digital",
      treino: "Treinos",
      alimentacao: "Alimentação e água",
      agua: "Água",
      sono: "Sono",
      rotinas: "Rotinas",
    },
  ],
  [
    "Estilo",
    {
      closet: "Meu dia",
      armario: "Closet",
      calcados: "Calçados",
      acessorios: "Acessórios",
      provador: "Provador",
      looks: "Looks",
      lavanderia: "Lavanderia",
      agendaLook: "Calendário",
      analisesLook: "Análises",
      estetica: "Cuidados",
      referencias: "Inspirações",
      roupas: "Cadastro e preços",
    },
  ],
  [
    "Vida",
    {
      vida: "Minha História",
      desejos: "Desejos e links",
      produtos: "Produtos",
      links: "Links",
      financas: "Finanças",
    },
  ],
  ["Mente", { livros: "Livros", conhecimento: "Conhecimento" }],
  [
    "Evolução",
    {
      resumo: "Panorama",
      retrospectiva: "Retrospectiva",
      historico: "Histórico",
      backup: "Dados na nuvem",
    },
  ],
];
function go(v) {
  view = v;
  render();
  scrollTo(0, 0);
}
const jump = (v, label, cls) => action(label, () => go(v), cls);
const allLabels = Object.assign({}, ...groups.map((g) => g[1]));
function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = "evolution-" + day() + "-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function verifyCloud() {
  if (refreshing)
    throw Error("Sincronização em andamento. Tente novamente em instantes.");
  busy = true;
  const output = main.querySelector("#comparison");
  output.textContent = "Conferindo os registros e as imagens…";
  try {
    const snapshot = await load();
    state = snapshot;
    const rows = snapshot.rows;
    const mark = await fingerprint(rows);
    render();
    main.querySelector("#comparison").innerHTML =
      "<h2 data-comparison>" +
      mark +
      "</h2>" +
      rows.length +
      " registros · " +
      rows.filter((x) => x.photo).length +
      " imagens · " +
      rows.filter((x) => x.type === "diario").length +
      " textos do diário<p>Compare este código nos dois aparelhos sem editar entre as verificações. Ele representa os dados desta conta e não permite entrar nela.</p>";
  } catch (err) {
    output.textContent =
      "Não foi possível concluir a verificação. " + err.message;
  } finally {
    busy = false;
  }
}
function backup() {
  return (
    "<h1>Dados na nuvem</h1><p>Os registros e as fotos ficam no Firestore e acompanham seu Symples ID. A conexão é necessária para ler e salvar. Use a migração apenas se tiver um cofre da versão antiga.</p>" +
    action("Autorizar teste", () => authorize(modal, state.rows)) +
    action("Conferir sincronização", verifyCloud, "primary") +
    '<section id="comparison" role="status"></section>' +
    action("Gerenciar sessões", devices) +
    action("Backup protegido", protectedBackup) +
    action("Restaurar backup ou cofre", migrate) +
    "<h2>Exportar sem proteção</h2><p>O JSON inclui fotos, áudios, lixeira e cartas ainda fechadas. O CSV reúne os campos de texto e números.</p>" +
    ["JSON", "CSV"]
      .map((fmt) =>
        action("Exportar " + fmt, () => {
          if (
            !confirm(
              "Este arquivo ficará legível para qualquer pessoa que o abrir. Continuar?",
            )
          )
            return;
          const keys = [...new Set(state.rows.flatMap(Object.keys))].filter(
            (k) => k !== "photo" && k !== "voice",
          );
          const csv = (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"';
          download(
            fmt === "JSON"
              ? JSON.stringify(state)
              : "\ufeff" +
                  [keys, ...state.rows.map((r) => keys.map((k) => r[k]))]
                    .map((line) => line.map(csv).join(";"))
                    .join("\r\n"),
            "dados." + fmt.toLowerCase(),
          );
        }),
      )
      .join("")
  );
}
function home(rows) {
  if (view === "backup") return backup();
  if (view === "historico")
    return (
      "<h1>Últimas alterações</h1>" +
      state.history
        .map(
          (x) =>
            "<div class=row><small>" +
            esc(x.when) +
            "</small>" +
            esc(x.event) +
            " · " +
            esc(x.title) +
            "</div>",
        )
        .join("")
    );
  if (!["hoje", "resumo"].includes(view)) {
    const fields = [
      ["title", "Título", "text", true],
      ["notes", "Reflexão ou próximo passo", "textarea"],
      ["photo", "Imagem", "photo"],
    ];
    if (view === "metas")
      fields.splice(
        1,
        0,
        ["prazo", "Prazo", "date"],
        [
          "status",
          "Progresso",
          [
            ["Planejada", "Planejada"],
            ["Em curso", "Em curso"],
            ["Concluída", "Concluída"],
          ],
          true,
        ],
      );
    const open = (r) => form(allLabels[view], view, fields, r);
    return (
      "<h1>" +
      allLabels[view] +
      "</h1>" +
      action("+ Adicionar", () => open(), "primary") +
      "<div class=cards>" +
      rows
        .filter((x) => x.type === view)
        .map(
          (x) =>
            "<article class=card>" +
            photo(x) +
            "<small>" +
            esc(x.status || x.date) +
            " " +
            esc(x.prazo) +
            "</small><h2>" +
            esc(x.title) +
            "</h2><p>" +
            esc(x.notes) +
            "</p>" +
            action("Editar", () => open(x)) +
            action("Excluir", () => remove(x), "danger") +
            "</article>",
        )
        .join("") +
      "</div>"
    );
  }
  const report = view === "resumo",
    end = report ? day() : date;
  const days = Array.from({ length: report ? period : 1 }, (_, i) =>
    new Date(Date.parse(end) - 86400000 * i).toISOString().slice(0, 10),
  ).reverse();
  const items = rows.filter((x) => x.date >= days[0] && x.date <= end);
  const total = (type, k) =>
    items
      .filter((x) => x.type === type && x[k])
      .reduce((s, x) => s + Number(x[k]), 0) || "—";
  const counts = days.map((d) => items.filter((x) => x.date === d).length);
  const metrics = [
    ["Dias com registros", counts.filter(Boolean).length],
    ["Páginas lidas", total("leitura", "paginas")],
    ["Minutos de leitura", total("leitura", "minutos")],
    ["Água e bebidas · ml", total("agua", "ml")],
    ["Treinos", items.filter((x) => x.type === "treino").length || "—"],
  ];
  return (
    "<div class=hero><small>" +
    (report
      ? "RETROSPECTIVA  /  " + days[0] + " — " + end
      : "SEU DIA  /  " +
        new Date(end + "T12:00").toLocaleDateString("pt-BR", {
          day: "numeric",
          month: "long",
        })) +
    "</small><h1>" +
    (report ? "Seu ritmo" : "Meu dia") +
    "</h1><div class=actions>" +
    (report
      ? [7, 30, 365]
          .map((n) =>
            action(
              n + " dias",
              () => {
                period = n;
                render();
              },
              n === period ? "primary" : "",
            ),
          )
          .join("")
      : action(
          "+ 250 ml",
          () =>
            save({
              date,
              title: "Água · 250 ml",
              type: "agua",
              ml: 250,
              bebida: "Água",
            }),
          "primary",
        ) +
        jump("livros", "Minha biblioteca") +
        jump("treino", "Treinar") +
        jump("diario", "Escrever")) +
    "</div></div><div class=metrics>" +
    metrics
      .slice(report ? 0 : 1)
      .map(
        ([k, v]) =>
          "<div class=metric><small>" +
          k +
          "</small><strong>" +
          v +
          "</strong></div>",
      )
      .join("") +
    "</div>" +
    (report
      ? compare(items) +
        "<h2>Registros por dia</h2><div class=chart>" +
        counts
          .map(
            (n, i) =>
              '<i title="' +
              days[i] +
              " · " +
              n +
              '" style="height:' +
              (100 * n) / Math.max(...counts, 1) +
              '%"></i>',
          )
          .join("") +
        "</div><p>O traço indica ausência de dados. A contagem inclui planos e cadastros.</p>"
      : '<header><h2>Linha do tempo</h2><input type=date aria-label=Data value="' +
        date +
        '"></header>') +
    (items
      .map(
        (x) =>
          "<div class=row><small>" +
          esc(report ? x.date : x.time) +
          "</small><b>" +
          esc(x.title || x.type) +
          "</b>" +
          jump(
            {
              rotina: "rotinas",
              exercicio: "treino",
              alimento: "alimentacao",
              planoMeal: "alimentacao",
              receita: "alimentacao",
              limite: "financas",
              avaliacao: "produtos",
              preco: "produtos",
              vestir: "looks",
              livro: "livros",
              leitura: "livros",
              produto: "produtos",
              roupa: "roupas",
              compra: "financas",
              uso: "produtos",
              metaLeitura: "livros",
              ficha: "treino",
              metaAgua: "agua",
              link: "links",
              look: "looks",
              despesa: "financas",
            }[x.type] ||
              (types.includes(x.type)
                ? "vida"
                : allLabels[x.type]
                  ? x.type
                  : "historico"),
            (allLabels[x.type] || x.type) + " ↗",
          ) +
          "</div>",
      )
      .join("") ||
      "<p>Nenhum registro neste período. Comece com um copo de água ou uma leitura.</p>")
  );
}
function render(reason) {
  releaseLife();
  const keep =
    reason === "region" && view === "corpo" && main.querySelector("#anatomy");
  const dress = view === "provador" && main.querySelector("#dress");
  if (!keep && !dress) {
    release();
    releaseCloset();
  }
  actions.length = 0;
  const [group, tabs] = groups.find((g) => g[1][view]);
  const trash = state.rows.filter((r) => r.trashed);
  const rows = state.rows
    .filter(
      (r) =>
        r.type !== "mala" &&
        !r.trashed &&
        (view === "vida" || r.type !== "carta" || r.openOn <= day()),
    )
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const ctx = {
    clock,
    redraw: render,
    view,
    rows,
    today: day(),
    esc,
    action,
    form,
    remove,
    save,
    photo,
    go,
    money: (x) =>
      Number(x).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  };
  const content =
    view === "vida"
      ? life({ ...ctx, trash })
      : ["fotos", "retrospectiva"].includes(view)
        ? ""
        : group === "Mente"
          ? reading(ctx)
          : group === "Saúde" || ["estetica", "referencias"].includes(view)
            ? health(ctx)
            : ["Estilo", "Vida"].includes(group)
              ? shop(ctx)
              : home(rows);
  const sections = families.find((items) => items.includes(view));
  const sectionNav = sections
    ? '<nav class="sectionNav" aria-label="' +
      tabs[sections[0]] +
      '">' +
      sections
        .map((v) =>
          action(
            {
              desejos: "Desejos",
              metas: "Metas",
              armario: "Peças",
              roupas: "Preços",
              alimentacao: "Refeições",
            }[v] || tabs[v],
            () => go(v),
            v === view ? "selected" : "",
          ).replace(
            "data-a",
            'data-category="' +
              v +
              '" ' +
              (v === view ? 'aria-current="page" ' : "") +
              "data-a",
          ),
        )
        .join("") +
      "</nav>"
    : "";
  const markup =
    shell({
      groups,
      group,
      view: sections?.[0] || view,
      screen: view,
      families,
      action,
      brand: brandContent,
      home: () => {
        document.body.classList.remove("immersive");
        date = day();
        syncDate(date, date);
        go("hoje");
      },
      go,
      refresh,
      logout,
      render,
    }) +
    sectionNav +
    (view === "hoje"
      ? (date === day() ? welcome(ctx) : "") +
        journal({
          ...ctx,
          date,
          pick: (d) => {
            date = d;
            syncDate(d, day());
            render();
          },
        })
      : atlas(ctx)) +
    content +
    "</section>";
  if (dress) {
    const tree = document.createElement("template");
    tree.innerHTML = markup;
    // Replace siblings along the path to the viewer without detaching WebGL.
    let live = dress,
      fresh = tree.content.querySelector("#dress");
    if (!dress.querySelector("canvas")) {
      const svg = dress.querySelector("svg"),
        next = fresh.querySelector("svg");
      if (svg && next) svg.innerHTML = next.innerHTML;
      else dress.innerHTML = fresh.innerHTML;
    }
    while (live !== main) {
      const parent = live.parentNode,
        source = fresh.parentNode;
      while (live.previousSibling) live.previousSibling.remove();
      while (live.nextSibling) live.nextSibling.remove();
      while (fresh.previousSibling) live.before(source.firstChild);
      while (fresh.nextSibling) live.after(source.lastChild);
      live = parent;
      fresh = source;
    }
  } else if (!keep) main.innerHTML = markup;
  else {
    // Keep the active canvas and its ancestors connected. Rebind action indices after render.
    const template = document.createElement("template");
    template.innerHTML = markup;
    const fresh = template.content.querySelector(".digital");
    const current = main.querySelector(".digital");
    const oldSvg = keep.querySelector("svg");
    if (oldSvg) {
      const paths = fresh.querySelectorAll("#anatomy [data-region]");
      keep.querySelectorAll("[data-region]").forEach((node, i) => {
        for (const attr of [
          "data-region",
          "fill",
          "stroke",
          "stroke-width",
          "d",
        ])
          node.setAttribute(
            attr,
            paths[i]
              .getAttribute(attr)
              .replace(
                /url\(#skin\d+\)/,
                "url(#" + oldSvg.querySelector("linearGradient").id + ")",
              ),
          );
        node.parentElement.setAttribute(
          "transform",
          paths[i].parentElement.getAttribute("transform"),
        );
      });
    }
    const lab = current.querySelector(".lab");
    const nextLab = fresh.querySelector(".lab");
    current
      .querySelectorAll(
        "header button[data-a],.tabs button[data-a],.stage button[data-a]",
      )
      .forEach((button, i) => {
        button.dataset.a = fresh.querySelectorAll(
          "header button[data-a],.tabs button[data-a],.stage button[data-a]",
        )[i].dataset.a;
      });
    lab
      .querySelector(".reading")
      .replaceWith(nextLab.querySelector(".reading"));
    while (lab.nextSibling) lab.nextSibling.remove();
    while (nextLab.nextSibling) current.append(nextLab.nextSibling);
  }
  tidy();
  const input = main.querySelector("header input[type=date]");
  if (input)
    input.onchange = () => {
      if (input.value) {
        date = input.value;
        syncDate(date, day());
        render();
      }
    };
}
function compare(items) {
  const byDay = new Map();
  for (const x of items) {
    if (!byDay.has(x.date)) byDay.set(x.date, {});
    const d = byDay.get(x.date);
    if (x.type === "treino") d.treino = true;
    if (x.type === "sono" && x.minutos) d.sono = (d.sono || 0) + x.minutos;
    if (x.type === "leitura" && x.minutos)
      d.leitura = (d.leitura || 0) + x.minutos;
    if (x.type === "alimentacao" && x.kcal !== "" && x.kcal != null)
      d.kcal =
        (d.kcal || 0) +
        (x.kcal * x.quantidade) / (x.base === "100 g" ? 100 : 1);
  }
  const days = [...byDay.values()];
  function avg(key, filter = () => true) {
    const known = days.filter((d) => filter(d) && Number.isFinite(d[key]));
    if (!known.length) return "—";
    return (
      (
        known.reduce((n, d) => n + d[key], 0) /
        known.length /
        (key === "sono" ? 60 : 1)
      ).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) +
      " · " +
      known.length +
      " d"
    );
  }
  const weights = items.filter((x) => x.type === "corpo" && x.peso > 0);
  const entries = [
    ["Sono em dias com treino (h)", avg("sono", (d) => d.treino)],
    ["Sono sem treino registrado (h)", avg("sono", (d) => !d.treino)],
    ["Leitura por dia com duração (min)", avg("leitura")],
    ["Energia registrada por dia (kcal)", avg("kcal")],
    [
      "Peso inicial → final (kg)",
      weights.length > 1
        ? Number(weights.at(-1).peso) + " → " + Number(weights[0].peso)
        : "—",
    ],
  ];
  return (
    "<h2>Hábitos e corpo</h2><p>Médias dos dias com dados e número de dias usados. Registros parciais podem alterar as médias. A comparação usa a data informada e não indica causa.</p>" +
    entries
      .map(
        ([label, value]) =>
          "<div class=row>" + label + "<b>" + value + "</b></div>",
      )
      .join("")
  );
}

start();

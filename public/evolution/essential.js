import { icons as ic } from "./icons.js";
const mobile = matchMedia("(max-width: 850px)");
export function menu(id, title, content, label = "", cls = "") {
  return (
    '<button type="button" class="trigger ' +
    cls +
    '" aria-label="' +
    title +
    '" aria-expanded="false" aria-controls="' +
    id +
    '" data-menu="' +
    id +
    '">' +
    (label || ic.Ellipsis) +
    '</button><div class="fly" popover="auto" id="' +
    id +
    '" aria-label="' +
    title +
    '">' +
    content +
    "</div>"
  );
}
export function shell({
  groups,
  group,
  view,
  action: a,
  brand,
  go,
  refresh,
  logout,
  render,
}) {
  const jump = (v, l) =>
    a(l, () => go(v), view === v ? "selected" : "").replace(
      "data-a",
      'data-view="' + v + '" data-a',
    );
  const entries = (links) =>
    Object.entries(links)
      .map(([v, l]) => jump(v, l))
      .join("");
  const icons = ["House", "Activity", "Shirt"];
  const nav = groups.map(([name, links], i) =>
    menu(
      "group" + i,
      name,
      entries(links),
      (icons[i] ? ic[icons[i]] : "") +
        "<span>" +
        name +
        "</span>" +
        ic.ChevronDown,
      "sectionLink group" + i + (group === name ? " active" : ""),
    ),
  );
  const quick = [
    ["corpo", "Medida", "Medir agora"],
    ["treino", "Treino", "+ "],
    ["alimentacao", "Refeição", "+ "],
    ["agua", "Água", "+ Bebida"],
    ["hoje", "Diário", "Escrever neste dia"],
    ["fotos", "Foto", "Adicionar foto"],
    ["armario", "Peça", "Nova peça"],
    ["provador", "Look", ""],
    ["livros", "Leitura", "Registrar leitura"],
  ];
  const add = menu(
    "newEntry",
    "Registrar",
    quick
      .map(([v, l, label]) =>
        a(l, () => {
          go(v);
          if (label) {
            const btn = [
              ...document.querySelectorAll(".body button[data-a]"),
            ].find((b) => b.textContent.startsWith(label));
            if (btn) btn.click();
            else if (v === "livros")
              document.querySelector(".body .primary")?.click();
          }
        }),
      )
      .join(""),
    ic.Plus + "<span>Registrar</span>",
    "create",
  );
  const more = menu(
    "moreSections",
    "Mais",
    groups
      .slice(3)
      .map(([name, links]) => "<small>" + name + "</small>" + entries(links))
      .join(""),
    ic.Menu + "<span>Mais</span>",
    "mobileMore" +
      (groups.slice(3).some(([n]) => n === group) ? " active" : ""),
  );
  const title = document.body.classList.contains("discreet")
    ? "Mostrar fotos"
    : "Ocultar fotos";
  const eye = a(
    title,
    () => {
      document.body.classList.toggle("discreet");
      render();
    },
    "tool",
  ).replace(
    ">" + title + "<",
    ' aria-label="' +
      title +
      '" title="' +
      title +
      '">' +
      (document.body.classList.contains("discreet") ? ic.EyeOff : ic.Eye) +
      "<",
  );
  return (
    '<header class="mast">' +
    brand +
    '<nav aria-label="Navegação principal">' +
    nav[0] +
    nav[1] +
    add +
    nav.slice(2).join("") +
    more +
    '</nav><div class="tools">' +
    eye +
    '<button class="tool focusMode" aria-label="Modo foco">' +
    ic.Maximize2 +
    "</button>" +
    menu(
      "account",
      "Conta",
      '<a href="/">Hub Central</a>' +
        a("Sincronizar", () => refresh(true)) +
        a("Sair", logout),
      ic.UserRound,
      "tool",
    ) +
    '</div></header><section class="body" data-screen="' +
    view +
    '">'
  );
}
let opened, hover;
function hide() {
  if (opened) {
    const { panel, btn } = opened;
    opened = null;
    btn.setAttribute("aria-expanded", "false");
    if (panel.hidePopover && panel.matches(":popover-open"))
      panel.hidePopover();
    else panel.removeAttribute("data-show");
  }
}
function position() {
  if (!opened) return;
  const { panel, btn } = opened;
  if (!btn.isConnected) {
    hide();
    return;
  }
  if (mobile.matches) {
    panel.style.cssText = "";
    return;
  }
  const box = btn.getBoundingClientRect(),
    below = innerHeight - box.bottom - 16,
    above = box.top - 16;
  const up = below < panel.scrollHeight && above > below;
  panel.style.maxHeight = Math.max(110, up ? above : below) + "px";
  panel.style.left =
    Math.max(10, Math.min(innerWidth - panel.offsetWidth - 10, box.left)) +
    "px";
  panel.style.top =
    Math.max(8, up ? box.top - panel.offsetHeight - 7 : box.bottom + 7) + "px";
}
function open(btn, byHover = false) {
  if (opened?.btn === btn) {
    if (!byHover && !opened.hover) hide();
    else if (opened) opened.hover = byHover;
    return;
  }
  hide();
  const panel = document.getElementById(btn.dataset.menu);
  if (!panel) return;
  opened = { panel, btn, hover: byHover };
  btn.setAttribute("aria-expanded", "true");
  panel.style.cssText = "";
  if (panel.showPopover) panel.showPopover();
  else panel.dataset.show = "1";
  if (panel.showPopover)
    panel.ontoggle = () => {
      if (opened?.panel === panel && !panel.matches(":popover-open")) hide();
    };
  position();
  const search = panel.querySelector("input[type=search]");
  if (search) {
    search.value = "";
    const fold = (s) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    search.oninput = () => {
      for (const b of panel.querySelectorAll("button"))
        b.hidden = !fold(b.textContent).includes(fold(search.value));
    };
    search.oninput();
    if (!mobile.matches) search.focus();
  }
}
function focusMode() {
  const active = document.body.classList.toggle("immersive");
  const b = document.querySelector(".focusMode");
  if (b) {
    b.innerHTML = active ? ic.Minimize2 : ic.Maximize2;
    b.setAttribute("aria-label", active ? "Sair do foco" : "Modo foco");
  }
  scrollTo(0, 0);
}
document.addEventListener(
  "click",
  (e) => {
    clearTimeout(hover);
    const btn = e.target.closest("[data-menu]");
    if (btn) {
      open(btn);
      return;
    }
    if (e.target.closest(".focusMode")) focusMode();
    if (
      opened &&
      (!opened.panel.contains(e.target) || e.target.closest("button,a"))
    )
      hide();
  },
  true,
);
document.addEventListener("pointerover", (e) => {
  clearTimeout(hover);
  const btn = e.target.closest(".sectionLink");
  if (btn && e.pointerType === "mouse" && !mobile.matches)
    hover = setTimeout(() => {
      if (btn.isConnected && btn.matches(":hover")) open(btn, true);
    }, 230);
  else if (opened?.hover && !opened.panel.contains(e.target))
    hover = setTimeout(hide, 320);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && opened) {
    const b = opened.btn;
    hide();
    b.focus();
    return;
  }
  if (
    e.key === "Escape" &&
    document.body.classList.contains("immersive") &&
    !document.querySelector("dialog[open]")
  )
    focusMode();
  if (
    opened &&
    !e.target.closest("select") &&
    ["ArrowDown", "ArrowUp"].includes(e.key)
  ) {
    const list = [...opened.panel.querySelectorAll("button:not([hidden]),a")];
    if (!list.length) return;
    e.preventDefault();
    const i = list.indexOf(document.activeElement);
    list[
      (i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length
    ].focus();
  }
});
window.addEventListener("resize", position);
window.addEventListener("scroll", position, { passive: true });
export function tidy() {
  hide();
  if (document.body.classList.contains("immersive")) {
    const b = document.querySelector(".focusMode");
    b.innerHTML = ic.Minimize2;
    b.setAttribute("aria-label", "Sair do foco");
  }
  const root = document.querySelector("main>.body");
  if (!root) return;
  for (const b of document.querySelectorAll(".fly button.selected"))
    b.setAttribute("aria-current", "page");
  const current = document.querySelector(".mast [data-view].selected");
  if (
    !root.querySelector("h1,.screenTitle") &&
    current &&
    root.dataset.screen !== "hoje"
  ) {
    const h = document.createElement("h1");
    h.className = "screenTitle";
    h.textContent = current.textContent;
    root.prepend(h);
  }
  let index = 0;
  for (const row of root.querySelectorAll(
    ".card>.actions,.memory>.actions,.outfit>.actions,.section>.actions,.closet>.actions,.feature>.actions,.journal>.controls,.washbar>.actions,.itemHero .actions",
  )) {
    if (row.querySelector(".fly")) continue;
    const list = [...row.querySelectorAll(":scope > button[data-a]")];
    const overflow = list.filter(
      (b, i) =>
        b.classList.contains("danger") ||
        b.textContent.startsWith("Editar") ||
        (i >= 3 && !b.classList.contains("primary")),
    );
    if (!overflow.length || list.length < 2) continue;
    row.insertAdjacentHTML(
      "beforeend",
      menu("actions" + index++, "Mais ações", ""),
    );
    row.lastElementChild.append(...overflow);
  }
  for (const btn of root.querySelectorAll(".fly button.selected"))
    btn.setAttribute("aria-current", "true");
  const filter = root.querySelector(".closetFilters");
  if (filter && !filter.querySelector(".fly")) {
    const selects = [...filter.querySelectorAll("select")];
    filter.insertAdjacentHTML(
      "beforeend",
      menu("filters", "Filtros", "", ic.SlidersHorizontal + " Filtros"),
    );
    filter.lastElementChild.append(...selects);
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest(
    "[data-zoom], [aria-controls=camera] + .fly button",
  );
  if (!el) return;
  const target = document.querySelector("#anatomy");
  if (!target) return;
  const size = el.dataset.zoom
    ? Math.max(
        0.8,
        Math.min(
          1.8,
          Number(target.dataset.zoom || 1) + Number(el.dataset.zoom) * 0.2,
        ),
      )
    : 1;
  target.dataset.zoom = size;
  target.style.transform = "scale(" + size + ")";
});

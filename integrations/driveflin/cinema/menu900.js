// A non-modal menu stays next to its trigger, including inside a fullscreen player.
function menu900(anchor, html, label, classes = "") {
  const active = document.querySelector("dialog.context900[open]");
  active?.close();
  if (active && active.source900 === anchor) return;
  const d = document.createElement("dialog");
  d.source900 = anchor;
  d.className = "context900 " + classes;
  d.ariaLabel = label;
  d.innerHTML = html;
  const parent =
    anchor?.closest("dialog[open]") ||
    document.fullscreenElement ||
    document.body;
  parent.append(d);
  anchor?.setAttribute("aria-expanded", "true");
  d.show();
  const life = new AbortController();
  const listen = (el, key, fn) =>
    el?.addEventListener(key, fn, { capture: true, signal: life.signal });
  function place() {
    if (!d.open) return;
    const g = 9,
      w = d.offsetWidth,
      h = d.offsetHeight,
      v = window.visualViewport;
    const W = v?.width || innerWidth,
      H = v?.height || innerHeight,
      l = v?.offsetLeft || 0,
      t = v?.offsetTop || 0;
    const a = anchor?.getBoundingClientRect() || {
      left: W,
      right: W,
      top: H / 2,
      bottom: H / 2,
    };
    if (
      anchor &&
      (!anchor.isConnected ||
        a.bottom < t ||
        a.top > t + H ||
        a.left > l + W ||
        a.right < l)
    )
      return d.close();
    const side = a.right + w + 2 * g < W + l || a.left - w - 2 * g > l;
    const x = side
      ? a.right + w + 2 * g < W + l
        ? a.right + g
        : a.left - w - g
      : a.right - w;
    const y = side
      ? a.top - 5
      : a.bottom + h + 2 * g <= t + H
        ? a.bottom + g
        : a.top - h - g;
    d.style.setProperty(
      "left",
      Math.max(l + g, Math.min(x, l + W - w - g)) + "px",
      "important",
    );
    d.style.setProperty(
      "top",
      Math.max(t + g, Math.min(y, t + H - h - g)) + "px",
      "important",
    );
  }
  const observer = new ResizeObserver(place);
  observer.observe(d);
  listen(window, "resize", place);
  listen(window, "scroll", place);
  listen(window.visualViewport, "resize", place);
  listen(document, "pointerdown", (e) => {
    if (!d.contains(e.target) && !anchor?.contains(e.target)) d.close();
  });
  listen(document, "focusin", (e) => {
    if (!d.contains(e.target) && !anchor?.contains(e.target)) d.close();
  });
  listen(d, "click", (e) => {
    if (e.target.closest("button,a")) setTimeout(() => d.close(), 0);
  });
  listen(window, "keydown", (e) => {
    if (!d.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      d.close();
      anchor?.focus({ preventScroll: true });
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    const buttons = [
      ...d.querySelectorAll("button:not(:disabled),a,summary"),
    ].filter((b) => b.getClientRects().length);
    const n = buttons.indexOf(document.activeElement);
    e.preventDefault();
    e.stopImmediatePropagation();
    buttons[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? buttons.length - 1
          : (n + (e.key === "ArrowUp" ? -1 : 1) + buttons.length) %
            buttons.length
    ]?.focus();
  });
  d.reopen900 = () => menu900(anchor, html, label, classes);
  d.onclose = () => {
    life.abort();
    observer.disconnect();
    anchor?.setAttribute("aria-expanded", "false");
    d.remove();
  };
  place();
  globalThis.SymplesUI?.play(d,"menu");
  d.querySelector("button,a,summary")?.focus({ preventScroll: true });
  return d;
}

import './symples-ui.js';

type Effect = 'enter' | 'menu' | 'fade' | 'pop' | 'rise' | 'slide' | 'prev';
type Effects = {
  enabled(): boolean;
  light(): boolean;
  play(el: Element | null | undefined, name?: Effect, delay?: number): Animation | undefined;
  cascade(elements: Iterable<Element>): void;
  value(name: 'sweep' | 'cross' | 'enter', time: number): number;
  arrange(container: Element | null, selector: string): () => void;
};

export function hubMotion() {
  if (typeof document === 'undefined' || document.documentElement.dataset.hubMotion === 'off') return;
  const api = (globalThis as typeof globalThis & { SymplesUI?: Effects }).SymplesUI;
  return api?.enabled() ? api : undefined;
}

// React invokes ref cleanup on unmount. Observe only changes in an actual
// metric grid, never the whole workspace or the contents of masked fields.
export function metricMotion(grid: HTMLDivElement | null) {
  if (!grid) return;
  const selector = '[data-hub-metric-value]';
  const observer = new MutationObserver(changes => {
    const ui = hubMotion();
    if (!ui || document.documentElement.dataset.hubPrivacy === 'active') return;
    const values = new Set<Element>();
    for (const { target } of changes) {
      const el = target instanceof Element ? target : target.parentElement;
      const value = el?.closest(selector);
      if (value) values.add(value);
    }
    for (const el of values) ui.play(el, 'rise');
  });
  observer.observe(grid, {subtree:true, childList:true, characterData:true});
  return () => observer.disconnect();
}

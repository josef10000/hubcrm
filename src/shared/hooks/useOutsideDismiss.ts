import { useEffect, useRef, type RefObject } from 'react';

interface DismissOptions {
  escape?: boolean;
  additionalRefs?: readonly RefObject<HTMLElement | null>[];
  ignorePopups?: boolean;
}
interface Layer {
  id: symbol;
  ref: RefObject<HTMLElement | null>;
  close(): void;
  options: DismissOptions;
}
const layers = new Map<symbol, Layer>();
function lastLayer() {
  return [...layers.values()].at(-1);
}
function outside(event: PointerEvent) {
  const path = event.composedPath();
  while (true) {
    const layer = lastLayer();
    if (!layer) return;
    if ([layer.ref, ...(layer.options.additionalRefs || [])].some(ref => ref.current && path.includes(ref.current))) return;
    if (layer.options.ignorePopups !== false && path.some(target => target instanceof Element && target.hasAttribute('data-hub-popup'))) return;
    // Remove before invoking React state updates so the same pointer event can dismiss
    // every layer it truly landed outside of, stopping at the first containing layer.
    layers.delete(layer.id);
    layer.close();
  }
}
function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const layer = lastLayer();
  if (!layer || layer.options.escape === false) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  layer.close();
}

/** Dismiss layers from the top down until the pointer lands inside one of them. */
export function useOutsideDismiss(open: boolean, onClose: () => void, ref: RefObject<HTMLElement | null>, options: DismissOptions = {}) {
  const latest = useRef({ onClose, options });
  latest.current = { onClose, options };
  useEffect(() => {
    if (!open) return;
    const id = Symbol('hub-layer');
    layers.set(id, { id, ref, close: () => latest.current.onClose(), get options() { return latest.current.options; } });
    if (layers.size === 1) {
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('keydown', escape, true);
    }
    return () => {
      layers.delete(id);
      if (!layers.size) {
        document.removeEventListener('pointerdown', outside, true);
        document.removeEventListener('keydown', escape, true);
      }
    };
  }, [open, ref]);
}

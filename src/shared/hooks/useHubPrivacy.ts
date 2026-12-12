import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;

function subscribe(refresh: () => void) {
  listeners.add(refresh);
  if (!observer) {
    observer = new MutationObserver(() => listeners.forEach(notify => notify()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-privacy'] });
  }
  return () => {
    listeners.delete(refresh);
    if (!listeners.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

function privacyActive() {
  return document.documentElement.dataset.hubPrivacy === 'active';
}

export function useHubPrivacy() {
  return useSyncExternalStore(subscribe, privacyActive, () => false);
}

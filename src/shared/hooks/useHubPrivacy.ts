import { useSyncExternalStore } from 'react';

function subscribe(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-privacy'] });
  return () => observer.disconnect();
}

function privacyActive() {
  return document.documentElement.dataset.hubPrivacy === 'active';
}

export function useHubPrivacy() {
  return useSyncExternalStore(subscribe, privacyActive, () => false);
}

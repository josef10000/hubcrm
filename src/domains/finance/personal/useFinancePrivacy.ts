import { useSyncExternalStore } from 'react';

function subscribe(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-privacy'] });
  return () => observer.disconnect();
}

function privacyActive() {
  return document.documentElement.dataset.hubPrivacy === 'active';
}

export function useFinancePrivacy(discreet = false) {
  const globalPrivacy = useSyncExternalStore(subscribe, privacyActive, () => false);
  return discreet || globalPrivacy;
}

export function privateFinanceLabel(label: string, masked: boolean) {
  return masked ? label.replace(/\d+(?:[.,:/-]\d+)*/g, '****') : label;
}

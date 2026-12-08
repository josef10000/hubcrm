import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';

export function useFinancePrivacy(discreet = false) {
  const globalPrivacy = useHubPrivacy();
  return discreet || globalPrivacy;
}

export function privateFinanceLabel(label: string, masked: boolean) {
  return masked ? label.replace(/\d+(?:[.,:/-]\d+)*/g, '****') : label;
}

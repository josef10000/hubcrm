import type { Item18, Cap18 } from '@/shared/operations/secrets18';
export type Agent = { id: string; name: string };
export const agentName = (id: string, agents: Agent[]) =>
  id === 'external' ? 'Sistema externo' : agents.find((a) => a.id === id)?.name || id;
export const dateTime = (t: number) =>
  t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca';
export const money = (n: number) =>
  (n / 1e6).toLocaleString('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });
export const micros = (value: string) => Math.round(Number(value.replace(',', '.')) * 1e6);
export const localTime = (t: number) =>
  t ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
export const toggle = (list: Cap18[], cap: Cap18) =>
  list.includes(cap) ? list.filter((c) => c !== cap) : [...list, cap];
export function status(item: Item18, now: number) {
  if (!item.enabled) return 'Pausada';
  if (item.expiresAt && item.expiresAt <= now) return 'Expirada';
  if (item.testedAt && !item.valid) return 'Revisar teste';
  const warning = expiration181(item.expiresAt, now);
  if (warning) return warning;
  if (now - (item.lastUsed || item.createdAt) >= 30 * 86400000) return 'Sem uso há 30 dias';
  return 'Ativa';
}

export function expiration181(expiresAt: number, now: number) {
  if (!expiresAt) return '';
  const remaining = Math.ceil((expiresAt - now) / 86400000);
  if (remaining <= 0) return 'Expirada';
  return remaining <= 1
    ? 'Vence em até 24h'
    : remaining <= 7
      ? 'Vence em até 7 dias'
      : remaining <= 15
        ? 'Vence em até 15 dias'
        : remaining <= 30
          ? 'Vence em até 30 dias'
          : '';
}

// No currency conversion, dates of birth or linkage to business accounts.
// Receipt codes are stable indices. Append, never reorder.
export const outings = [
  ['cafe', 2, 'Café'],
  ['trucks', 3, 'Lanche'],
  ['foodcourt', 4, 'Almoço'],
  ['sushi', 5, 'Combinado'],
  ['cinema', 5, 'Ingresso'],
  ['openCinema', 3, 'Pipoca'],
  ['bowling', 4, 'Boliche'],
  ['game', 2, 'Ficha de jogo'],
  ['market', 3, 'Compras'],
  ['konbini', 2, 'Lanche rápido'],
  ['planetarium', 4, 'Sessão de estrelas'],
  ['sauna', 3, 'Sauna'],
  ['fair', 3, 'Parque de diversões'],
  ['shop', 3, 'Refeição'],
  ['music', 2, 'Ensaio'],
  ['robotics', 3, 'Kit de peças'],
  ['courts', 2, 'Raquete'],
  ['photo', 1, 'Retrato'],
] as const;
const index = new Map<string, number>(outings.map(([key], i) => [key, i]));
export function price(key: string) {
  return outings[index.get(key) ?? -1]?.[1] ?? 0;
}
export type Pocket = {
  balance: number;
  stipend: number;
  visit: number;
  stamps: number;
  log: number[];
};
export function restorePocket(value: Pocket | undefined, now: number): Pocket | undefined {
  if (!value) return;
  const { balance, stipend, visit, stamps, log } = value;
  if (
    ![balance, stipend, visit, stamps].every(Number.isSafeInteger) ||
    balance < 0 ||
    balance > 99 ||
    visit > now ||
    visit < -1 ||
    stipend > now ||
    stipend < 0 ||
    stamps < 0 ||
    stamps >= 2 ** outings.length ||
    !Array.isArray(log) ||
    log.length > 4 ||
    !log.every((i) => Number.isInteger(i) && i >= 0 && i < outings.length)
  )
    return;
  return { balance, stipend, visit, stamps, log };
}
export function disposeCredits(old: Pocket | undefined, now: number, since: number, key: string): Pocket {
  const pocket = old ?? { balance: 20, stipend: now, visit: -1, stamps: 0, log: [] };
  // Only one allowance on returning from a long absence.
  const p =
    now - pocket.stipend >= 900000
      ? { ...pocket, balance: Math.min(99, pocket.balance + 14), stipend: now }
      : pocket;
  const i = index.get(key);
  if (i === undefined || now - since < 20000 || p.visit >= since || p.balance < outings[i][1]) return p;
  const stamps = p.stamps | (1 << i);
  const bonus = stamps !== p.stamps && stampCount(stamps) % 4 === 0 ? 5 : 0;
  return {
    ...p,
    visit: since,
    stamps,
    balance: Math.min(99, p.balance - outings[i][1] + bonus),
    log: [i, ...p.log].slice(0, 4),
  };
}
export function stampCount(n: number) {
  let count = 0;
  while (n) {
    n &= n - 1;
    count++;
  }
  return count;
}

// Each resident has a distinct, repeatable route. Goals only bias free time.
export function nextStamp(seed: number, pocket: Pocket) {
  for (let n = 0; n < outings.length; n++) {
    const candidate = (seed + 5 * n) % outings.length;
    if ((pocket.stamps & (1 << candidate)) === 0) return outings[candidate];
  }
}

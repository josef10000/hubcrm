import type { Rating } from './knowledge';
export function quadrant([demand, , difficulty, margin]: Rating) {
  return (difficulty > 3 ? 1 : 0) + (demand + margin >= 8 ? 0 : 2);
}
export function forecast(values: string[]) {
  const [initial, margin, monthly] = values.map((v) => Number(v.replace(',', '.')));
  if (
    values.length !== 3 ||
    values.some((v) => !/^\d{1,8}([.,]\d{1,2})?$/.test(v)) ||
    margin <= 0 ||
    !Number.isInteger(monthly) ||
    monthly <= 0
  )
    return null;
  const cost = Math.round(initial * 100),
    unit = Math.round(margin * 100);
  if (!Number.isSafeInteger(unit * monthly * 12)) return null;
  const units = Math.ceil(cost / unit);
  return { units, months: Math.ceil(units / monthly), year: unit * monthly * 12 - cost };
}

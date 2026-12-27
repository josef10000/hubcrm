// LC 123/2006, art. 18 §1º-A and annexes I–V. Gross rate only, before segregation.
const brackets = [180000, 360000, 720000, 1800000, 3600000, 4800000];
const tables = {
  I: [
    [400, 0],
    [730, 5940],
    [950, 13860],
    [1070, 22500],
    [1430, 87300],
    [1900, 378000],
  ],
  II: [
    [450, 0],
    [780, 5940],
    [1000, 13860],
    [1120, 22500],
    [1470, 85500],
    [3000, 720000],
  ],
  III: [
    [600, 0],
    [1120, 9360],
    [1350, 17640],
    [1600, 35640],
    [2100, 125640],
    [3300, 648000],
  ],
  IV: [
    [450, 0],
    [900, 8100],
    [1020, 12420],
    [1400, 39780],
    [2200, 183780],
    [3300, 828000],
  ],
  V: [
    [1550, 0],
    [1800, 4500],
    [1950, 9900],
    [2050, 17100],
    [2300, 62100],
    [3050, 540000],
  ],
};
export type Annex = keyof typeof tables;
export const annexes = Object.keys(tables) as Annex[];
function positive(...xs: number[]) {
  if (xs.some((n) => !Number.isSafeInteger(n) || n < 0 || n > 999999999999)) throw Error('Revise as bases.');
}
function fraction(n: bigint, d: bigint) {
  return Number((n + d / 2n) / d);
}
export function simples78(annex: Annex, annual: number, base: number) {
  positive(annual, base);
  const i = brackets.findIndex((b) => annual <= b * 100);
  if (!annual || i < 0 || !annexes.includes(annex)) throw Error('Fora do intervalo da tabela.');
  const [bp, discount] = tables[annex][i];
  const numerator = BigInt(annual) * BigInt(bp) - BigInt(discount) * 1000000n;
  const denominator = BigInt(annual) * 10000n;
  return {
    band: i + 1,
    rate: bp / 100,
    discount: discount * 100,
    effective: (Number(numerator) * 100) / Number(denominator),
    amount: fraction(BigInt(base) * numerator, denominator),
    room: brackets[i] * 100 - annual,
  };
}
export function mei78(start: number, ytd: number) {
  positive(start, ytd);
  if (!start || start > 12) throw Error('Mês inválido');
  const limit = (13 - start) * 675000;
  return { limit, room: limit - ytd };
}
export function corporate78(irBase: number, csBase: number, months: number) {
  positive(irBase, csBase, months);
  if (months < 1 || months > 12) throw Error('Duração inválida');
  const irpj = fraction(BigInt(irBase) * 15n, 100n);
  const additional = fraction(BigInt(Math.max(0, irBase - months * 2000000)) * 10n, 100n);
  const csll = fraction(BigInt(csBase) * 9n, 100n);
  return { irpj, additional, csll, total: irpj + additional + csll };
}

// Monthly taxable earnings in 2026 only. Excludes exempt and separately taxed amounts.
export function irpf78(gross: number, legal: number) {
  positive(gross, legal);
  if (legal > gross) throw Error('Dedução acima dos rendimentos');
  const deduction = Math.max(60720, legal);
  const base = Math.max(0, gross - deduction);
  const [bp, parcel] =
    base <= 242880
      ? [0, 0]
      : base <= 282665
        ? [750, 18216]
        : base <= 375105
          ? [1500, 39416]
          : base <= 466468
            ? [2250, 67549]
            : [2750, 90873];
  const tax = Math.max(0, fraction(BigInt(base) * BigInt(bp), 10000n) - parcel);
  const reduction = Math.max(
    0,
    Math.min(
      tax,
      gross <= 500000
        ? 31289
        : gross >= 735000
          ? 0
          : fraction(97862000000n - 133145n * BigInt(gross), 1000000n),
    ),
  );
  return { base, tax, reduction, net: tax - reduction };
}
export function dividends78(value: number, previous: number) {
  positive(value, previous);
  const total = value > 5000000 ? fraction(BigInt(value), 10n) : 0;
  if (previous > total) throw Error('Revise retenções anteriores');
  return { total, remaining: total - previous };
}

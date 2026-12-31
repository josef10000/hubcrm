import { describe, it, expect } from 'vitest';
import { cents, parseReport } from './model';
describe('Hub Sorte', () => {
  it('preserva centavos e diferencia zero de campos vazios', () => {
    expect(cents('0')).toBe(0);
    expect(cents('123,45')).toBe(12345);
    expect(cents('8.7')).toBe(870);
    for (const raw of ['', '-1', '1,234', '1.000,25', 'Infinity']) expect(cents(raw)).toBeNull();
  });
  it('verifica contagens, links e ausência de duplicatas', () => {
    const game = {
      id: 'mega-sena',
      label: 'Mega-Sena',
      date: '2020-01-02',
      number: 1,
      total: 1,
      gaps: 0,
      estimate: null,
      revenue: null,
    };
    const data = { updatedAt: '2020-01-02T12:00:00Z', source: 'CAIXA', games: [game] };
    expect(parseReport(data)).toEqual(data);
    for (const games of [[game, game], [{ ...game, total: -1 }], [{ ...game, id: '../admin' }]])
      expect(() => parseReport({ ...data, games })).toThrow();
  });
});

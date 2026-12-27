import { expect, it } from 'vitest';
import { apply148, configure148 } from './company148';
import { emptyBook, review, checks } from './books58';
import { key78, validateItem } from './fiscal78';
const input = {
  revision: 0,
  from: '2026-01',
  cnpj: '',
  regime: 'MEI',
  values: ['Hub Central', 'SP', 'Carapicuíba', '8219999', 'Conferir', 'Conferir', '2026-01-01', 'Caixa'],
};
it('mantém a chave estável após identificar a empresa e não troca o titular', () => {
  const first = configure148(undefined, input);
  const next = configure148(first, { ...input, revision: 1, cnpj: '04252011000110' });
  expect(next.key).toBe(first.key);
  expect(() => configure148(next, { ...input, revision: 2 })).toThrow();
  expect(() => configure148(first, input)).toThrow();
});
it('aplica vigência, preserva fechamento e impede descarte de dados MEI', () => {
  const first = configure148(undefined, input);
  const next = configure148(first, { ...input, revision: 1, from: '2027-01', regime: 'Simples Nacional' });
  const b = apply148(emptyBook(), next, '2026-12');
  expect(b.regime).toBe('MEI');
  expect(apply148(b, next, '2027-01').regime).toBe('Simples Nacional');
  expect(apply148({ ...b, closed: true }, next, '2027-01').regime).toBe('MEI');
  expect(
    apply148(
      { ...b, mei: { amounts: [0, 0, 0, 0, 0, 0], activity: 'Teste', incidence: 'ISS', employees: false } },
      next,
      '2027-01',
    ).policyConflict,
  ).toBe(true);
  expect(() => apply148(b, next, '2025-12')).toThrow();
});
it('dispensa partidas fictícias apenas para mês declarado sem movimento', () => {
  const b = { ...emptyBook(), checks, regime: 'Simples Nacional', idleReason: 'Sem operações neste mês' };
  expect(review(b).blockers).toHaveLength(0);
  expect(review({ ...b, idleReason: '' }).blockers).toContain('Registrar partidas');
  expect(review({ ...b, regime: 'MEI' }).blockers.length).toBeGreaterThan(0);
});
it('separa operações de venda e devolução do mesmo produto', () => {
  const item = (cfop: string) =>
    validateItem(
      { area: 'codes', values: ['sku', '61091000', cfop, 'CSOSN', '102', '0', 'Receita Federal', 'Ref'] },
      1,
    );
  expect(key78(item('5102'))).not.toBe(key78(item('1202')));
});

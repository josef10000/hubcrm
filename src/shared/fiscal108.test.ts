import { it, expect } from 'vitest';
import { annual108, remember108, forecast108, segregate108, type Directory108 } from './fiscal108';
import { emptyBook } from './books58';
import { statement108, reconcile108 } from '../domains/finance/services/reconcile108';
import type { Transaction } from '@/types';
it('mantém favoritos separados de recentes e remove preferência', () => {
  let d: Directory108 = { items: [], preferred: '' };
  d = remember108(d, 'a', 'default', 'Matriz');
  for (let i = 0; i < 20; i++) d = remember108(d, String(i), 'visit');
  expect(d.items).toHaveLength(11);
  expect(d.items[0].name).toBe('Matriz');
  expect(remember108(d, 'a', 'forget').preferred).toBe('');
});
it('soma relatório anual e distingue meses em aberto ou ausentes', () => {
  const row = {
    month: '2026-11',
    opening: '2026-11-21',
    version: 5,
    closed: true,
    report: {
      incidence: 'ISS' as const,
      employees: true,
      activity: 'Teste',
      amounts: [100, 20, 30, 40, 50, 60],
    },
  };
  expect(annual108([row], 'x', '2026').blockers).toEqual(['2026-12']);
  const december = { ...row, month: '2026-12', closed: false };
  const annual = annual108([row, december], 'x', '2026');
  expect(annual.blockers).toEqual(['2026-12']);
  expect(annual.declaration.declaracao).toEqual({
    valorReceitaComercio: 3.6,
    valorReceitaServico: 2.4,
    indicadorEmpregado: true,
  });
  expect(forecast108('2026-12', 10000, 10, 5)[1]).toEqual({ month: '2027-02', revenue: 11000, tax: 550 });
  expect(segregate108(emptyBook(), '2026-01').revenue).toEqual({});
});
it('sinaliza ambiguidades e recusa extratos inválidos', () => {
  const text = 'data;valor;descricao\n2026-10-01;12,35;PIX';
  const rows = statement108(text);
  expect(rows[0].cents).toBe(1235);
  expect(() => statement108(text.replace('10-01', '02-31'))).toThrow();
  const t = { date: Date.parse('2026-10-01T15:00Z'), amount: 12.35, id: 'x', type: 'INCOME' } as Transaction;
  expect(reconcile108([...rows, ...rows], [t], emptyBook(), '2026-10')[0].state).toContain('Ambíguo');
  expect(statement108('<STMTTRN><DTPOSTED>20261001<TRNAMT>-10.30</STMTTRN>')[0].cents).toBe(-1030);
});

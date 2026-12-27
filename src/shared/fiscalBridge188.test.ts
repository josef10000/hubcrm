import { it, expect } from 'vitest';
import { emptyBook } from './books58';
import { summary188 } from './fiscalBridge188';
it('consolida os custos pelo SKU sem expor lançamentos ou documentos', () => {
  const book = emptyBook();
  const base = {
    date: '2026-02-10',
    memo: 'confidencial',
    source: 'pedido-secreto',
    line: '',
    center: '',
    brand: '',
    product: ' ABC ',
    flow: '',
  };
  book.entries.push(
    { ...base, debit: '1.1.01', credit: '4.1.01', amount: 5000 },
    { ...base, debit: '5.1.01', credit: '1.1.01', amount: 3200 },
  );
  book.fiscal = [{ area: 'product', version: 1, at: 1, values: ['ABC', 'classificacao-privada'] }];
  const summary = summary188(book, '2026-02');
  expect(summary.products).toMatchObject([{ name: 'ABC', gross: 5000, cost: 3200, profit: 1800 }]);
  expect(summary.classified).toEqual(['ABC']);
  expect(summary.unlinked).toBe(1);
  expect(JSON.stringify(summary)).not.toMatch(/confidencial|pedido-secreto|classificacao-privada/);
});

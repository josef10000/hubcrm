import type { Evidence } from './knowledge';
export const stages = ['Validação', 'Lançamento', 'Escala'] as const;
export function ideaSteps(records: Evidence[], linked: boolean, sales: boolean, complete: boolean) {
  const marked = (stage: string) =>
    records.some((row) => row.source === 'Decisão' && row.note.startsWith('Marco · ' + stage + ' · '));
  return [
    { name: 'Ideia', done: true },
    { name: 'Pesquisa', done: records.some((row) => row.source !== 'Decisão') },
    { name: 'Validação', done: marked('Validação') },
    { name: 'Produto', done: linked },
    { name: 'Lançamento', done: marked('Lançamento') },
    { name: complete ? 'Primeira venda' : 'Vendas no período', done: sales },
    { name: 'Escala', done: marked('Escala') },
  ];
}

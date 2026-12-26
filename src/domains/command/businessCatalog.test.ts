import { expect, it } from 'vitest';
import { businessAreas, businessTabs, savedBusinessTools, selectedBusinessTab } from './businessCatalog';

it('todas as ferramentas têm acesso visual único e preservam os endereços antigos', () => {
  expect(businessAreas.map((x) => x.label)).toEqual(['Hoje', 'Resultados', 'Estratégia', 'Estrutura', 'Saúde']);
  const items = businessAreas.flatMap((group) => group.items);
  expect(items).toHaveLength(24);
  expect([...new Set(items.map((x) => x.id))].sort()).toEqual([...businessTabs].sort());
  for (const item of items) {
    const url = new URL(item.href, 'https://hub.test');
    expect(url.pathname).toBe('/business');
    expect(selectedBusinessTab(url.searchParams.get('tab'))).toBe(item.index);
    expect(item.description).toBeTruthy();
  }
});
it('mantém até quatro favoritos antigos por ordem, sem duplicação', () => {
  expect(savedBusinessTools('[15,0,0,3,2,11]')).toEqual([15, 0, 3, 2]);
  expect(savedBusinessTools('[false,24,-1,1.2,2,"3",null]')).toEqual([2]);
  expect(savedBusinessTools('inválido')).toEqual([]);
  expect(savedBusinessTools(null)).toEqual([]);
});
it('a entrada sem ferramenta ou com endereço inválido volta à visão geral', () => {
  for (const value of [null, '', 'invalid']) expect(businessTabs[selectedBusinessTab(value)]).toBe('inicio');
});

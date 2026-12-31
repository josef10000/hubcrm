import { describe, expect, it } from 'vitest';
import { directory } from './directory';
import { navGroups } from '@/constants/navigation';
import { businessTabs } from '@/domains/command/businessCatalog';
import { tabs } from '@/domains/operations/views/sections182';
import { sections } from '@/domains/nexus/space22/model';

describe('Diretório visual do Hub', () => {
  const areas = directory(true, () => true);
  const paths = areas.flatMap((a) => a.items.map((i) => i.href));
  it('oferece cada destino da dock e as telas fora da dock sem repetição', () => {
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of [
      ...navGroups.flatMap((g) => g.items.map((i) => i.path)),
      '/admin',
      '/compliance',
      '/map',
      '/growth',
      '/canvas',
      '/recovery',
      '/world/',
      '/operation-desk',
    ])
      expect(paths).toContain(path);
  });
  it('expõe todas as ferramentas sem depender de palavras-chave', () => {
    for (const [root, keys, home] of [
      ['/business', businessTabs, 'inicio'],
      ['/operations', tabs.map((t) => t.id), 'overview'],
      ['/workspace', Object.keys(sections), 'home'],
    ] as const)
      for (const id of keys) expect(paths).toContain(id === home ? root : root + '?tab=' + id);
  });
  it('mantém relatórios com permissão e retira o programa de indicações',()=>{
    expect(paths).not.toContain('/referrals');
    expect(paths).toContain('/analytics');
    expect(paths).toContain('/wiki?tab=prompts');
    expect(navGroups.flatMap(g=>g.items).find(i=>i.path==='/analytics')?.permission).toBe('VIEW_REPORTS');
  });
  it('não oferece destinos restritos para um membro sem permissões', () => {
    const limited = directory(false, () => false).flatMap((a) => a.items.map((i) => i.href.split('?')[0]));
    expect(limited).toContain('/workspace');
    for (const path of [
      '/analytics',
      '/sorte',
      '/evolucao',
      '/media',
      '/business',
      '/operations',
      '/admin',
      '/compliance',
      '/growth',
      '/finance',
      '/ecommerce',
      '/operation-desk',
    ])
      expect(limited).not.toContain(path);
  });
});

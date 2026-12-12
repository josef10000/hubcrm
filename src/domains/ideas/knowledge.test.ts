import { describe, expect, it } from 'vitest';
import { evidenceSchema, opportunityScore, indexStudio, related, searchMemory } from './knowledge';
import { buildStudioGraph } from './studioGraph';
import { emptyStudioSources, parseStudioSource } from './studioSources';
import type { IdeaRecord } from './ideasService';

const idea: IdeaRecord = {
  id: 'a',
  title: 'Vídeos para orçamento doméstico',
  body: 'Como calcular o orçamento',
  tags: [],
  collection: '',
  url: '',
  imageUrl: '',
  createdBy: 'a',
  relations: [],
  canvasIds: [],
  status: 'exploring',
  rating: [4, 3, 2, 4, 5],
  research: [{ note: 'análise interna', by: 'a', source: 'Vendas', url: '', at: 1 }],
};
const product = parseStudioSource('p', { name: 'Reels de finanças', price: 215.45 })!;
function graph(link = false) {
  return buildStudioGraph({
    ...emptyStudioSources(),
    orgId: 'test',
    standalone: true,
    products: [product],
    ideas: [{ ...idea, relations: link ? [{ id: 'studio:product:p', label: 'Exemplo de' }] : [] }],
    canvases: [],
  });
}
describe('Memória e oportunidades', () => {
  it('inverte concorrência e dificuldade, sem inventar sinais', () => {
    expect(opportunityScore([1, 5, 5, 1, 1])).toBe(0);
    expect(opportunityScore([3, 3, 3, 3, 3])).toBe(50);
    expect(opportunityScore([5, 1, 1, 5, 5])).toBe(100);
  });
  it('reconhece termos relacionados, oculta dados de pesquisa e evita sugerir checkout', () => {
    const nodes = graph();
    expect(JSON.stringify(nodes)).not.toMatch(/215\.45|análise interna|rating|research/);
    const index = indexStudio(nodes);
    expect(searchMemory(index, 'dinheiro').has('a')).toBe(true);
    expect(related(index, 'a').map((r) => r.node.nodeKind)).toEqual(['product']);
  });
  it('reflete os vínculos nos dois sentidos e não os recomenda novamente', () => {
    const nodes = graph(true);
    expect(nodes.find((n) => n.nodeKind === 'product')?.relations.some((r) => r.id === 'a')).toBe(true);
    expect(related(indexStudio(nodes), 'a')).toEqual([]);
  });
  it('rejeita links externos que não sejam HTTP ou HTTPS', () => {
    expect(evidenceSchema.safeParse({ ...idea.research![0], url: 'javascript:foo' }).success).toBe(false);
    expect(evidenceSchema.safeParse({ ...idea.research![0], url: 'https://trends.google.com/' }).success).toBe(
      true,
    );
  });
});

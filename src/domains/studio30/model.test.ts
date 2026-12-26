import { describe, it, expect } from 'vitest';
import { change, keyOf, addPosts, draftMemory, post, signal } from './model';
const value = signal.parse({
  id: crypto.randomUUID(),
  topic: 'Preço',
  name: 'Mercado',
  link: 'https://example.org/a',
  date: '2026-10-03',
  value: 90,
  note: 'Preço à vista',
});
describe('planejamento editorial', () => {
  it('não mistura marca ou pessoa', () =>
    expect(keyOf('a', 'bc', 'd', '')).not.toEqual(keyOf('a', 'b', 'cd', '')));
  it('calcula com o preço anterior da mesma fonte', () =>
    expect(
      change(value, [
        { ...value, link: 'https://example.org/b', value: 50, date: '2026-10-02' },
        { ...value, value: 100, date: '2026-10-01' },
      ]),
    ).toEqual(-10));
  it('evita duplicar a distribuição', () => {
    const article = post.parse({
      id: crypto.randomUUID(),
      title: 'Texto',
      content: '',
      date: value.date,
      status: 'Planejado',
      channel: 'Blog',
      url: '',
    });
    expect(addPosts([article], [article, { ...article, channel: 'Pinterest' }])).toHaveLength(2);
    expect(post.safeParse({ ...article, status: 'Publicado' }).success).toBe(false);
  });
  it('cria memória pendente sem conceder acesso a agentes', () => {
    const m = draftMemory(
      {
        title: 'Preço',
        subject: 'Produto',
        body: 'Registrado',
        evidence: 'Histórico',
        source: 'Manual',
        expires: '',
        type: 'Fato',
        confidence: 'Alta',
      },
      [],
      ['brand:a'],
    );
    expect(m).toMatchObject({ agents: [], state: 'Em análise', links: ['brand:a'] });
  });
});

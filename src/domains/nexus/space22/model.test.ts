import type { NexusNote } from '@store/useNexusStore';
import { describe, it, expect } from 'vitest';
import {
  safeWeb,
  active,
  resources,
  where,
  sections,
  memoryCandidate,
  revisions,
  sameRecord,
  progress,
} from './model';
import { shareableBook } from '@/store/nexusPrivate';
import { vi } from 'vitest';
vi.mock('@/lib/firebase', () => ({ db: {} }));
const n = { id: 'n1', title: 'Nota', content: 'Privada', updatedAt: 1 };
describe('Meu Espaço', () => {
  it('endereça seis áreas sem pesquisa e mantém IDs intactos', () => {
    expect(new Set(Object.keys(sections)).size).toBe(6);
    const url = new URL(where('notes', 'a?x&=y', 'diary'), 'https://example.test');
    expect(url.searchParams.get('item')).toBe('a?x&=y');
    expect(url.searchParams.get('pane')).toBe('diary');
  });
  it('usa HTTP e HTTPS sem permitir credenciais', () => {
    expect(safeWeb('example.org')).toBe('https://example.org/');
    for (const s of [
      'javascript:alert(1)',
      'mailto:test@example.org',
      'https://user:secret@example.test',
      'data:text/html,text',
      'nota pessoal',
    ])
      expect(safeWeb(s)).toBe('');
  });
  it('só prepara a versão autorizada para memória e nunca a lixeira', () => {
    expect(memoryCandidate(n)).toBeNull();
    expect(memoryCandidate({ ...n, aiConsentAt: 1, trashedAt: 2 })).toBeNull();
    const allowed = memoryCandidate({
      ...n,
      history: [{ title: 'anterior', content: 'outro', at: 1 }],
      aiConsentAt: 1,
    });
    expect(allowed?.content).toBe(n.content);
    expect(allowed).not.toHaveProperty('history');
  });
  it('exclui a lixeira do mapa sem descartar o conteúdo', () => {
    const list: NexusNote[] = [n, { ...n, id: 'trash', trashedAt: 1 }];
    expect(active(list)).toHaveLength(1);
    expect(resources(list, [], [], [], []).map((item) => item.key)).toEqual(['notes/n1']);
    expect(list).toHaveLength(2);
  });
  it('distingue conflitos remotos de mudanças na ordem das propriedades', () => {
    const a = { k: [{ label: '1', data: ['a', 'b'] }], state: 1 };
    expect(sameRecord(a, { state: 1, k: [{ data: ['a', 'b'], label: '1' }] })).toBe(true);
    expect(sameRecord(a, { ...a, k: [{ label: '1', data: ['b', 'a'] }] })).toBe(false);
    expect(sameRecord(a, { ...a, field: 'new' })).toBe(false);
  });
  it('limita histórico e progresso', () => {
    const history = Array.from({ length: 15 }, (_, i) => ({ title: 'x', content: String(i), at: i }));
    expect(revisions({ ...n, history })).toHaveLength(8);
    expect(progress({ id: 'g', label: 'x', current: 12, target: 10, unit: 'km' })).toBe(100);
  });
  it('protege metadados pessoais quando um livro é compartilhado', () => {
    const book = shareableBook({
      id: 'book',
      title: 'title',
      rating: 4,
      finishedAt: 40,
      addedAt: 1,
      linkedNoteId: 'private',
      currentPage: 27,
    });
    expect(book.currentPage).toBe(0);
    for (const k of ['linkedNoteId', 'rating', 'finishedAt']) expect(book).not.toHaveProperty(k);
  });
});

import { describe, it, expect } from 'vitest';
import { byBook, materialURL, progress, yearCount } from './reading22';
import type { NexusBook } from '@store/useNexusStore';

const base: NexusBook = { id: '1', title: 'Livro A', addedAt: 1 };
describe('Biblioteca 22', () => {
  it('não inventa progresso quando o total é desconhecido', () => {
    expect(progress({ ...base, currentPage: 12 })).toBeNull();
    expect(progress({ ...base, currentPage: 12, totalPages: 80 })).toBe(15);
    expect(progress({ ...base, currentPage: 101, totalPages: 80 })).toBe(100);
    expect(progress({ ...base, status: 'finished' })).toBe(100);
  });
  it('conta apenas conclusões confirmadas no ano da meta', () => {
    const finished: NexusBook = { ...base, status: 'finished' };
    const date = new Date(2026, 0, 1).getTime();
    expect(
      yearCount(
        [
          finished,
          { ...finished, finishedAt: date },
          { ...finished, finishedAt: date - 1 },
          { ...base, finishedAt: date },
        ],
        2026,
      ),
    ).toBe(1);
  });
  it('ordena por autor, título, data e avaliação', () => {
    const newest = { ...base, author: 'Bruno', addedAt: 4, rating: 2 };
    const other = { ...base, title: 'Livro B', author: 'Ana', rating: 5 };
    expect([newest, other].sort(byBook('rating'))[0]).toBe(other);
    expect([newest, other].sort(byBook('author'))[0]).toBe(other);
    expect([other, newest].sort(byBook('title'))[0]).toBe(newest);
    expect([other, newest].sort(byBook('recent'))[0]).toBe(newest);
  });
  it('abre apenas endereços web válidos sem credenciais na URL', () => {
    expect(materialURL('https://example.org/a.pdf')).toBe('https://example.org/a.pdf');
    for (const url of [
      'javascript:void(0)',
      'data:text/html,x',
      'about:blank',
      'https://user@example.org',
      '/file.pdf',
    ])
      expect(materialURL(url)).toBe('');
  });
});

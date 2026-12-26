import type { NexusBook } from '@store/useNexusStore';
export const statuses = {
  want_to_read: 'Quero ler',
  reading: 'Lendo',
  finished: 'Concluído',
  dropped: 'Pausado',
} as const;
export function progress(book: NexusBook) {
  const read = book.currentPage ?? 0,
    total = book.totalPages ?? 0;
  if (book.status === 'finished') return 100;
  if (total <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((read * 100) / total)));
}
export function yearCount(books: NexusBook[], year: number) {
  return books.filter(
    (b) => b.status === 'finished' && b.finishedAt && new Date(b.finishedAt).getFullYear() === year,
  ).length;
}
export function materialURL(raw?: string) {
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}
export function byBook(order: string) {
  return (a: NexusBook, b: NexusBook) =>
    order === 'author'
      ? (a.author || '').localeCompare(b.author || '', 'pt-BR')
      : order === 'title'
        ? a.title.localeCompare(b.title, 'pt-BR')
        : order === 'rating'
          ? (b.rating || 0) - (a.rating || 0)
          : b.addedAt - a.addedAt;
}

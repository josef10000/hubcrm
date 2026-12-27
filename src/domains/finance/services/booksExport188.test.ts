import { it, expect } from 'vitest';
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate';
import { emptyBook, review } from '@/shared/books58';
import { bookFiles188 } from './booksExport';
it('restaura o livro e anexos em memória e rejeita arquivo alterado ou indisponível', async () => {
  const book = emptyBook();
  book.closed = true;
  book.files.push({
    hash: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    id: 'doc',
    name: 'abc.txt',
    ref: 'teste',
    folder: 'Outros',
  });
  const files = await bookFiles188(book, '2026-01', async () => btoa('abc'));
  files['Livro.json'] = strToU8(JSON.stringify(book));
  const copy = unzipSync(zipSync(files, { level: 0 }));
  const restored = JSON.parse(strFromU8(copy['Livro.json']));
  expect(restored).toEqual(book);
  expect(review(restored)).toEqual(review(book));
  expect(strFromU8(copy['Outros/doc-abc.txt'])).toBe('abc');
  await expect(bookFiles188(book, '2026-01', async () => btoa('xyz'))).rejects.toThrow('divergente');
  await expect(
    bookFiles188(book, '2026-01', async () => {
      throw Error('offline');
    }),
  ).rejects.toThrow('offline');
});

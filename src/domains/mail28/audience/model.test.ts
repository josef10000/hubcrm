import { it, expect } from 'vitest';
import { match, tagsOf } from './model';
import { csv, parse, normalize, valid } from './csv';
it('preserva aliases, recusa descartáveis e evita duplicados no CSV e na marca', () => {
  const rows = parse(
    'nome;email\n"Lia; Luz";L.i+a@EXAMPLE.ORG\nB;L.i+a@example.org\nC;b@c.net\nD;d@\nE;e@mailinator.com',
    ['b@c.net'],
  );
  expect(rows[0]).toMatchObject({ name: 'Lia; Luz', email: 'L.i+a@example.org', reason: '' });
  expect(rows.slice(1).every((r) => r.reason)).toBe(true);
  expect(normalize(' a@EXAMPLE.ORG ')).toBe('a@example.org');
  expect(valid('a..b@c.net')).toBe(false);
});
it('protege exportação e recusa arquivos sem coluna ou aspas incompletas', () => {
  expect(csv([[' =1+1']])).toContain("' =1+1");
  expect(() => parse('nome\nAna', [])).toThrow();
  expect(() => parse('email\n"ana@abc.com', [])).toThrow();
});
it('combina condições com o vínculo da marca', () => {
  const c = {
    kind: 'contact',
    name: 'Ana',
    id: '1',
    updatedAt: 0,
    status: 'pending',
    tags: tagsOf('arte, arte'),
    listIds: ['a'],
  };
  expect(c.tags).toEqual(['arte']);
  expect(match(c, { tag: 'arte', listId: 'a' })).toBe(true);
  expect(match(c, { tag: 'arte', status: 'confirmed' })).toBe(false);
});
it('aplica as mesmas condições ao carregar um segmento de campanha', () => {
  const c = { kind: 'contact', name: 'Ana', id: '1', updatedAt: 0, status: 'confirmed', source: 'Instagram' };
  const segment = { kind: 'segment', name: 'Leads', id: '2', updatedAt: 0, rule: { source: 'Pinterest' } };
  expect(match(c, segment)).toBe(false);
  expect(match({ ...c, source: 'Pinterest' }, segment)).toBe(true);
  expect(match(c, { ...segment, rule: undefined })).toBe(false);
});

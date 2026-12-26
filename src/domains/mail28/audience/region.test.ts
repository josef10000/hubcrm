import { it, expect } from 'vitest';
import { uf, regionalStats, opportunities, statesBR } from './region';
import { match } from './model';
import { parse } from './csv';
it('mapeia apenas regiões reconhecidas', () => {
  expect(uf('Carapicuíba / sp')).toBe('SP');
  expect(uf('Rio Grande do Norte')).toBe('RN');
  expect(uf('Sao Paulo')).toBe('SP');
  expect(uf('São José')).toBe('');
  expect(new Set(statesBR.map(([code]) => code)).size).toBe(27);
});
it('analisa 20 mil cadastros sem incluir revogados nas sugestões e identifica repetidos no CSV', () => {
  const contacts = Array.from({ length: 20000 }, (_, i) => ({
    id: String(i),
    kind: 'contact',
    name: 'Teste',
    email: i + '@example.org',
    region: i % 2 ? 'Osasco-SP' : 'Recife / PE',
    status: ['pending', 'confirmed', 'blocked', 'revoked'][i % 4],
    updatedAt: 0,
    tags: i % 4 === 1 ? ['Artes', 'Artes'] : ['Outro'],
  }));
  const stats = regionalStats(contacts);
  expect(stats.groups.get('SP')).toHaveLength(10000);
  expect(stats.unknown).toBe(0);
  expect(opportunities(contacts)).toMatchObject({
    confirmed: 5000,
    blocked: 10000,
    pending: 5000,
    leading: ['Artes', 5000],
  });
  expect(contacts.filter((c) => match(c, { uf: 'SP', status: 'confirmed' }))).toHaveLength(5000);
  expect(
    parse(
      'email\n19999@example.org',
      contacts.map((c) => c.email),
    )[0].reason,
  ).toBe('Duplicado');
});

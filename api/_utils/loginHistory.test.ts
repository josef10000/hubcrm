import { it, expect } from 'vitest';
import { appendLogin, loginEntry } from './loginHistory';
it('mantém no máximo 12 acessos e não persiste o user-agent bruto', () => {
  const generated = Array.from({ length: 15 }, (_, i) =>
    loginEntry(i + 1, 'password', 'Android Chrome unique-device'),
  );
  const list = generated.reduce<ReturnType<typeof loginEntry>[]>(appendLogin, []);
  expect(list).toHaveLength(12);
  expect(list[0]).toEqual({ at: 15000, platform: 'Android', browser: 'Chrome', provider: 'Senha' });
  expect(appendLogin(list, generated[14])).toBe(list);
  expect(appendLogin(list, generated[0])).toEqual(list);
});

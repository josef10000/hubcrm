import { describe, it, expect } from 'vitest';
import { canMove, checkRestore, kindOf, checkSource } from './recoveryPolicy';
describe('Lixeira da organização', () => {
  it('rejeita coleções não previstas e chaves herdadas', () => {
    for (const field of ['__proto__', 'constructor', '../users', 'credentials', 'orders', 'chats'])
      expect(() => kindOf(field)).toThrow();
  });
  it('restringe movimentação por domínio, incluindo registros exclusivos do titular', () => {
    expect(canMove('offers', ['MANAGE_CLIENTS'])).toBe(true);
    expect(canMove('transactions', ['MANAGE_CLIENTS'])).toBe(false);
    expect(canMove('transactions', 'MANAGE_FINANCE')).toBe(false);
    expect(canMove('transactions', ['MANAGE_FINANCE'])).toBe(true);
    expect(canMove('enterpriseAutomations', ['MANAGE_SETTINGS'])).toBe(false);
  });
  it('não aceita automação ativa, desatualizada ou cenário alterado', () => {
    expect(() => checkSource('enterpriseAutomations', { enabled: true, revision: 1 }, 1)).toThrow();
    expect(() => checkSource('enterpriseAutomations', { enabled: false, revision: 1 }, 2)).toThrow();
    expect(() => checkSource('enterpriseAutomations', { enabled: false, revision: 1 }, 1)).not.toThrow();
    expect(() => checkSource('enterpriseScenarios', { version: 1 }, 2)).toThrow();
  });
  it('bloqueia sobrescritas e vencimentos mesmo antes da limpeza', () => {
    expect(() => checkRestore(10, 9, true)).toThrow();
    expect(() => checkRestore(10, 10, false)).toThrow();
    expect(() => checkRestore(NaN, 9, false)).toThrow();
    expect(() => checkRestore(10, 9, false)).not.toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { cardBrandLogo, inferBankPreset } from './walletBranding';

describe('wallet issuer identity', () => {
  it('recognizes issuer names and their own product lines', () => {
    expect(inferBankPreset('Banco Inter')).toBe('inter');
    expect(inferBankPreset('Itaú Personnalité')).toBe('itau');
    expect(inferBankPreset('Nubank Ultravioleta')).toBe('nubank');
    expect(inferBankPreset('XP Investimentos')).toBe('xp');
  });

  it('does not replace independent brands or generic descriptions with another bank logo', () => {
    for (const value of ['Cartão internacional', 'Rico', 'next', 'Digio', 'Esfera', 'Way']) {
      expect(inferBankPreset(value), value).toBe('custom');
    }
  });

  it('renders older cards without a network and recognizes saved network names', () => {
    expect(cardBrandLogo(undefined)).toBeUndefined();
    expect(cardBrandLogo(null)).toBeUndefined();
    expect(cardBrandLogo('')).toBeUndefined();
    expect(cardBrandLogo('Visa')).toEqual({ src: '/logos/brands/visa.svg', alt: 'Visa' });
  });
});

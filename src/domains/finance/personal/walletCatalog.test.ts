import { describe, expect, it } from 'vitest';
import { bankAccountCatalog, bankCardCatalog, getBankAccountOptions, getBankCardModels, getCardModel } from './walletCatalog';
import { bankPresets } from './walletBranding';

describe('wallet product catalog', () => {
  it('resolves a persisted model only within its own issuer', () => {
    expect(getCardModel('nubank', 'nubank-ultravioleta')?.brand).toBe('mastercard');
    expect(getCardModel('inter', 'nubank-ultravioleta')).toBeUndefined();
    expect(getCardModel('nubank', 'retired-or-unknown-model')).toBeUndefined();
    expect(getCardModel('nubank')).toBeUndefined();
  });

  it('keeps custom instruments and legacy selections free of invented products', () => {
    expect(getBankAccountOptions('custom')).toEqual([]);
    expect(getBankCardModels('custom')).toEqual([]);
    expect(getCardModel('custom', 'nubank-ultravioleta')).toBeUndefined();
  });

  it('covers supported institutions with explicit, nonduplicated references', () => {
    const ids = new Set<string>();
    for (const bank of bankPresets) {
      expect(bankAccountCatalog).toHaveProperty(bank.id);
      expect(bankCardCatalog).toHaveProperty(bank.id);
      for (const item of [...getBankAccountOptions(bank.id), ...getBankCardModels(bank.id)]) {
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
        expect(item.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(item.sourceUrl).toMatch(/^https:\/\//);
      }
      for (const card of getBankCardModels(bank.id)) expect(card.bankPreset).toBe(bank.id);
    }
  });

  it('distinguishes bank identity from card category and physical color', () => {
    expect(getCardModel('nubank', 'nubank-roxinho')).toMatchObject({ category: 'Gold', color: '#820ad1' });
    expect(getCardModel('nubank', 'nubank-ultravioleta')).toMatchObject({ category: 'Black', color: '#4c1674' });
    expect(getCardModel('xp', 'xp-one')).toMatchObject({ category: 'Infinite', color: '#b7b7b5' });
    expect(getCardModel('xp', 'xp-infinite')?.color).not.toBe(getCardModel('xp', 'xp-one')?.color);
  });

  it('includes verified everyday cards without turning unconfirmed categories into facts', () => {
    expect(getCardModel('santander', 'santander-free-visa')).toMatchObject({ brand: 'visa', category: 'Free' });
    expect(getCardModel('santander', 'santander-elite-visa-signature')?.category).toBe('Signature');
    expect(getCardModel('bradesco', 'bradesco-neo-visa-platinum')?.category).toBe('Platinum');
    expect(getCardModel('bb', 'bb-facil-visa')?.brand).toBe('visa');
    expect(getCardModel('caixa', 'caixa-mastercard-gold')?.brand).toBe('mastercard');
    expect(getCardModel('c6', 'c6-standard-silver')?.category).toBe('Standard');
    expect(getCardModel('itau', 'itau-click-platinum')?.name).toContain('(legado)');
    expect(getCardModel('santander', 'santander-sx')).toBeUndefined();
  });

  it('offers payment accounts as digital without implying unsupported savings products', () => {
    expect(getBankAccountOptions('mercadopago').map(item => item.accountType)).toEqual(['digital']);
    expect(getBankAccountOptions('c6').map(item => item.accountType)).toEqual(['checking']);
    expect(getBankAccountOptions('xp').map(item => item.accountType)).toEqual(['digital', 'investment']);
  });

  it('records official sources and approximate color limitations for every card', () => {
    const officialHosts = /(^|\.)(nubank\.com\.br|itau\.com\.br|bradesco|santander\.com\.br|bb\.com\.br|caixa\.gov\.br|inter\.co|c6bank\.com\.br|btgpactual\.com|xpi\.com\.br|mercadopago\.com\.br|picpay\.com|sicredi\.com\.br)$/;
    for (const card of Object.values(bankCardCatalog).flat()) {
      expect(new URL(card.sourceUrl).hostname).toMatch(officialHosts);
      expect(card.visualNote.length).toBeGreaterThan(40);
      expect(['visa', 'mastercard', 'elo', 'amex', 'hipercard', 'other']).toContain(card.brand);
    }
  });
});

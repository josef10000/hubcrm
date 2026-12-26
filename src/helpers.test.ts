import { describe, it, expect } from 'vitest';
import { getPlanPrice, getSetupPrice, contractedPrice } from './helpers';
import { Client } from './types';

describe('Helpers (Billing Logic)', () => {
  describe('getSetupPrice', () => {
    it('should return client.setupPrice if defined', () => {
      const client = { setupPrice: 5000 } as Partial<Client>;
      expect(getSetupPrice('Profissional', client)).toBe(5000);
    });

    it('should return 7500 for Profissional plan if no custom price', () => {
      expect(getSetupPrice('Profissional')).toBe(7500);
    });

    it('should return 2500 for Ecossistema Essencial plan', () => {
      expect(getSetupPrice('Ecossistema Essencial')).toBe(2500);
    });
  });

  describe('getPlanPrice', () => {
    it('should calculate monthly price for Profissional plan', () => {
      expect(getPlanPrice('Profissional', 'MONTHLY')).toBe(897);
    });

    it('should calculate yearly price with 9-month discount + setup', () => {
      // Profissional setup = 7500, Monthly = 897
      // 7500 + (897 * 9) = 7500 + 8073 = 15573
      expect(getPlanPrice('Profissional', 'YEARLY')).toBe(15573);
    });

    it('should use customMonthlyPrice if provided', () => {
      const client = { customMonthlyPrice: 500 } as Partial<Client>;
      expect(getPlanPrice('Ecossistema Essencial', 'MONTHLY', client)).toBe(500);
    });

    it('should handle numeric client parameter as a direct monthly price', () => {
      expect(getPlanPrice('Any', 'MONTHLY', 1000)).toBe(1000);
    });
  });

  it('preserves recorded monthly discounts without awarding new ones', () => {
    const client = { plan: 'Ecossistema Essencial', billingCycle: 'MONTHLY' } as Client;
    expect(contractedPrice(client)).toBe(397);
    expect(contractedPrice({ ...client, currentDiscount: 100 })).toBe(297);
    expect(contractedPrice({ ...client, currentDiscount: 999 })).toBe(198.5);
  });
});

import { describe, expect, it } from 'vitest';
import { defaultProductConfiguration, normalizeProductConfiguration, safeProductUrl } from './productConfiguration';

describe('product configuration', () => {
  it('keeps legacy products on manual delivery until explicitly configured', () => {
    expect(normalizeProductConfiguration(undefined)).toEqual(defaultProductConfiguration());
  });
  it.each(['javascript:alert(1)', 'data:text/html,hello', 'https://user:secret@example.com/'])('rejects executable URLs and embedded credentials: %s', url => {
    expect(safeProductUrl(url)).toBe('');
    expect(() => normalizeProductConfiguration({ appUrl: url })).toThrow();
  });
  it('requires a destination before enabling paid link delivery', () => {
    expect(() => normalizeProductConfiguration({ deliveryMethod: 'link' })).toThrow('link');
    expect(normalizeProductConfiguration({ deliveryMethod: 'link', deliveryUrl: ' https://example.com/access ' }).deliveryUrl).toBe('https://example.com/access');
  });
  it('preserves annual software configuration and distinct internal materials', () => {
    const config = normalizeProductConfiguration({
      kind: 'micro_saas', billingInterval: 'yearly', deliveryMethod: 'api', integrationKey: 'software-production',
      appUrl: 'https://app.example.com', linkedFunnelId: 'funnel-1',
      materials: [{ id: 'source', title: 'Código fonte interno', url: 'https://example.com/source' }],
    });
    expect(config).toMatchObject({ kind: 'micro_saas', billingInterval: 'yearly', deliveryMethod: 'api', integrationKey: 'software-production', linkedFunnelId: 'funnel-1' });
    expect(config.materials[0].title).toBe('Código fonte interno');
  });
  it('does not accept prototype properties as a product kind', () => {
    expect(normalizeProductConfiguration({ kind: 'constructor' }).kind).toBe('digital');
  });
});

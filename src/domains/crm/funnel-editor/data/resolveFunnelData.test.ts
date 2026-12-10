import { describe, expect, it } from 'vitest';
import type { FunnelNode } from '@/types';
import type { FunnelDataRecord } from './catalogTypes';
import { resolveFunnelNode } from './resolveFunnelData';

const manualNode: FunnelNode = {
  id: 'node', type: 'offer', subType: 'front_end', label: 'Rascunho', x: 10, y: 20,
  price: 97, conversionRate: 2,
};
const product: FunnelDataRecord = {
  key: 'offers:product', source: 'offers', id: 'product', kind: 'product', category: 'digital',
  title: 'Produto cadastrado', description: 'Descrição do catálogo', price: 49,
  url: 'https://example.com/product',
  links: [{ label: 'Página de vendas', url: 'https://example.com/sales' }, { label: 'Checkout do Hub', url: 'https://example.com/pay' }],
};

describe('funnel linked data projection', () => {
  it('preserves manually planned blocks without a reference', () => {
    const result = resolveFunnelNode(manualNode, []);
    expect(result.node).toBe(manualNode);
    expect(result.bindingState).toBe('unbound');
  });
  it('resolves legacy product IDs and keeps zero price as a real value', () => {
    const node = { ...manualNode, offerId: product.id };
    expect(resolveFunnelNode(node, [{ ...product, price: 0 }]).node).toMatchObject({ label: product.title, price: 0, conversionRate: 2 });
    expect(node.price).toBe(97);
  });
  it('reflects later catalog updates without changing the saved node', () => {
    const node = { ...manualNode, dataBinding: { source: 'offers' as const, id: product.id } };
    expect(resolveFunnelNode(node, [product]).node.price).toBe(49);
    const updated = resolveFunnelNode(node, [{ ...product, title: 'Novo nome', price: 129 }]);
    expect(updated.node).toMatchObject({ label: 'Novo nome', price: 129 });
    expect(node).toMatchObject({ label: 'Rascunho', price: 97 });
  });
  it('clears stale prices and links for missing or still loading sources', () => {
    const node = { ...manualNode, offerId: product.id, url: 'https://old.example', affiliateLink: 'https://old.example', commissionRate: 50 };
    const missing = resolveFunnelNode(node, [], new Set(['offers']));
    expect(missing.bindingState).toBe('missing');
    expect(missing.node.price).toBeUndefined();
    expect(missing.node.url).toBeUndefined();
    expect(missing.node.commissionRate).toBeUndefined();
    expect(resolveFunnelNode(node, [], new Set()).bindingState).toBe('loading');
  });
  it('requires the exact physical variant instead of silently choosing a price', () => {
    const variants: FunnelDataRecord[] = ['small', 'large'].map((variantId, index) => ({ ...product, source: 'commerce', category: 'physical', variantId, key: variantId, price: (index + 1) * 10 }));
    const node = { ...manualNode, dataBinding: { source: 'commerce' as const, id: product.id } };
    expect(resolveFunnelNode(node, variants).bindingState).toBe('missing');
    expect(resolveFunnelNode({ ...node, dataBinding: { ...node.dataBinding, variantId: 'large' } }, variants).node.price).toBe(20);
  });
  it('does not use a product that no longer matches the selected category', () => {
    const result = resolveFunnelNode({ ...manualNode, offerId: product.id, productCategory: 'affiliate' }, [product]);
    expect(result.bindingState).toBe('missing');
    expect(result.node.price).toBeUndefined();
  });
  it('uses subtype-specific public links and rejects executable URLs', () => {
    const node: FunnelNode = { ...manualNode, type: 'page', subType: 'checkout', offerId: product.id };
    expect(resolveFunnelNode(node, [product]).node.url).toBe('https://example.com/pay');
    expect(resolveFunnelNode({ ...node, subType: 'sales_page' }, [product]).node.url).toBe('https://example.com/sales');
    const unsafe = { ...product, url: 'javascript:alert(1)', links: [{ label: 'Checkout', url: 'data:text/html,hello' }] };
    expect(resolveFunnelNode(node, [unsafe]).node.url).toBeUndefined();
  });
  it('resolves the other existing reference types', () => {
    const records: FunnelDataRecord[] = [
      { ...product, source: 'icps', kind: 'icp', title: 'Público real' },
      { ...product, source: 'creatives', kind: 'creative', title: 'Criativo real' },
      { ...product, source: 'funnels', kind: 'funnel', title: 'Funil real' },
    ];
    expect(resolveFunnelNode({ ...manualNode, icpId: product.id }, records).node.label).toBe('Público real');
    expect(resolveFunnelNode({ ...manualNode, creativeId: product.id }, records).node.label).toBe('Criativo real');
    expect(resolveFunnelNode({ ...manualNode, linkedFunnelId: product.id }, records).node.linkedFunnelTitle).toBe('Funil real');
  });
});

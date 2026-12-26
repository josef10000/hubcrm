import { expect, it, vi } from 'vitest';
import { db } from '../_utils/firebase';
import { revenue, summarize } from './mailRevenue';
vi.mock('../_utils/firebase', async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  return { db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'revenue29')) };
});
const now = 2000000000;
const campaign = {
  brandId: 'alpha',
  id: 'A',
  approvedAt: 1,
  content: { utm: 'oferta' },
  productId: 'x',
  name: 'Oferta',
};
const touch = { at: now - 200, medium: 'email', source: 'newsletter', campaign: 'oferta' };
const order = {
  id: '1',
  offerId: 'x',
  paidAt: now,
  amount: 19.9,
  status: 'paid',
  journey: { lastTouch: touch },
};
it('deduplica pagamentos e separa valores pendentes e devoluções', () => {
  const [r] = summarize(
    'alpha',
    [campaign],
    [
      order,
      order,
      { ...order, id: '2', status: 'pending', createdAt: now },
      { ...order, id: '3', status: 'refunded' },
    ],
    now,
  );
  expect(r).toMatchObject({ gross: 3980, refunds: 1990, paid: 2, pending: 1, pendingCents: 1990 });
});
it('não atribui vendas com UTM ambígua entre marcas', () => {
  const [row] = summarize('alpha', [campaign, { ...campaign, brandId: 'other' }], [order], now);
  expect(row.reason).toBe('UTM repetida');
  expect(row.gross).toBe(0);
});
it('exige produto, janela, canal e identidade sem conflito e último toque elegível', () => {
  const candidates = [
    { ...touch, at: now + 1 },
    { ...touch, at: now - 86400000 * 8 },
    { ...touch, medium: 'ads' },
  ].map((lastTouch, i) => ({ ...order, id: String(i), journey: { lastTouch } }));
  const rows = summarize(
    'alpha',
    [campaign],
    [
      ...candidates,
      { ...order, offerId: 'y' },
      { ...order, journey: { lastTouch: touch, identityConflict: true } },
      {
        ...order,
        journey: { firstTouch: { ...touch, at: now - 500 }, lastTouch: { ...touch, campaign: 'outra' } },
      },
      {
        ...order,
        journey: null,
        attribution: { utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'oferta' },
      },
    ],
    now,
  );
  expect(rows[0]).toMatchObject({ paid: 0, undated: 1, undatedNet: 1990 });
});
it.skipIf(!db)(
  'lê campanha e pedido no emulador sem retornar dados do comprador',
  async () => {
    const brand = db.collection('mail28Brands').doc();
    const org = 'test' + brand.id;
    const at = Date.now();
    await brand.set({ org });
    await brand
      .collection('items')
      .doc('A')
      .set({ ...campaign, kind: 'campaign', status: 'approved' });
    await db
      .collection('organizations')
      .doc(org)
      .collection('orders')
      .doc('1')
      .set({
        ...order,
        paidAt: at,
        createdAt: at,
        journey: { lastTouch: { ...touch, at: at - 100 } },
        clientEmail: 'private@example.org',
      });
    const report = await revenue(org, brand.id);
    expect(report.rows[0]).toMatchObject({ paid: 1, gross: 1990 });
    expect(JSON.stringify(report)).not.toContain('private@example.org');
    await expect(revenue('other', brand.id)).rejects.toThrow();
  },
  20000,
);

import { SUPER_ADMIN_EMAIL } from '../../shared/constants.js';
import { it, vi, expect } from 'vitest';
import handler from './mail28';
import { db } from '../_utils/firebase';
vi.mock('../_utils/authMiddleware', () => ({
  verifyAuth: async (req: any) => {
    req.verifiedEmail = req.headers.actor ? 'staff28@example.org' : SUPER_ADMIN_EMAIL;
    return req.headers.actor || 'tester28';
  },
  checkRateLimit: async () => true,
}));
vi.mock('../_utils/firebase', async () => {
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  return {
    getFirebaseAdmin: () => ({
      auth: () => ({
        getUserByEmail: async () => ({ uid: 'staff028', emailVerified: true, email: 'staff28@example.org' }),
      }),
    }),
    db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'test28')),
  };
});
it.skipIf(!db)(
  'isola marcas, bloqueia aprovação mutável e mantém revogação',
  async () => {
    const profile = db.collection('profiles').doc('tester28');
    await profile.set({ orgId: 'demo' });
    let actor = '';
    async function call(body: object, status = 200, action = 'mail28') {
      let code = 200;
      const res: any = {
        setHeader() {},
        status(n: number) {
          code = n;
          return res;
        },
        json: (x: any) => x,
        end() {},
        send() {},
      };
      const out = await handler(
        { body, query: { action }, method: 'POST', headers: { actor }, socket: {} } as any,
        res,
      );
      expect(code).toBe(status);
      return out as unknown as { id: string; items: Record<string, any>[] };
    }
    const brandId = (await call({ op: 'brand', name: 'Demo', sender: 'demo@example.org', color: '#abcdef' }))
      .id;
    const archive = {
      op: 'archiveBrand',
      brandId,
      version: (await call({ op: 'brands' })).items.find((x) => x.id === brandId)!.updatedAt,
    };
    await call(archive);
    expect((await call({ op: 'brands' })).items.some((x) => x.id === brandId)).toBe(false);
    await call({ op: 'summary', brandId }, 403);
    const archived = async () =>
      (await call({ op: 'archivedBrands' })).items.find((x) => x.id === brandId)!.updatedAt;
    await call({ op: 'restoreBrand', brandId, version: await archived() });
    const spare = await call({ op: 'brand', name: 'Spare', sender: 'demo@example.org', color: '#abcdef' });
    await call({ ...archive, brandId: spare.id, version: (spare as any).updatedAt });
    const del = {
      op: 'deleteBrand',
      brandId: spare.id,
      version: (await call({ op: 'archivedBrands' })).items.find((x) => x.id === spare.id)!.updatedAt,
    };
    await call(del, 409);
    const dep = db.collection('mail28Brands').doc(spare.id).collection('items').doc('demo');
    await dep.set({ kind: 'contact' });
    await call({ ...del, confirm: 'Spare' }, 409);
    await dep.delete();
    await call({ ...del, confirm: 'Spare' });
    expect((await dep.parent.parent!.get()).exists).toBe(false);
    const dna = {
      op: 'dna31',
      brandId,
      version: (await call({ op: 'brands' })).items.find((x) => x.id === brandId)!.updatedAt,
      dna: { audience: 'Teste', position: '', voice: '', visual: '', rivals: '', objectives: '' },
    };
    await call(dna);
    expect((await call({ op: 'brands' })).items.find((x) => x.id === brandId)?.dna31.audience).toBe('Teste');
    await call({ ...dna, version: -1 }, 400);
    const root = db.collection('organizations').doc('demo');
    await root.collection('offers').doc('product30').set({ name: 'Teste' });
    const portfolio = { op: 'portfolio', brandId, revision: 0, goal: 2000, productIds: ['product30'] };
    await call({ ...portfolio, productIds: ['unknown'] }, 400);
    await call(portfolio);
    const launch = { op: 'launch32', productId: 'product30', checks: ['test'], version: 0 };
    await call(launch);
    await call(launch, 400);
    await root.collection('transactions').doc('linked').set({
      type: 'INCOME',
      status: 'PAID',
      amount: 100,
      gatewayFee: 3,
      offerId: 'product30',
      date: Date.now(),
    });
    expect(await call({ op: 'balance33', brandId })).toMatchObject({
      rows: [{ id: 'product30', income: 9700, expense: 0 }],
    });
    expect(await call({ op: 'cityBrands' })).toMatchObject({
      items: expect.arrayContaining([expect.objectContaining({ productIds: ['product30'] })]),
    });
    await call(portfolio, 400);
    await root.collection('orders').doc('paid30').set({ offerId: 'product30', status: 'paid', amount: 19.9 });
    await root
      .collection('orders')
      .doc('unpaid30')
      .set({ offerId: 'product30', status: 'pending', amount: 39.9 });
    expect(await call({ op: 'passport', productId: 'product30' })).toMatchObject({
      paid: 1,
      gross: 19.9,
      launch: { checks: ['test'] },
      channels: [['sem origem', 1990]],
    });
    const op48={op:'operations48',productId:'product30'};
    const entry={area:'infra',id:'domain48',kind:'SSL',values:['Site','site.test','15','2028-01-01'],version:0,stage:'Revisado'};
    expect(await call({...op48,entry})).toMatchObject({saved:{version:1}});
    await call({...op48,entry},400);
    expect(await call(op48)).toMatchObject({rows:[{kind:'SSL'}]});
    await root.collection('clients').doc('client48').set({name:'Cliente teste'});
    const license={...entry,area:'license',kind:'Mensal',values:['client48','Pro','10','2029-01-01']};
    expect(await call({...op48,entry:license})).toMatchObject({saved:{opening:{paying:false}}});
    await call({...op48,entry:{...entry,id:'stop48',area:'privacy',kind:'Revogação',values:['client48','marketing','2029-01-01']}});
    await call({...op48,entry:{...entry,id:'recover48',area:'recovery',kind:'Pix pendente',values:['client48','pix','2029-01-01']}},400);
    actor='staff028';await call(op48,403);actor='';
    const costs = {
      op: 'economics38',
      productId: 'product30',
      version: 0,
      queueId: '8f9638a9-4d55-4cd5-bab8-7cd8338a0208',
      queueUid: 'tester28',
      queueOrg: 'demo',
      costs: { month: '2026-10', source: 'blog', media: 1000, fixed: 0, unit: 10, fee: 100, tax: 0 },
    };
    await call(costs);
    await call(costs);
    await call({ ...costs, queueUid: 'other' }, 403);
    await call({ ...costs, queueId: undefined }, 400);
    expect(await call({ op: 'passport', productId: 'product30' })).toMatchObject({
      economics: { costs: [{ version: 1, media: 1000 }] },
    });
    expect(await call({ op: 'channelReport38', productId: 'product30' })).toMatchObject({ skipped: 1 });
    const save = (row: object, status = 200) => call({ brandId, rows: [row] }, status);
    const list = async () => (await call({ brandId, op: 'list' })).items;
    const row = { kind: 'contact', name: 'A', email: 'a@example.org', status: 'confirmed' };
    await save(row);
    const c = (await list())[0];
    expect(c.status).toBe('pending');
    await save(row, 400);
    await save({ ...c, status: 'revoked' });
    await save({ ...c, ...(await list())[0], status: 'confirmed' });
    expect((await list())[0].status).toBe('revoked');
    const campaign = { kind: 'campaign', name: 'Promo', status: 'approved' };
    await save({ ...campaign, version: 1 }, 400);
    const review = { ...campaign, version: 1, status: 'review', content: { title: 'a' }, html: '<p>a</p>' };
    const { id } = await save(review);
    const approval = { ...review, id, status: 'approved', version: 2 };
    await save({ ...approval, html: 'changed' }, 400);
    await save(approval);
    await save({ ...campaign, id }, 400);
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'mock');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'mock');
    const { id: formId } = await save({ kind: 'form', name: 'Blog', active: true, notice: 'Novidades' });
    const registration = { formId, email: 'test@example.org', consent: true, utm_source: 'blog' };
    await call({ ...registration, consent: false }, 400, 'subscribe28');
    await call(registration, 202, 'subscribe28');
    await call(registration, 202, 'subscribe28');
    const captured = (await list()).filter((c) => c.email === registration.email);
    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({ status: 'pending', utm_source: 'blog' });
    vi.unstubAllEnvs();
    await db.collection('profiles').doc('staff028').set({ orgId: 'demo' });
    for (const role of ['analyst', 'editor', 'manager']) {
      await call({ op: 'grant', brandId, role, email: 'staff28@example.org' });
      actor = 'staff028';
      await call({ op: 'passport', productId: 'product30' }, 403);
      await call(portfolio, 403);
      await call(launch, 403);
      await call({ op: 'balance33', brandId }, 403);
      await call({ op: 'cityBrands' }, 403);
      await call(dna, 403);
      expect(
        (await call({ op: 'brands' })).items.some((r) => r.id === brandId && r.role === role && !r.access),
      ).toBe(true);
      await call({ op: 'summary', brandId });
      await call({ op: 'editBrand', brandId }, 403);
      await call({ op: 'grant', brandId }, 403);
      await call({ op: 'revenue', brandId }, 403);
      await call({ op: 'save', brandId, rows: [approval] }, 403);
      if (role === 'analyst') await call({ op: 'list', brandId }, 403);
      else {
        expect((await list()).some((i) => i.kind === 'contact')).toBe(role === 'manager');
        await call({ op: 'save', brandId, rows: [{ kind: 'template', name: 'Test' }] });
      }
      actor = '';
    }
    await call({ op: 'revoke', brandId, target: 'staff028' });
    actor = 'staff028';
    await call({ op: 'list', brandId }, 403);
    actor = '';
    await profile.update({ orgId: 'other' });
    await call({ brandId, op: 'list' }, 403);
  },
  20000,
);

it.skipIf(!db)('concilia estornos acumulados e ignora confirmação atrasada',async()=>{
 const {reversePayment}=await import('../_logic/asaas/reversal');
 const {handlePaymentReceived}=await import('../_logic/asaas/handlers/payment_received');
 const root=db.collection('organizations').doc('reversal48');
 await root.collection('clients').doc('c').set({asaasCustomerId:'cus'});
 const c=(await root.collection('clients').get()).docs[0];
 const base={paymentId:'p',clientId:'c',amount:20,offerId:'offer',paidAt:Date.parse('2026-10-01T16:00:00Z')};
 const order=root.collection('orders').doc('p'),f=root.collection('transactions').doc('asaas_p');
 await order.set({...base,status:'paid'});await f.set({...base,netAmount:19});
 const p={id:'p',customer:'cus',refunds:[{status:'DONE',value:5}]};
 await reversePayment(c,p,'PAYMENT_PARTIALLY_REFUNDED','a');
 await reversePayment(c,p,'PAYMENT_PARTIALLY_REFUNDED','b');
 expect((await f.get()).get('amount')).toBe(15);
 await reversePayment(c,p,'PAYMENT_REFUNDED','c');
 await handlePaymentReceived(c,c.data(),p);
 expect((await order.get()).get('status')).toBe('refunded');
 expect((await f.get()).get('amount')).toBe(0);
 expect((await root.collection('offers').doc('offer').collection('ledger40').doc('2026-10').get()).data()).toMatchObject({gross:2000,refund:2000,orders:1});
});

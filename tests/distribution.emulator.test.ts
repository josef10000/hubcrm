import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import { admin, db } from '../api/_utils/firebase';
import { distribution } from '../api/_growth/distribution';

test('distribution isolates relations, serializes claims and receipts, rejects disabled accounts', async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toMatch(/^(localhost|127\.0\.0\.1):\d+$/);
  const app = admin.initializeApp({ projectId: 'demo-hubcrm-rules' });
  const org = randomUUID(),
    uid = org,
    save = (kind: string, record: object) => distribution(org, uid, 'distribution-save', { kind, record });
  try {
    const account = (await save('account', {
      id: 'a',
      name: 'YouTube',
      platform: 'youtube',
      enabled: true,
      credentialRef: 'YOUTUBE_API_KEY',
    })) as { revision: number };
    await save('content', { id: 'c', name: 'Video' });
    const root = db.collection('organizations').doc(org);
    await root.collection('offers').doc('product').set({ name: 'Product' });
    const site = (await save('site', {
      id: 's',
      name: 'Blog',
      url: 'https://example.org/posts',
      productId: 'product',
      trackingEnabled: true,
    })) as { trackingSiteId: string; revision: number };
    expect((await root.collection('growth_sites').doc(site.trackingSiteId).get()).get('enabled')).toBe(true);
    expect((await root.collection('growth_sites').doc(site.trackingSiteId).get()).get('origin')).toBe(
      'https://example.org',
    );
    await save('site', {
      id: 's',
      name: 'Blog',
      url: 'https://example.org/posts',
      productId: 'product',
      trackingEnabled: false,
      revision: site.revision,
    });
    expect((await root.collection('growth_sites').doc(site.trackingSiteId).get()).get('enabled')).toBe(false);
    await expect(
      save('publication', {
        id: 'p',
        name: 'Video',
        accountId: 'foreign',
        contentId: 'c',
        publishedAt: Date.now(),
        remoteId: 'vid',
      }),
    ).rejects.toThrow();
    await save('publication', {
      id: 'p',
      name: 'Video',
      accountId: 'a',
      contentId: 'c',
      publishedAt: Date.now(),
      remoteId: 'vid',
    });
    await expect(
      save('account', { id: 'a', name: 'YouTube', platform: 'youtube', enabled: false, revision: 0 }),
    ).rejects.toThrow();
    const claim = () =>
      distribution(org, uid, 'worker-distribution-claim', { workerId: 'worker', platforms: ['youtube'] });
    const results = await Promise.all([claim(), claim()]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const task = results.find(Boolean) as { leaseToken: string };
    const receipt = {
      id: 'p',
      leaseToken: task.leaseToken,
      status: 'ok',
      observedAt: Date.now(),
      remoteId: 'vid',
      metrics: { views: 10 },
    };
    expect(await distribution(org, uid, 'worker-distribution-metrics', receipt)).toMatchObject({
      accepted: true,
      duplicate: false,
    });
    expect(await distribution(org, uid, 'worker-distribution-metrics', receipt)).toMatchObject({
      duplicate: true,
    });
    const ref = db.collection('organizations').doc(org);
    expect((await ref.collection('distributionMetrics').get()).size).toBe(1);
    await ref.collection('distributionPublications').doc('p').update({ nextSyncAt: 0 });
    const next = (await claim()) as { leaseToken: string };
    await save('account', {
      id: 'a',
      name: 'YouTube',
      platform: 'youtube',
      enabled: false,
      revision: account.revision,
    });
    await expect(
      distribution(org, uid, 'worker-distribution-metrics', {
        ...receipt,
        leaseToken: next.leaseToken,
        observedAt: Date.now() + 1,
      }),
    ).rejects.toThrow();
  } finally {
    await app.delete();
  }
});

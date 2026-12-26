import { expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { runProcessScheduler } from '../_cron/process_scheduler';
const { group, probe, add } = vi.hoisted(() => ({ group: vi.fn(), probe: vi.fn(), add: vi.fn() }));
vi.mock('../_utils/linkPreview.js', () => ({ probePublicSite: probe }));
vi.mock('../_utils/firebase.js', () => ({
  getFirebaseAdmin: () => ({ firestore: { Timestamp: { now: Date.now } } }),
  db: { collectionGroup: group, collection: () => ({ add }) },
}));
it('checks only active organization sites, limits history and signals a new outage', async () => {
  const update = vi.fn();
  const site = (path: string, status = 'Ativo') => ({
    ref: { path, update, parent: { parent: { id: 'a' } } },
    data: () => ({
      status,
      siteLink: 'example.org',
      monitoring: { status: 'up', history: Array(20).fill({ status: 'up', at: 1 }) },
    }),
  });
  const docs = [
    site('organizations/a/clients/one'),
    site('organizations/a/clients/two', 'Cancelado'),
    site('archive/a/clients/one'),
  ];
  group.mockReturnValue({ where: () => ({ get: async () => ({ docs }) }) });
  probe.mockResolvedValue({ status: 503, sslExpiresAt: 50 });
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  await runProcessScheduler(
    { query: { scope: 'sites' } } as unknown as VercelRequest,
    response as unknown as VercelResponse,
  );
  expect(group).toHaveBeenCalledTimes(1);
  expect(group).toHaveBeenCalledWith('clients');
  expect(probe).toHaveBeenCalledTimes(1);
  expect(update.mock.calls[0][0]['monitoring.history']).toHaveLength(20);
  expect(update.mock.calls[0][0]).toMatchObject({ 'monitoring.status': 'down', 'monitoring.sslExpiresAt': 50 });
  expect(add).toHaveBeenCalledWith(expect.objectContaining({ orgId: 'a', type: 'error' }));
  expect(response.status).toHaveBeenCalledWith(200);
});

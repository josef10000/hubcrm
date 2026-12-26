import { it, vi, expect } from 'vitest';
import { recovery15 } from './recovery15';
import { db } from '../_utils/firebase';
vi.mock('../_utils/firebase', async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')) return { db: null };
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  return { db: getFirestore(initializeApp({ projectId: 'demo-hub-workspace' }, 'trash38')) };
});
it.skipIf(!db)(
  'isola lixeiras, impede sobrescrita e restaura documento pessoal ou corporativo',
  async () => {
    for (const [scope, kind, parent] of [
      ['org', 'leads', 'organizations/org38'],
      ['org', 'hubads_creatives', 'organizations/org38'],
      ['appearance', 'notes', 'profiles/owner38'],
      ['finance', 'tools', 'personalFinance/owner38'],
      ['finance', 'planning', 'personalFinance/owner38'],
    ]) {
      const ref = db.doc(parent + '/' + kind + '/demo');
      const run = (action: string, key?: string, uid = 'owner38') =>
        recovery15(
          'org38',
          uid,
          { scope, kind, id: 'demo', action, key },
          scope === 'org' && uid === 'owner38',
        );
      await ref.set({ name: 'Teste' });
      const saved = await run('move');
      if (!('key' in saved)) throw Error();
      expect((await ref.get()).exists).toBe(false);
      await expect(run('restore', saved.key, 'other')).rejects.toThrow();
      await ref.set({ name: 'novo' });
      await expect(run('restore', saved.key)).rejects.toThrow();
      await ref.delete();
      await run('restore', saved.key);
      expect((await ref.get()).get('name')).toBe('Teste');
    }
    await expect(
      recovery15('org38', 'owner38', { scope: 'finance', kind: 'offers', action: 'move', id: 'demo' }, false),
    ).rejects.toThrow();
  },
  30000,
);

import { collection, doc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Offer } from '@/types';

const DEFAULT_OFFERS = [
  { id: 'default-essencial', name: 'Ecossistema Essencial', price: 397, setupPrice: 2500 },
  { id: 'default-profissional', name: 'Profissional', price: 897, setupPrice: 7500 },
];

export async function restoreDefaultOffers(orgId: string, offers: Offer[]) {
  const missingOffers = DEFAULT_OFFERS.filter(offer => !offers.some(existing => existing.name === offer.name));
  if (!missingOffers.length) return;

  const collectionRef = collection(db, 'organizations', orgId, 'offers');
  const candidates = missingOffers.map(offer => ({ offer, ref: doc(collectionRef, offer.id) }));
  await runTransaction(db, async transaction => {
    const snapshots = await Promise.all(candidates.map(({ ref }) => transaction.get(ref)));
    candidates.forEach(({ offer, ref }, index) => {
      if (snapshots[index].exists()) return;
      transaction.set(ref, {
        ...offer,
        type: 'SUBSCRIPTION',
        active: true,
        displayContext: 'INTERNAL',
        createdAt: Date.now(),
      } satisfies Offer);
    });
  });
}

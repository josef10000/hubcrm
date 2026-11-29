import { randomUUID } from 'node:crypto';
import { db } from '../../_utils/firebase.js';

const LEASE_DURATION_MS = 5 * 60 * 1000;

type EventLease = {
  ref: FirebaseFirestore.DocumentReference;
  token: string;
};

type Reservation =
  | { status: 'completed' | 'processing' }
  | { status: 'reserved'; lease: EventLease };

export function reserveWebhookEvent(eventId: string, event: string): Promise<Reservation> {
  const ref = db.collection('webhookEvents').doc(eventId);
  const token = randomUUID();

  return db.runTransaction(async transaction => {
    const record = (await transaction.get(ref)).data();
    if (record?.status === 'completed' || record?.processedAt) return { status: 'completed' };

    const now = Date.now();
    if (record?.status === 'processing' && typeof record.startedAtMs === 'number' &&
      now - record.startedAtMs < LEASE_DURATION_MS) {
      return { status: 'processing' };
    }

    transaction.set(ref, { status: 'processing', startedAtMs: now, event, leaseToken: token });
    return { status: 'reserved', lease: { ref, token } };
  });
}

export function finishWebhookEvent(lease: EventLease, status: 'completed' | 'failed'): Promise<boolean> {
  return db.runTransaction(async transaction => {
    const record = (await transaction.get(lease.ref)).data();
    if (record?.status !== 'processing' || record.leaseToken !== lease.token) return false;

    const timestamp = new Date().toISOString();
    transaction.update(lease.ref, status === 'completed'
      ? { status, completedAt: timestamp }
      : { status, failedAt: timestamp });
    return true;
  });
}

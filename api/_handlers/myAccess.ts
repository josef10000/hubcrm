import type { Firestore } from 'firebase-admin/firestore';
import type { VercelResponse } from '@vercel/node';
import { verifyAuth, type AuthenticatedRequest } from '../_utils/authMiddleware.js';
import { getFirebaseAdmin } from '../_utils/firebase.js';
import { appendLogin, loginEntry } from '../_utils/loginHistory.js';

export default async function myAccess(req: AuthenticatedRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method || ''))
    return res.status(405).json({ error: 'Método não permitido.' });
  const uid = await verifyAuth(req, res);
  if (!uid) return;
  const store: Firestore = getFirebaseAdmin().firestore();
  const ref = store.collection('hubAccountAccess').doc(uid);
  try {
    if (req.method === 'GET') {
      const snap = await ref.get();
      return res.status(200).json({ entries: snap.get('entries') || [] });
    }
    const info = req.verifiedLogin;
    if (!info || !Number.isSafeInteger(info.time) || info.time <= 0)
      return res.status(401).json({ error: 'Entre novamente.' });
    const event = loginEntry(info.time, info.provider, req.headers['user-agent'] || '');
    await store.runTransaction(async (tx) => {
      const existing = (await tx.get(ref)).get('entries') || [];
      const entries = appendLogin(existing, event);
      if (entries !== existing) tx.set(ref, { entries });
    });
    return res.status(200).json({ recorded: true });
  } catch {
    return res.status(503).json({ error: 'Histórico indisponível.' });
  }
}

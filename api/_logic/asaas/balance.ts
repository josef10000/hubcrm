import type { VercelRequest, VercelResponse } from '@vercel/node';
import { asaasRequest, safeErrorResponse } from '../../_utils/asaas.js';
import { verifyHubOwner } from '../../_utils/authMiddleware.js';
import { db } from '../../_utils/firebase.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Auth check
  const uid = await verifyHubOwner(req, res);
  if (!uid) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Obter orgId do perfil do usuario
    const profileSnap = await db.collection('profiles').doc(uid).get();
    const orgId = profileSnap.data()?.orgId;
    if (!orgId) {
      return res.status(400).json({ error: 'Organizacao nao encontrada no perfil do usuario' });
    }

    // Obter asaasKey da organizacao
    const prefsDoc = await db.collection('organizations').doc(orgId)
      .collection('settings').doc('preferences').get();
    const asaasKey = prefsDoc.exists ? prefsDoc.data()?.asaas_api_key : null;

    // Call Asaas finance balance endpoint
    const data = await asaasRequest('/finance/balance', 'GET', null, asaasKey);

    // Persist balance snapshot to Firestore for frontend cache
    try {
      if (typeof data.balance === 'number') {
        await db.collection('organizations').doc(orgId)
          .collection('settings').doc('asaas_cache')
          .set({ balance: data.balance, updatedAt: Date.now() }, { merge: true });
      }
    } catch (cacheErr) {
      // Cache save failure should NOT block the response
      console.warn('[Balance] Falha ao gravar cache no Firestore:', cacheErr);
    }

    return res.status(200).json(data);
  } catch (error: any) {
    return safeErrorResponse(res, error, 'Erro ao obter saldo no Asaas');
  }
}

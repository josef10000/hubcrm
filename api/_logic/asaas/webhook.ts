import { timingSafeEqual } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../_utils/firebase.js';
import { finishWebhookEvent, reserveWebhookEvent } from './webhookEventStore.js';
import { parseWebhookBody } from './webhookPayload.js';
import { handlePaymentReceived } from './handlers/payment_received.js';
import { handlePaymentOverdue } from './handlers/payment_overdue.js';
import { handlePaymentCreated } from './handlers/payment_created.js';

function normalizeToken(token: string) {
  return token.replace(/^\s*(["'])(.*)\1\s*$/, '$2').trim();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  let lease: Parameters<typeof finishWebhookEvent>[0] | undefined;
  try {
    const webhookToken = normalizeToken(process.env.ASAAS_WEBHOOK_TOKEN || '');
    if (!webhookToken) {
      console.error('[ASAAS WEBHOOK] CRITICAL: ASAAS_WEBHOOK_TOKEN env var not configured');
      return res.status(500).json({ error: 'Webhook not configured' });
    }

    const header = req.headers['asaas-access-token'];
    const receivedToken = Buffer.from(typeof header === 'string' ? normalizeToken(header) : '');
    const expectedToken = Buffer.from(webhookToken);

    if (receivedToken.length !== expectedToken.length || !timingSafeEqual(receivedToken, expectedToken)) {
      console.warn(`[ASAAS WEBHOOK] Token mismatch — request rejected`);
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const parsedBody = parseWebhookBody(req.body);
    if (!parsedBody?.success) return res.status(400).json({ error: 'Invalid webhook payload' });

    const body = parsedBody.data;
    const { event, payment, subscription, id: eventID } = body;
    
    console.log(`[ASAAS WEBHOOK] Evento: ${event} | EventID: ${eventID}`);

    // --- IDEMPOTÊNCIA ---
    if (eventID) {
      const reservation = await reserveWebhookEvent(eventID, event);
      if (reservation.status === 'completed') return res.status(200).json({ received: true, duplicate: true });
      if (reservation.status !== 'reserved') return res.status(503).json({ error: 'Event is being processed' });
      lease = reservation.lease;
    }

    const markCompleted = async () => {
      if (lease && !await finishWebhookEvent(lease, 'completed')) throw new Error('Webhook event lease expired');
    };

    // --- FILTRAR E DESPACHAR EVENTOS DE TRANSFERÊNCIA (Pix/TED do RH) ---
    if (event && event.startsWith('TRANSFER_')) {
      const transferData = body.transfer;
      if (!transferData) {
        await markCompleted();
        return res.status(200).json({ received: true, info: 'No transfer data' });
      }
      
      const { handleTransferEvent } = await import('./handlers/transfer_handler.js');
      await handleTransferEvent(transferData, event);
      await markCompleted();
      return res.status(200).json({ received: true });
    }

    const paymentData = payment;
    const asaasCustomerId = paymentData?.customer || subscription?.customer ||
      (typeof body.customer === 'string' ? body.customer : body.customer?.id);

    if (!asaasCustomerId) {
      await markCompleted();
      return res.status(200).json({ received: true, info: 'No customer context' });
    }

    // --- BUSCA CLIENTE ---
    let clientDoc: FirebaseFirestore.QueryDocumentSnapshot | undefined;
    if (paymentData?.id) {
      const paymentClient = await db.collectionGroup('clients').where('currentPaymentId', '==', paymentData.id).limit(1).get();
      clientDoc = paymentClient.docs[0];
    }
    const subscriptionId = paymentData?.subscription || subscription?.id;
    if (!clientDoc && subscriptionId) {
      const subscriptionClient = await db.collectionGroup('clients').where('currentSubscriptionId', '==', subscriptionId).limit(1).get();
      clientDoc = subscriptionClient.docs[0];
    }
    if (!clientDoc) {
      const customerClient = await db.collectionGroup('clients').where('asaasCustomerId', '==', asaasCustomerId).limit(2).get();
      if (customerClient.docs.length === 1) clientDoc = customerClient.docs[0];
    }
    if (!clientDoc) {
      console.warn(`[ASAAS WEBHOOK] Sem correspondência única para o evento ${eventID || event}`);
      await markCompleted();
      return res.status(200).json({ received: true });
    }

    const doc = clientDoc;
    const clientData = doc.data();

    // --- DISPATCHER DE EVENTOS ---
    switch (event) {
      case 'PAYMENT_REFUNDED':
      case 'PAYMENT_PARTIALLY_REFUNDED':
      case 'PAYMENT_CHARGEBACK_REQUESTED':
        if(paymentData) await (await import('./reversal.js')).reversePayment(doc,paymentData,event,eventID);
        break;
      case 'PAYMENT_CREATED':
        if (paymentData) await handlePaymentCreated(doc, clientData, paymentData);
        break;
      
      case 'PAYMENT_RECEIVED':
      case 'PAYMENT_CONFIRMED':
        if (paymentData) await handlePaymentReceived(doc, clientData, paymentData);
        break;

      case 'PAYMENT_OVERDUE':
        if (paymentData) await handlePaymentOverdue(doc, clientData, paymentData);
        break;

      case 'SUBSCRIPTION_DELETED':
        await doc.ref.update({ status: 'Cancelado' });
        break;

      default:
        console.log(`[ASAAS WEBHOOK] Evento não tratado explicitamente: ${event}`);
    }

    await markCompleted();
    return res.status(200).json({ received: true });

  } catch (error) {
    if (lease) {
      try {
        await finishWebhookEvent(lease, 'failed');
      } catch (stateError) {
        console.error('[ASAAS WEBHOOK] Could not persist the failed event state:', stateError);
      }
    }
    console.error('[ASAAS WEBHOOK] CRITICAL error:', error);
    return res.status(500).json({ error: 'Internal error' });
  }
}

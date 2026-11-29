import { db } from '../../../_utils/firebase.js';
import { logActivity } from '../../../_utils/audit.js';
import type { WebhookPayment } from '../webhookPayload.js';

export async function handlePaymentOverdue(
  doc: FirebaseFirestore.QueryDocumentSnapshot,
  clientData: FirebaseFirestore.DocumentData,
  paymentData: WebhookPayment,
) {
  if (clientData.currentPaymentId === paymentData.id && clientData.paymentStatus === 'RECEIVED') return;

  const updates: FirebaseFirestore.UpdateData<FirebaseFirestore.DocumentData> = {
    paymentStatus: 'OVERDUE',
    status: 'Inadimplente'
  };

  if (Array.isArray(clientData.plans) && clientData.plans.length > 0) {
    const planId = paymentData.subscription || paymentData.id;
    const planIndex = clientData.plans.findIndex((p: any) => 
      p.id === planId || p.asaasSubscriptionId === planId || p.asaasPaymentId === planId
    );
    if (planIndex !== -1) {
      const updatedPlans = [...clientData.plans];
      updatedPlans[planIndex].status = 'Inadimplente';
      updates.plans = updatedPlans;
    }
  }

  await doc.ref.update(updates);

  const orgId = doc.ref.parent.parent?.id;
  if (orgId && paymentData.id) {
    await db.collection(`organizations/${orgId}/orders`).doc(String(paymentData.id)).set({
      paymentId: paymentData.id,
      clientId: doc.id,
      offerId: clientData.offerId || '',
      productName: clientData.plan || 'Produto digital',
      status: 'overdue',
      updatedAt: Date.now(),
      attribution: clientData.attribution || {},
    }, { merge: true });
  }

  // --- DUNNING: TICKET DE SUPORTE AUTOMÁTICO ---
  try {
    if (orgId) {
      const ticketRef = db.collection(`organizations/${orgId}/supportRequests`).doc();
      await ticketRef.set({
        id: ticketRef.id,
        clientId: doc.id,
        clientName: clientData.name || 'Cliente',
        category: 'Financeiro',
        priority: 'alta',
        status: 'aberto',
        origin: 'interno',
        message: `⚠️ COBRANÇA VENCIDA: A fatura de R$ ${paymentData.value} venceu em ${paymentData.dueDate}. Necessário contato urgente: ${clientData.whatsapp}`,
        createdAt: new Date(),
        whatsappContext: clientData.whatsapp || ''
      });
      
      await logActivity({
        orgId,
        userId: 'SYSTEM',
        userName: 'Hub Automator',
        action: 'DUNNING_TICKET_CREATED',
        targetId: ticketRef.id,
        targetType: 'client',
        details: `Ticket de cobrança automática criado para ${clientData.name} (Vencimento)`
      });
    }
  } catch (tErr) {
    console.error('Erro ao criar ticket de dunning:', tErr);
  }
}

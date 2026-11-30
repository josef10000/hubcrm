import { db } from '../../../_utils/firebase.js';

/**
 * 💸 Handler de Webhooks de Transferências do Asaas
 * Captura conciliações de pagamento e falhas nas transferências da operação.
 */
export async function handleTransferEvent(transferData: any, event: string) {
  const transferId = transferData.id;
  if (!transferId) return;

  const isSuccess = event === 'TRANSFER_CONFIRMED' || event === 'TRANSFER_LIQUIDATED';
  const isFailure = event === 'TRANSFER_FAILED';

  if (!isSuccess && !isFailure) return;

  // 1. Procurar nas transações contábeis
  const txSnapshot = await db.collectionGroup('transactions').where('id', '==', `asaas_${transferId}`).limit(1).get();
  
  let orgId = '';
  
  if (!txSnapshot.empty) {
    const txDoc = txSnapshot.docs[0];
    orgId = txDoc.ref.parent.parent?.id || '';
    
    // Atualizar status da despesa na DRE/Caixa
    await txDoc.ref.update({
      status: isSuccess ? 'PAID' : 'FAILED',
      updatedAt: Date.now()
    });
  }

  // 2. Registra falhas vinculadas às transações da organização.
  if (isFailure && orgId) {
    const alertId = `alert_${transferId}`;
    
    const transactionDescription = txSnapshot.empty ? 'transferência sem lançamento associado' : 'lançamento financeiro associado';

    await db.collection(`organizations/${orgId}/notifications`).doc(alertId).set({
      id: alertId,
      title: '⚠️ Falha em transferência Asaas',
      message: `Uma transferência Asaas associada a ${transactionDescription} falhou. Motivo: ${transferData.failReason || 'Rejeitada pelo banco de destino.'}`,
      type: 'TRANSFER_FAILED',
      createdAt: Date.now(),
      read: false,
      transferId
    });

    // Registrar auditoria
    await db.collection(`organizations/${orgId}/audit_logs`).doc(`audit_${Date.now()}`).set({
      userId: 'system',
      userName: 'Asaas Webhook',
      action: 'ASAAS_TRANSFER_FAILED',
      targetId: transferId,
      targetType: 'transaction',
      details: `Transferência Asaas ${transferId} falhou. Motivo: ${transferData.failReason || 'Rejeitada pelo banco de destino'}`,
      timestamp: Date.now()
    });
  }
}

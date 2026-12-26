import { moveToTrash } from '@/shared/growth/recoveryClient';
import { doc, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';

function commissionRef(orgId: string, commissionId: string) {
  return doc(db, 'organizations', orgId, 'commissions', commissionId);
}

export async function markCommissionPaid(orgId: string, commissionId: string) {
  const ref = commissionRef(orgId, commissionId);
  await runTransaction(db, async (transaction) => {
    const commission = await transaction.get(ref);
    if (!commission.exists()) throw new Error('Comissão não encontrada');
    const status = commission.get('status');
    if (status === 'PAID') return;
    if (status !== 'PENDING') throw new Error('A comissão não está pendente');
    transaction.update(ref, { status: 'PAID', paidAt: Date.now() });
  });
}

export function deleteCommission(orgId: string, commissionId: string) {
  return moveToTrash(orgId,'commissions',commissionId);
}

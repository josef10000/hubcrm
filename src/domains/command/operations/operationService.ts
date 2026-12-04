import { addDoc, collection, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { decisionPatch, launchSteps, safeOperationPath, type ApprovalRequest, type LaunchPlan } from './operationModel';
const entries = (orgId: string, name: string) => collection(db, 'organizations', orgId, name);
export function subscribeLaunches(orgId: string, receive: (plans: LaunchPlan[]) => void, failed: () => void) {
  return onSnapshot(entries(orgId, 'launch_plans'), snapshot => receive(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as LaunchPlan)).sort((a,b) => b.updatedAt-a.updatedAt)), failed);
}
export function subscribeApprovals(orgId: string, receive: (requests: ApprovalRequest[]) => void, failed: () => void) {
  return onSnapshot(entries(orgId, 'operation_approvals'), snapshot => receive(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as ApprovalRequest)).sort((a,b) => b.createdAt-a.createdAt)), failed);
}
export async function createLaunch(orgId: string, title: string, productId: string, template: 'own' | 'affiliate') {
  if (!title.trim() || !productId) throw new Error('Selecione um produto e um título.');
  const now = Date.now();
  await addDoc(entries(orgId, 'launch_plans'), { title: title.trim().slice(0,150), productId, template, steps: launchSteps(template, productId), createdAt: now, updatedAt: now });
}
export async function toggleLaunchStep(orgId: string, id: string, stepId: string) {
  const ref = doc(entries(orgId, 'launch_plans'), id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) throw new Error('Lançamento não encontrado.');
    const plan = snapshot.data() as LaunchPlan;
    transaction.update(ref, { steps: plan.steps.map(step => step.id === stepId ? { ...step, done: !step.done } : step), updatedAt: Date.now() });
  });
}
export async function createApproval(orgId: string, title: string, detail: string, targetPath: string, origin?: Pick<ApprovalRequest,'chatId'|'messageId'|'agentId'|'productId'>) {
  if (!title.trim() || !detail.trim()) throw new Error('Informe o título e o conteúdo a revisar.');
  await addDoc(entries(orgId, 'operation_approvals'), { title: title.trim().slice(0,150), detail: detail.trim().slice(0,10000), targetPath: safeOperationPath(targetPath), agentId: '', ...origin, status: 'pending', createdAt: Date.now() });
}
export async function decideApproval(orgId: string, id: string, uid: string, status: 'approved' | 'rejected', note: string) {
  const ref = doc(entries(orgId, 'operation_approvals'), id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) throw new Error('Solicitação não encontrada.');
    transaction.update(ref, decisionPatch({ ...snapshot.data(), id } as ApprovalRequest, status, uid, note, Date.now()));
  });
}

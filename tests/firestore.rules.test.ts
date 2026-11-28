import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';

const projectId = 'demo-hubcrm-rules';
const emulatorAddress = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
const [emulatorHost, emulatorPort = '8080'] = emulatorAddress.split(':');
let environment: RulesTestEnvironment;

function authenticatedDb(uid: string, email: string, token: Record<string, unknown> = {}) {
  return environment.authenticatedContext(uid, { email, ...token }).firestore();
}

async function seedFirestore() {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const profiles = [
      { id: 'client-user', data: { uid: 'client-user', email: 'client@example.com', orgId: 'org-a', role: 'client_admin', clientId: 'client-a', permissions: [] } },
      { id: 'other-client', data: { uid: 'other-client', email: 'other@example.com', orgId: 'org-a', role: 'client_admin', clientId: 'client-b', permissions: [] } },
      { id: 'staff-user', data: { uid: 'staff-user', email: 'staff@example.com', orgId: 'org-a', role: 'ROLE_ADMIN', permissions: ['MANAGE_CLIENTS', 'MANAGE_SUPPORT'] } },
      { id: 'finance-user', data: { uid: 'finance-user', email: 'finance@example.com', orgId: 'org-a', role: 'ROLE_FINANCE', permissions: ['MANAGE_FINANCE'] } },
      { id: 'readonly-user', data: { uid: 'readonly-user', email: 'readonly@example.com', orgId: 'org-a', role: 'ROLE_READONLY', permissions: ['VIEW_DASHBOARD'] } },
      { id: 'foreign-staff', data: { uid: 'foreign-staff', email: 'foreign@example.com', orgId: 'org-b', role: 'ROLE_ADMIN', permissions: ['MANAGE_CLIENTS'] } },
    ];

    await Promise.all(profiles.map(({ id, data }) => setDoc(doc(db, `profiles/${id}`), data)));
    await Promise.all([
      setDoc(doc(db, 'organizations/org-a/clients/client-a'), { id: 'client-a', orgId: 'org-a', name: 'Cliente A', plans: [] }),
      setDoc(doc(db, 'organizations/org-a/clients/client-b'), { id: 'client-b', orgId: 'org-a', name: 'Cliente B', plans: [] }),
      setDoc(doc(db, 'organizations/org-a'), { id: 'org-a', name: 'Organização A' }),
      setDoc(doc(db, 'organizations/org-a/agent_office/config'), { floors: [] }),
      setDoc(doc(db, 'organizations/org-a/canvases/canvas-a'), { name: 'Canvas interno' }),
      setDoc(doc(db, 'organizations/org-a/chats/chat-a'), { members: ['staff-user', 'client-user'] }),
      setDoc(doc(db, 'organizations/org-a/roles/role-a'), { id: 'role-a', permissions: ['MANAGE_CLIENTS'] }),
      setDoc(doc(db, 'organizations/org-a/time_logs/log-a'), { userId: 'staff-user', hours: 8 }),
      setDoc(doc(db, 'organizations/org-a/users/internal-user'), { id: 'internal-user', name: 'Pessoa interna' }),
      setDoc(doc(db, 'organizations/org-a/supportRequests/request-a'), { clientId: 'client-a', status: 'aberto', message: 'Chamado' }),
      setDoc(doc(db, 'organizations/org-a/settings/preferences'), { checkoutTitle: 'Público', asaasApiKey: 'private-secret' }),
      setDoc(doc(db, 'organizations/org-a/offers/checkout-offer'), { name: 'Produto público', active: true, displayContext: 'CHECKOUT', price: 99, commissionValue: 20 }),
      setDoc(doc(db, 'organizations/org-a/assets/asset-a'), { name: 'Notebook confidencial', serialNumber: 'SERIAL-1', assignedToName: 'Pessoa interna' }),
      setDoc(doc(db, 'organizations/org-a/expenses/expense-a'), { amount: 100 }),
      setDoc(doc(db, 'organizations/org-a/orders/order-a'), { clientEmail: 'comprador@example.com', amount: 100 }),
      setDoc(doc(db, 'organizations/org-a/documents/document-a'), { employeeId: 'staff-user', document: 'privado' }),
      setDoc(doc(db, 'organizations/org-a/services/service-a'), { clientId: 'client-a' }),
      setDoc(doc(db, 'blog_posts/article-a'), { title: 'Artigo interno', status: 'published' }),
      setDoc(doc(db, 'proposals/proposal-a'), { orgId: 'org-a', status: 'sent', totalAmount: 100 }),
      setDoc(doc(db, 'calls/call-a'), {
        callerId: 'caller-user', calleeId: 'callee-user', status: 'calling', createdAt: Date.now(),
        callType: 'audio', offer: { type: 'offer', sdp: 'v=0' }, callerCandidates: [], calleeCandidates: [],
      }),
    ]);
  });
}

describe('Firestore security rules', () => {
  beforeAll(async () => {
    const rules = await readFile('firestore.rules', 'utf8');
    environment = await initializeTestEnvironment({
      projectId,
      firestore: { host: emulatorHost, port: Number(emulatorPort), rules },
    });
  });

  beforeEach(async () => {
    await environment.clearFirestore();
    await seedFirestore();
  });

  afterAll(async () => {
    await environment?.cleanup();
  });

  it('permits staff profile edits while disabling writes from legacy client accounts', async () => {
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    const clientDb = authenticatedDb('client-user', 'client@example.com');
    await assertSucceeds(updateDoc(doc(staffDb, 'profiles/staff-user'), { displayName: 'Nome atualizado' }));
    await assertFails(updateDoc(doc(staffDb, 'profiles/staff-user'), { arenaCredits: 999 }));
    await assertFails(updateDoc(doc(clientDb, 'profiles/client-user'), { displayName: 'Conta desativada' }));
  });

  it('keeps customer records accessible only to internal CRM users', async () => {
    const db = authenticatedDb('client-user', 'client@example.com');
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    await assertFails(getDoc(doc(db, 'organizations/org-a/clients/client-a')));
    await assertFails(getDocs(collection(db, 'organizations/org-a/clients')));
    await assertFails(updateDoc(doc(db, 'organizations/org-a/clients/client-a'), { plans: [{ id: 'plan-a' }] }));
    await assertSucceeds(getDocs(collection(staffDb, 'organizations/org-a/clients')));
    await assertSucceeds(updateDoc(doc(staffDb, 'organizations/org-a/clients/client-a'), { plans: [{ id: 'plan-a' }] }));
  });

  it('blocks legacy client accounts from organization and internal workspace data', async () => {
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    const foreignDb = authenticatedDb('foreign-staff', 'foreign@example.com');
    const clientDb = authenticatedDb('client-user', 'client@example.com');
    await assertSucceeds(getDocs(collection(staffDb, 'organizations/org-a/clients')));
    await assertFails(getDocs(collection(foreignDb, 'organizations/org-a/clients')));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a')));
    await assertFails(updateDoc(doc(clientDb, 'organizations/org-a'), { name: 'Conta cliente' }));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a/agent_office/config')));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a/canvases/canvas-a')));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a/chats/chat-a')));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a/roles/role-a')));
    await assertFails(getDocs(collection(clientDb, 'organizations/org-a/time_logs')));
    await assertFails(getDoc(doc(clientDb, 'organizations/org-a/users/internal-user')));
  });

  it('restricts support requests to internal staff', async () => {
    const db = authenticatedDb('client-user', 'client@example.com');
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    await assertFails(getDoc(doc(db, 'organizations/org-a/supportRequests/request-a')));
    await assertSucceeds(getDoc(doc(staffDb, 'organizations/org-a/supportRequests/request-a')));
    await assertFails(setDoc(doc(db, 'organizations/org-a/supportRequests/request-new'), {
      clientId: 'client-a', clientName: 'Cliente A', category: 'Dúvida', priority: 'media',
      message: 'Preciso de ajuda', status: 'aberto', origin: 'portal', createdAt: Timestamp.now(),
    }));
    await assertFails(setDoc(doc(db, 'organizations/org-a/supportRequests/request-forged'), {
      clientId: 'client-b', clientName: 'Cliente B', category: 'Dúvida', priority: 'media',
      message: 'Tentativa', status: 'aberto', origin: 'portal', createdAt: Timestamp.now(),
    }));
  });

  it('serves public checkout data through allowlisted API fields, not Firestore reads', async () => {
    const anonymousDb = environment.unauthenticatedContext().firestore();
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    await assertFails(getDoc(doc(anonymousDb, 'organizations/org-a/settings/preferences')));
    await assertFails(getDoc(doc(anonymousDb, 'organizations/org-a/offers/checkout-offer')));
    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/settings/preferences')));
    await assertSucceeds(getDoc(doc(staffDb, 'organizations/org-a/offers/checkout-offer')));
  });

  it('limits finance records to finance permission and keeps legacy HR data private', async () => {
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    const readOnlyDb = authenticatedDb('readonly-user', 'readonly@example.com');
    const financeDb = authenticatedDb('finance-user', 'finance@example.com');
    const anonymousDb = environment.unauthenticatedContext().firestore();

    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/expenses/expense-a')));
    await assertFails(getDoc(doc(readOnlyDb, 'organizations/org-a/orders/order-a')));
    await assertSucceeds(getDoc(doc(financeDb, 'organizations/org-a/expenses/expense-a')));
    await assertSucceeds(getDoc(doc(financeDb, 'organizations/org-a/orders/order-a')));
    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/documents/document-a')));
    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/services/service-a')));
    await assertFails(getDoc(doc(anonymousDb, 'organizations/org-a/assets/asset-a')));
    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/assets/asset-a')));
  });

  it('allows only the narrow public proposal view transition', async () => {
    const anonymousDb = environment.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonymousDb, 'proposals/proposal-a')));
    await assertSucceeds(updateDoc(doc(anonymousDb, 'proposals/proposal-a'), { status: 'viewed', viewedAt: Timestamp.now() }));
    await assertFails(updateDoc(doc(anonymousDb, 'proposals/proposal-a'), { approvedAt: Timestamp.now(), totalAmount: 1 }));
  });

  it('restricts WebRTC signaling to call participants', async () => {
    const callerDb = authenticatedDb('caller-user', 'caller@example.com');
    const calleeDb = authenticatedDb('callee-user', 'callee@example.com');
    const intruderDb = authenticatedDb('intruder-user', 'intruder@example.com');
    await assertSucceeds(updateDoc(doc(callerDb, 'calls/call-a'), { callerCandidates: ['candidate-1'] }));
    await assertSucceeds(updateDoc(doc(calleeDb, 'calls/call-a'), { status: 'answered', answer: { type: 'answer', sdp: 'v=0' } }));
    await assertFails(getDoc(doc(intruderDb, 'calls/call-a')));
  });

  it('keeps removed gamification collections inaccessible', async () => {
    const db = authenticatedDb('staff-user', 'staff@example.com');
    const clientDb = authenticatedDb('client-user', 'client@example.com');
    const anonymousDb = environment.unauthenticatedContext().firestore();
    await assertFails(getDocs(collection(db, 'tournaments')));
    await assertFails(getDocs(collection(db, 'matches')));
    await assertFails(getDocs(collection(db, 'organizations/org-a/hubShopItems')));
    await assertFails(getDoc(doc(db, 'organizations/org-a/portalChats/client-a')));
    await assertSucceeds(getDoc(doc(db, 'blog_posts/article-a')));
    await assertFails(getDoc(doc(clientDb, 'blog_posts/article-a')));
    await assertFails(getDoc(doc(anonymousDb, 'blog_posts/article-a')));
  });
});

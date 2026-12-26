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
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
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
      { id: 'legacy-map', data: { orgId: 'org-a', role: { id: 'ROLE_READONLY', name: 'Client Admin' }, permissions: ['MANAGE_CLIENTS'] } },
      { id: 'legacy-role-id', data: { orgId: 'org-a', roleId: 'CLIENT_ADMIN', permissions: ['MANAGE_CLIENTS'] } },
      { id: 'legacy-client-id', data: { orgId: 'org-a', role: 'ROLE_READONLY', clientId: 'client-a', permissions: ['MANAGE_CLIENTS'] } },
      { id: 'staff-user', data: { uid: 'staff-user', email: 'staff@example.com', orgId: 'org-a', role: 'ROLE_ADMIN', permissions: ['MANAGE_CLIENTS', 'MANAGE_SUPPORT'] } },
      { id: 'finance-user', data: { uid: 'finance-user', email: 'finance@example.com', orgId: 'org-a', role: 'ROLE_FINANCE', permissions: ['MANAGE_FINANCE'] } },
      { id: 'readonly-user', data: { uid: 'readonly-user', email: 'readonly@example.com', orgId: 'org-a', role: 'ROLE_READONLY', permissions: ['VIEW_DASHBOARD'] } },
      { id: 'wiki-editor', data: { uid: 'wiki-editor', email: 'wiki@example.com', orgId: 'org-a', role: 'ROLE_EDITOR', permissions: ['MANAGE_WIKI'] } },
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
  it('limits appearance profiles to their author and the expected fields', async () => {
    const path = 'appearanceProfiles/staff-user/profiles/office';
    const personal = doc(authenticatedDb('staff-user', 'staff@example.com'), path);
    const other = doc(authenticatedDb('foreign-staff', 'foreign@example.com'), path);
    const profile = { name: 'Office', style: '{}' };
    await assertSucceeds(setDoc(personal, profile));
    await assertSucceeds(getDoc(personal));
    await assertFails(getDoc(other));
    await assertFails(setDoc(other, profile));
    await assertFails(deleteDoc(other));
    await assertFails(updateDoc(personal, { role: 'admin' }));
    await assertFails(updateDoc(personal, { style: 'x'.repeat(1501) }));
    await assertSucceeds(deleteDoc(personal));
  });

  it('keeps enterprise records scoped to the verified owner and automation state server-only', async () => {
    const owner = authenticatedDb('owner', 'jfs102019@hotmail.com', { email_verified: true });
    const staff = authenticatedDb('staff-user', 'staff@example.com');
    for (const group of ['enterpriseAssets', 'enterpriseExperiments', 'enterpriseScenarios']) {
      const path = 'organizations/owner/'+group+'/record';
      await assertSucceeds(setDoc(doc(owner,path), {name:'teste'}));
      await assertFails(getDoc(doc(staff,path)));
      await assertFails(setDoc(doc(owner,'organizations/other/'+group+'/record'), {name:'teste'}));
    }
    for(const group of ['enterprisePulse','enterpriseAudit','enterpriseAutomations','enterpriseAutomationRuns']){
      await assertFails(setDoc(doc(owner,'organizations/owner/'+group+'/record'), {name:'teste'}));
    }
  });

  it('preserva apenas leitura autorizada do arquivo de indicações', async () => {
    const path = 'organizations/org-a/referrals/archived';
    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(),path), {status:'confirmed'});
    });
    const archived = doc(authenticatedDb('staff-user','staff@example.com'),path);
    await assertSucceeds(getDoc(archived));
    await assertFails(getDoc(doc(authenticatedDb('foreign-staff','foreign@example.com'),path)));
    await assertFails(updateDoc(archived,{status:'cancelled'}));
    await assertFails(deleteDoc(archived));
    await assertFails(setDoc(doc(authenticatedDb('staff-user','staff@example.com'),'organizations/org-a/referrals/new'),{status:'new'}));
  });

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

  it('keeps operations configuration, leases and budget state behind the server API for every client identity', async () => {
    const serverCollections = ['operationConnections', 'operationAgents', 'operationExecutions', 'operationUsage', 'operationEvents', 'operations'];
    await environment.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'profiles/operations-admin'), { orgId: 'org-a', permissions: ['MANAGE_SETTINGS'] });
      await Promise.all(serverCollections.map(name => setDoc(doc(db, `organizations/org-a/${name}/server-record`), {
        status: 'running', reservedCents: 100, leaseTokenHash: 'test-only-hash',
      })));
    });
    const clients = [
      authenticatedDb('owner', 'jfs102019@hotmail.com', { email_verified: true }),
      authenticatedDb('operations-admin', 'operations-admin@example.com'),
      authenticatedDb('staff-user', 'staff@example.com'),
      authenticatedDb('foreign-staff', 'foreign@example.com'),
      environment.unauthenticatedContext().firestore(),
    ];
    for (const client of clients) {
      for (const name of serverCollections) {
        const path = `organizations/org-a/${name}`;
        await Promise.all([
          assertFails(getDoc(doc(client, `${path}/server-record`))),
          assertFails(getDocs(collection(client, path))),
          assertFails(setDoc(doc(client, `${path}/forged`), { status: 'connected', reservedCents: 0 })),
        ]);
      }
    }
    const owner = clients[0];
    for (const name of serverCollections) {
      await assertFails(updateDoc(doc(owner, `organizations/org-a/${name}/server-record`), { reservedCents: 0 }));
      await assertFails(deleteDoc(doc(owner, `organizations/org-a/${name}/server-record`)));
    }
  });

  it('never exposes encrypted operations secrets or pairing hashes, including nested records and owner requests', async () => {
    const privatePaths = [
      'operationsSecrets/org-a_opencode-go', 'operationsGateways/org-a',
      'operationsSecrets/org-a_opencode-go/history/previous',
      'operationsGateways/org-a/tokens/previous',
      'organizations/org-a/operationExecutions/server-record/events/private',
    ];
    await environment.withSecurityRulesDisabled(async context => {
      await Promise.all(privatePaths.map(path => setDoc(doc(context.firestore(), path), { sealed: 'test-only-opaque-value' })));
    });
    const clients = [
      authenticatedDb('owner', 'jfs102019@hotmail.com', { email_verified: true }),
      authenticatedDb('staff-user', 'staff@example.com'),
      authenticatedDb('foreign-staff', 'foreign@example.com'),
      environment.unauthenticatedContext().firestore(),
    ];
    for (const client of clients) {
      for (const path of privatePaths) {
        await assertFails(getDoc(doc(client, path)));
        await assertFails(setDoc(doc(client, path), { sealed: 'forged' }));
      }
      await assertFails(getDocs(collection(client, 'operationsSecrets')));
      await assertFails(getDocs(collection(client, 'operationsGateways')));
    }
  });

  it('preserves owner access to staff history but rejects all new HR writes', async () => {
    const ownerDb = authenticatedDb('owner', 'jfs102019@hotmail.com');
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    await assertSucceeds(getDoc(doc(ownerDb, 'organizations/org-a/time_logs/log-a')));
    await assertFails(getDoc(doc(staffDb, 'organizations/org-a/time_logs/log-a')));
    for (const collectionName of ['time_logs', 'vacations', 'contract_templates', 'enps_results', 'compliance_tickets', 'documents', 'assets', 'team_invites']) {
      await assertFails(setDoc(doc(ownerDb, `organizations/org-a/${collectionName}/new`), { userId: 'owner' }));
    }
    await assertFails(setDoc(doc(ownerDb, 'convites/new'), { email: 'person@example.com' }));
  });

  it('permits staff profile edits while disabling writes from legacy client accounts', async () => {
    const staffDb = authenticatedDb('staff-user', 'staff@example.com');
    const clientDb = authenticatedDb('client-user', 'client@example.com');
    await assertSucceeds(updateDoc(doc(staffDb, 'profiles/staff-user'), { displayName: 'Nome atualizado' }));
    await assertFails(updateDoc(doc(staffDb, 'profiles/staff-user'), { email: 'other@example.com' }));
    await assertFails(updateDoc(doc(staffDb, 'profiles/staff-user'), { arenaCredits: 999 }));
    await assertFails(updateDoc(doc(clientDb, 'profiles/client-user'), { displayName: 'Conta desativada' }));
  });

  it('limits Wiki comment reactions to the active member and preserves comment content', async () => {
    const wikiDb = authenticatedDb('wiki-editor', 'wiki@example.com');
    const foreignDb = authenticatedDb('foreign-staff', 'foreign@example.com');
    const path = 'organizations/org-a/wikiArticles/article-a/comments/comment-a';
    const comment = doc(wikiDb, path);
    await assertSucceeds(setDoc(comment, { userId: 'wiki-editor', text: 'Comentário' }));
    await assertSucceeds(getDoc(comment));
    await assertFails(getDoc(doc(foreignDb, path)));
    await assertSucceeds(updateDoc(comment, { likedBy: ['wiki-editor'] }));
    await assertFails(updateDoc(comment, { likedBy: ['wiki-editor', 'foreign-staff'] }));
    await assertFails(updateDoc(comment, { text: 'Texto diferente', likedBy: [] }));
    await assertSucceeds(updateDoc(comment, { likedBy: [] }));
    await assertFails(deleteDoc(doc(foreignDb, path)));
    await assertSucceeds(deleteDoc(comment));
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

  it.each(['legacy-map', 'legacy-role-id', 'legacy-client-id'])(
    'denies historical customer role format %s access to internal records',
    async uid => {
      const clientDb = authenticatedDb(uid, `${uid}@example.com`);
      await assertFails(getDoc(doc(clientDb, 'organizations/org-a')));
      await assertFails(getDoc(doc(clientDb, 'organizations/org-a/clients/client-a')));
      await assertFails(updateDoc(doc(clientDb, `profiles/${uid}`), { displayName: 'Alterado' }));
    },
  );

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

  it('keeps a private ledger isolated and validates transfers in cents', async () => {
    const localDb = authenticatedDb('wallet-holder', 'wallet@example.com');
    const otherDb = authenticatedDb('another-user', 'another@example.com');
    const path = 'personalFinance/wallet-holder/entries/transfer-a';
    const transfer = {
      kind: 'transfer', description: 'Reserva', date: '2026-11-28', amountCents: 5000,
      status: 'paid', bankAccountId: 'checking', targetBankAccountId: 'savings',
    };

    await assertFails(setDoc(doc(localDb, path), { ...transfer, amountCents: 25.5 }));
    await assertFails(setDoc(doc(localDb, path), { ...transfer, targetBankAccountId: 'checking' }));
    await assertFails(setDoc(doc(localDb, path), { ...transfer, status: 'pending' }));
    await assertSucceeds(setDoc(doc(localDb, path), transfer));
    await assertSucceeds(getDoc(doc(localDb, path)));
    await assertFails(getDoc(doc(otherDb, path)));
    await assertFails(updateDoc(doc(otherDb, path), { amountCents: 1 }));
    await assertFails(updateDoc(doc(localDb, path), { kind: 'income' }));
  });

  it('persists optional wallet catalog selections without opening access or accepting malformed metadata', async () => {
    const uid = 'wallet-catalog-owner';
    const localDb = authenticatedDb(uid, 'catalog@example.com');
    const foreignDb = authenticatedDb('other-wallet-owner', 'other-catalog@example.com');
    const accountPath = `personalFinance/${uid}/accounts/catalog-account`;
    const cardPath = `personalFinance/${uid}/cards/catalog-card`;
    const accountData = {
      name: 'Conta principal', bank: 'Nubank', bankPreset: 'nubank', initialBalanceCents: 0,
      accountType: 'digital', archived: false, ledgerRevision: 0,
    };
    const cardData = {
      name: 'Meu cartão', bank: 'Nubank', bankPreset: 'nubank', brand: 'mastercard',
      lastDigits: '', bankAccountId: 'catalog-account', limitCents: 100000,
      closingDay: 10, dueDay: 17, archived: false,
    };
    // Older clients and persisted records need no migration.
    await assertSucceeds(setDoc(doc(localDb, accountPath), accountData));
    await assertSucceeds(setDoc(doc(localDb, cardPath), cardData));
    await assertSucceeds(updateDoc(doc(localDb, accountPath), { accountProductId: 'nubank-digital' }));
    await assertSucceeds(updateDoc(doc(localDb, cardPath), { cardModelId: 'nubank-ultravioleta' }));
    expect((await assertSucceeds(getDoc(doc(localDb, accountPath)))).data()?.accountProductId).toBe('nubank-digital');
    expect((await assertSucceeds(getDoc(doc(localDb, cardPath)))).data()?.cardModelId).toBe('nubank-ultravioleta');
    await assertFails(getDoc(doc(foreignDb, cardPath)));
    await assertFails(updateDoc(doc(foreignDb, accountPath), { accountProductId: 'nubank-digital' }));
    for (const invalid of ['INVALIDO', 'modelo com espaço', '../modelo', 'a'.repeat(81), null, 42]) {
      await assertFails(updateDoc(doc(localDb, accountPath), { accountProductId: invalid }));
      await assertFails(updateDoc(doc(localDb, cardPath), { cardModelId: invalid }));
    }
    await assertSucceeds(updateDoc(doc(localDb, accountPath), { accountProductId: '' }));
    await assertSucceeds(updateDoc(doc(localDb, cardPath), { cardModelId: '' }));
    expect((await assertSucceeds(getDoc(doc(localDb, cardPath)))).data()?.cardModelId).toBe('');
  });

  it('allows only the account owner to save a valid finance widget layout', async () => {
    const uid = 'widget-owner';
    const path = `personalFinance/${uid}/dashboardSettings/widgets`;
    const owner = doc(authenticatedDb(uid, 'widgets@example.com'), path);
    const other = doc(authenticatedDb('widget-other', 'other@example.com'), path);
    const layout = {
      order: ['balance', 'due', 'result', 'wallet', 'investments', 'spending'],
      hidden: ['wallet'],
      sizes: { balance: 'large', due: 'regular', result: 'compact', wallet: 'wide', investments: 'regular', spending: 'regular' },
    };
    await assertSucceeds(setDoc(owner, layout));
    expect((await assertSucceeds(getDoc(owner))).data()).toEqual(layout);
    await assertFails(getDoc(other));
    await assertFails(setDoc(other, layout));
    await assertFails(updateDoc(owner, { order: ['balance', 'balance', 'result', 'wallet', 'investments', 'spending'] }));
    await assertFails(updateDoc(owner, { 'sizes.wallet': 'unknown' }));
    await assertFails(updateDoc(owner, { hidden: ['unknown'] }));
  });

  it('requires an atomic invoice reopen when removing a payment and permits restoring it', async () => {
    const uid = 'payment-owner';
    const invoicePath = `personalFinance/${uid}/invoices/card-2026-11`;
    const paymentPath = `personalFinance/${uid}/entries/payment-card-2026-11`;
    const open = { cardId: 'card', month: '2026-11', dueDate: '2026-11-25', totalCents: 1000 };
    const paid = { ...open, paidDate: '2026-11-20', paymentAccountId: 'bank' };
    const payment = { kind: 'invoicePayment', description: 'Pagamento', date: '2026-11-20', amountCents: 1000, status: 'paid', bankAccountId: 'bank', cardId: 'card', invoiceMonth: '2026-11', invoiceDueDate: '2026-11-25' };
    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), invoicePath), paid);
      await setDoc(doc(context.firestore(), paymentPath), payment);
    });
    const localDb = authenticatedDb(uid, 'payment-owner@example.com');
    const deleted = { ...payment, deletedAt: '2026-11-30T12:00:00.000Z' };
    await assertFails(setDoc(doc(localDb, paymentPath), deleted));
    await assertFails(setDoc(doc(localDb, invoicePath), open));
    const undo = writeBatch(localDb);
    undo.set(doc(localDb, paymentPath), deleted); undo.set(doc(localDb, invoicePath), open);
    await assertSucceeds(undo.commit());
    await assertFails(setDoc(doc(localDb, invoicePath), paid));
    await assertFails(setDoc(doc(localDb, paymentPath), payment));
    const restore = writeBatch(localDb);
    restore.set(doc(localDb, paymentPath), payment); restore.set(doc(localDb, invoicePath), paid);
    await assertSucceeds(restore.commit());
    const foreignDb = authenticatedDb('outsider', 'outsider@example.com');
    await assertFails(updateDoc(doc(foreignDb, paymentPath), { deletedAt: deleted.deletedAt }));
  });

  it('limits shared expense creation to editors and approval to the owner', async () => {
    const spaceId = 'A1234567890123456789';
    const spacePath = `personalFinanceSpaces/${spaceId}`;
    const expensePath = `${spacePath}/expenses/expense-a`;
    const ownerDb = authenticatedDb('space-owner', 'sp-owner@example.com');
    const editorDb = authenticatedDb('space-editor', 'sp-editor@example.com');
    const viewerDb = authenticatedDb('space-viewer', 'sp-viewer@example.com');
    const strangerDb = authenticatedDb('space-stranger', 'stranger@example.com');

    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), spacePath), {
        ownerId: 'space-owner', memberIds: ['space-owner', 'space-editor', 'space-viewer'],
        memberRoles: { 'space-owner': 'owner', 'space-editor': 'editor', 'space-viewer': 'viewer' },
        kind: 'family', name: 'Casa', budgetCents: 30000, approvalThresholdCents: 10000,
        startsOn: '', endsOn: '', archived: false,
      });
    });

    const expense = {
      name: 'Mercado', date: '2026-11-28', category: 'Casa', amountCents: 12000,
      paidBy: 'space-editor', createdBy: 'space-editor', allocations: { 'space-editor': 12000 },
      split: 'none', status: 'pending', source: 'manual',
    };
    await assertFails(setDoc(doc(viewerDb, expensePath), { ...expense, createdBy: 'space-viewer' }));
    await assertFails(setDoc(doc(editorDb, expensePath), { ...expense, status: 'approved' }));
    await assertSucceeds(setDoc(doc(editorDb, expensePath), expense));
    await assertSucceeds(getDoc(doc(viewerDb, expensePath)));
    await assertFails(getDoc(doc(strangerDb, expensePath)));
    await assertFails(updateDoc(doc(editorDb, expensePath), { status: 'approved' }));
    await assertFails(updateDoc(doc(ownerDb, expensePath), { status: 'approved', amountCents: 500 }));
    await assertSucceeds(updateDoc(doc(ownerDb, expensePath), { status: 'approved' }));
    await assertFails(updateDoc(doc(ownerDb, expensePath), { status: 'rejected' }));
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

it('keeps approval decisions immutable and isolated from unauthorized members', async () => {
  const owner = authenticatedDb('owner','jfs102019@hotmail.com');
  const readonly = authenticatedDb('readonly-user','readonly@example.com');
  const ref = doc(owner,'organizations/org-a/operation_approvals/request');
  await assertSucceeds(setDoc(ref,{title:'Revisão',detail:'Conteúdo',status:'pending',createdAt:1}));
  await assertFails(getDoc(doc(readonly,'organizations/org-a/operation_approvals/request')));
  await assertFails(updateDoc(ref,{status:'approved',decidedBy:'someone-else',decidedAt:2,decisionNote:''}));
  await assertSucceeds(updateDoc(ref,{status:'approved',decidedBy:'owner',decidedAt:2,decisionNote:'OK'}));
  await assertFails(updateDoc(ref,{status:'rejected',decidedBy:'owner',decidedAt:3}));
  await assertFails(deleteDoc(ref));
});

  it('allows checking a missing chat before creation without exposing existing private threads', async () => {
    const staff = authenticatedDb('staff-user','staff@example.com');
    const foreign = authenticatedDb('foreign-staff','foreign@example.com');
    await assertSucceeds(getDoc(doc(staff,'organizations/org-a/chats/missing-agent-chat')));
    await assertFails(getDoc(doc(foreign,'organizations/org-a/chats/missing-agent-chat')));
    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(),'organizations/org-a/chats/private-thread'),{members:['someone-else']});
    });
    await assertFails(getDoc(doc(staff,'organizations/org-a/chats/private-thread')));
  });

  it('keeps journey events, channel configurations and publication leases server-owned', async () => {
    const owner=authenticatedDb('owner','jfs102019@hotmail.com');
    const publicDb=environment.unauthenticatedContext().firestore();
    for(const name of ['growth_events','growth_connections','growth_queue','growth_sites','growth_visitors']) {
      await assertFails(getDocs(collection(owner,'organizations/org-a/'+name)));
      await assertFails(setDoc(doc(owner,'organizations/org-a/'+name+'/injected'),{status:'paid'}));
      await assertFails(getDocs(collection(publicDb,'organizations/org-a/'+name)));
    }
    await assertFails(getDocs(collection(publicDb,'growthSiteDirectory')));
  });

});

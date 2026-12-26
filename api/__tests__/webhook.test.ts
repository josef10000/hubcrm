/**
 * ============================================================
 * TESTES UNITÁRIOS — Asaas Webhook Handler
 * ============================================================
 * Testam: autenticação por token, idempotência, roteamento de
 * eventos, atualização de status e anti-spam de e-mails.
 *
 * O módulo webhook.ts importa `db` de '../../_utils/firebase.js'.
 * Mockamos esse módulo para interceptar runTransaction e 
 * collectionGroup corretamente.
 * ============================================================
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Mocks ────────────────────────────────────────────────────

// Mock do emailService
vi.mock('../../src/services/emailService.js', () => ({
  sendPagamentoRecebidoEmail: vi.fn().mockResolvedValue(true),
  sendBoasVindasSubscriptionEmail: vi.fn().mockResolvedValue(true),
  sendFaturaEmitidaEmail: vi.fn().mockResolvedValue(true),
  sendFaturaVencimentoEmail: vi.fn().mockResolvedValue(true),
}));

// Mock do emailLogger
vi.mock('../_utils/emailLogger.js', () => ({
  logEmailHistory: vi.fn().mockResolvedValue(true),
}));

// ── Firestore state ──────────────────────────────────────────
// Variables that tests can configure BEFORE calling handler
let transactionImpl: ((fn: Function) => Promise<any>) | null = null;
let collectionGroupResult: any = null;
let webhookEventsStore: Record<string, Record<string, unknown>> = {};

vi.mock('../_utils/firebase.js', () => {
  const createDocRef = (id: string) => {
    const docRef = {
      id,
      set: vi.fn().mockResolvedValue(true),
      update: vi.fn().mockResolvedValue(true),
      collection: (subName: string) => ({
        doc: (subId?: string) => createDocRef(subId || 'mock-sub-id'),
        add: vi.fn().mockResolvedValue({ id: 'mock-sub-id' }),
      }),
    };
    return docRef;
  };

  return {
    admin: {
      firestore: {
        FieldValue: {
          arrayUnion: vi.fn((val) => [val]),
        },
      },
    },
    db: {
      runTransaction: (fn: Function) => {
        if (transactionImpl) return transactionImpl(fn);
        const writes: Promise<unknown>[]=[]; const t = {
          get: ({id}: {id: string}) => Promise.resolve({ get:(key:string)=>webhookEventsStore[id]?.[key], data: () => webhookEventsStore[id] }),
          set: ({id}: {id: string}, data: Record<string, unknown>) => { webhookEventsStore[id] = data; },
          update: (ref: {id: string;update?:(data:unknown)=>Promise<unknown>}, data: Record<string, unknown>) => {
            const {id}=ref; if(!id&&ref.update)writes.push(ref.update(data));
            webhookEventsStore[id] = { ...webhookEventsStore[id], ...data };
          },
        };
        return Promise.resolve(fn(t)).then(async result=>{await Promise.all(writes);return result;});
      },
      collectionGroup: () => collectionGroupResult,
      collection: (name: string) => ({
        doc: (id: string) => createDocRef(id),
      }),
    },
  };
});

// ── Import do handler (depois dos mocks) ─────────────────────
import handler from '../_logic/asaas/webhook';
import {
  sendPagamentoRecebidoEmail,
} from '../../src/services/emailService';

// ── Helpers ──────────────────────────────────────────────────
function createReq(overrides: any = {}) {
  return {
    method: 'POST',
    headers: { 'asaas-access-token': 'test-token-123' },
    body: {},
    ...overrides,
  } as any;
}

function createRes() {
  const res: any = {
    statusCode: 200,
    body: null,
    status: vi.fn().mockImplementation((code: number) => {
      res.statusCode = code;
      return res;
    }),
    json: vi.fn().mockImplementation((data: any) => {
      res.body = data;
      return res;
    }),
    end: vi.fn(),
  };
  return res;
}

function createMockDocRef(data: Record<string, any> = {}) {
  return {
    id: 'mock-doc-id',
    ref: {
      update: vi.fn().mockResolvedValue(true),
      parent: { parent: { id: 'org-123' } },
    },
    data: () => ({ ...data }),
    exists: true,
  };
}

function createClientQueryResult(docs: any[]) {
  return {
    where: vi.fn().mockReturnValue({
      limit: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue({
          empty: docs.length === 0,
          docs,
        }),
      }),
    }),
  };
}

// ── Testes ────────────────────────────────────────────────────
describe('Asaas Webhook Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ASAAS_WEBHOOK_TOKEN = 'test-token-123';
    transactionImpl = null;
    collectionGroupResult = null;
    webhookEventsStore = {};
  });

  // ──────── Autenticação ────────
  describe('Autenticação por Token', () => {
    it('deve rejeitar requisições que NÃO sejam POST', async () => {
      const req = createReq({ method: 'GET' });
      const res = createRes();
      await handler(req, res);
      expect(res.statusCode).toBe(405);
    });

    it('deve retornar 500 se ASAAS_WEBHOOK_TOKEN não estiver configurado', async () => {
      delete process.env.ASAAS_WEBHOOK_TOKEN;
      const req = createReq();
      const res = createRes();
      await handler(req, res);
      expect(res.statusCode).toBe(500);
      expect(res.body.error).toContain('not configured');
    });

    it('deve retornar 401 se o token for inválido', async () => {
      const req = createReq({ headers: { 'asaas-access-token': 'wrong-token' } });
      const res = createRes();
      await handler(req, res);
      expect(res.statusCode).toBe(401);
    });

    it('deve rejeitar token configurado vazio mesmo entre aspas', async () => {
      process.env.ASAAS_WEBHOOK_TOKEN = '" "';
      const res = createRes();
      await handler(createReq({ headers: {} }), res);
      expect(res.statusCode).toBe(500);
    });

    it.each(['{', { event: 'PAYMENT_RECEIVED', id: 'outro/documento' }, { event: [] }])(
      'deve rejeitar payload inválido sem reservar um evento (%j)',
      async body => {
        const res = createRes();
        await handler(createReq({ body }), res);
        expect(res.statusCode).toBe(400);
        expect(webhookEventsStore).toEqual({});
      },
    );

    it('deve aceitar o token correto e retornar 200', async () => {
      const req = createReq({ body: { event: 'UNKNOWN_EVENT', id: 'evt-1' } });
      const res = createRes();
      await handler(req, res);
      expect(res.statusCode).toBe(200);
    });

    it('deve limpar aspas e espaços ao comparar tokens', async () => {
      process.env.ASAAS_WEBHOOK_TOKEN = '"test-token-123"';
      const req = createReq({
        headers: { 'asaas-access-token': ' test-token-123 ' },
        body: { event: 'TEST', id: 'e1' },
      });
      const res = createRes();
      await handler(req, res);
      expect(res.statusCode).toBe(200);
    });
  });

  // ──────── Idempotência ────────
  describe('Idempotência (Anti-Duplicidade)', () => {
    it.each([
      ['concluído', () => ({ status: 'completed' }), 200, { received: true, duplicate: true }],
      ['concluído no formato anterior', () => ({ processedAt: '2026-11-28T12:00:00.000Z' }), 200, { received: true, duplicate: true }],
      ['em processamento com bloqueio ativo', () => ({ status: 'processing', startedAtMs: Date.now() }), 503, { error: 'Event is being processed' }],
    ] as const)('não processa novamente um evento %s', async (_status, storedEvent, statusCode, response) => {
      const reserveEvent = vi.fn();
      const client = createMockDocRef({ email: 'test@example.com' });
      collectionGroupResult = createClientQueryResult([client]);
      transactionImpl = async (fn: Function) => fn({
        get: vi.fn().mockResolvedValue({ exists: true, data: storedEvent }),
        set: reserveEvent,
      });

      const req = createReq({
        body: {
          event: 'PAYMENT_RECEIVED',
          id: 'evt-duplicate',
          payment: { customer: 'cus-1', id: 'pay-1', value: 25 },
        },
      });
      const res = createRes();
      await handler(req, res);

      expect(res.statusCode).toBe(statusCode);
      expect(res.body).toEqual(response);
      expect(reserveEvent).not.toHaveBeenCalled();
      expect(collectionGroupResult.where).not.toHaveBeenCalled();
      expect(client.ref.update).not.toHaveBeenCalled();
      expect(sendPagamentoRecebidoEmail).not.toHaveBeenCalled();
    });

    it.each([
      ['bloqueio expirado', () => ({ status: 'processing', startedAtMs: Date.now() - 6 * 60 * 1000 })],
      ['falha anterior', () => ({ status: 'failed' })],
    ] as const)('permite retomar um evento com %s', async (_status, storedEvent) => {
      webhookEventsStore['evt-retry'] = storedEvent();

      const res = createRes();
      await handler(createReq({ body: { event: 'CUSTOMER_CREATED', id: 'evt-retry' } }), res);

      expect(res.statusCode).toBe(200);
      expect(res.body.duplicate).toBeUndefined();
      expect(webhookEventsStore['evt-retry']).toMatchObject({ status: 'completed', event: 'CUSTOMER_CREATED' });
    });

    it('marca falha de processamento e completa o evento ao receber nova tentativa', async () => {
      const req = createReq({ body: { event: 'PAYMENT_RECEIVED', id: 'evt-failure', payment: { customer: 'cus-1', id: 'pay-1' } } });
      const client = createMockDocRef({ email: 'test@example.com' });
      client.ref.update.mockRejectedValueOnce(new Error('Firestore temporarily unavailable'));
      collectionGroupResult = createClientQueryResult([client]);

      const initialResponse = createRes();
      await handler(req, initialResponse);
      expect(initialResponse.statusCode).toBe(500);
      expect(webhookEventsStore['evt-failure'].status).toBe('failed');

      const retryResponse = createRes();
      await handler(req, retryResponse);
      expect(retryResponse.statusCode).toBe(200);
      expect(webhookEventsStore['evt-failure'].status).toBe('completed');
    });

    it('não permite que o trabalhador original conclua uma reserva assumida por outro', async () => {
      const client = createMockDocRef({ email: 'test@example.com' });
      client.ref.update.mockImplementationOnce(async () => {
        webhookEventsStore['evt-reassigned'] = { status: 'processing', leaseToken: 'replacement' };
      });
      collectionGroupResult = createClientQueryResult([client]);
      const res = createRes();
      await handler(createReq({ body: {
        event: 'SUBSCRIPTION_DELETED', id: 'evt-reassigned', subscription: { customer: 'cus-1' },
      } }), res);

      expect(res.statusCode).toBe(500);
      expect(webhookEventsStore['evt-reassigned']).toEqual({ status: 'processing', leaseToken: 'replacement' });
    });

    it('deve processar um event ID novo', async () => {
      const docRef = createMockDocRef({ email: 'test@example.com' });
      const req = createReq({
        body: { event: 'CUSTOMER_CREATED', id: 'evt-new', customer: { id: 'cus-1' } },
      });
      const res = createRes();

      // Return the client on first lookup — avoids retry delay timeout
      collectionGroupResult = createClientQueryResult([docRef]);

      await handler(req, res);

      expect(res.statusCode).toBe(200);
      expect(res.body.duplicate).toBeUndefined();
    });
  });

  // ──────── Eventos de Pagamento ────────
  describe('Eventos de Pagamento (PAYMENT_*)', () => {

    function setupPaymentTest(clientData: Record<string, any> = {}) {
      const docRef = createMockDocRef({
        email: 'test@client.com',
        name: 'Test Client',
        sentEvents: [],
        ...clientData,
      });

      collectionGroupResult = createClientQueryResult([docRef]);

      return docRef;
    }

    it('deve atualizar status para RECEIVED/Ativo em PAYMENT_RECEIVED', async () => {
      const docRef = setupPaymentTest();
      const req = createReq({
        body: {
          event: 'PAYMENT_RECEIVED',
          id: 'evt-pr-1',
          payment: { customer: 'cus-1', id: 'pay-1', value: 897 },
        },
      });
      const res = createRes();
      await handler(req, res);

      expect(docRef.ref.update).toHaveBeenCalledWith(
        expect.objectContaining({ paymentStatus: 'RECEIVED', status: 'Ativo' })
      );
      expect(res.statusCode).toBe(200);
    });

    it('deve atualizar status para OVERDUE/Inadimplente em PAYMENT_OVERDUE', async () => {
      const docRef = setupPaymentTest();
      const req = createReq({
        body: {
          event: 'PAYMENT_OVERDUE',
          id: 'evt-po-1',
          payment: { customer: 'cus-1', id: 'pay-2', value: 897 },
        },
      });
      const res = createRes();
      await handler(req, res);

      expect(docRef.ref.update).toHaveBeenCalledWith(
        expect.objectContaining({ paymentStatus: 'OVERDUE', status: 'Inadimplente' })
      );
    });

    it('deve chamar e-mail de pagamento recebido', async () => {
      setupPaymentTest();
      const req = createReq({
        body: {
          event: 'PAYMENT_RECEIVED',
          id: 'evt-email-1',
          payment: { customer: 'cus-1', id: 'pay-3', value: 500, paymentDate: '2026-04-11' },
        },
      });
      const res = createRes();
      await handler(req, res);

      expect(sendPagamentoRecebidoEmail).toHaveBeenCalled();
    });
  });

  // ──────── Eventos de Assinatura ────────
  describe('Eventos de Assinatura (SUBSCRIPTION_*)', () => {
    it('deve definir status como Cancelado em SUBSCRIPTION_DELETED', async () => {
      const docRef = createMockDocRef({ email: 'sub@test.com' });

      collectionGroupResult = createClientQueryResult([docRef]);

      const req = createReq({
        body: {
          event: 'SUBSCRIPTION_DELETED',
          id: 'evt-sd-1',
          subscription: { customer: 'cus-sub' },
        },
      });
      const res = createRes();
      await handler(req, res);

      expect(docRef.ref.update).toHaveBeenCalledWith({ status: 'Cancelado' });
    });
  });
});

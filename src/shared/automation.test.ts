import { describe, expect, it } from 'vitest';
import { flowSchema, isPaidEvent, dailyEvent, nextState, type Run } from './automation';
const flow = {
  id: 'c7292cd6-209d-45fc-922d-cc87b21f1746',
  name: 'Teste',
  trigger: 'manual',
  enabled: true,
  revision: 0,
  steps: [
    { kind: 'approval', text: 'Prosseguir?', agentId: '' },
    { kind: 'wait', text: '2', agentId: '' },
  ],
} as const;
describe('motor de automação', () => {
  it('limita prazos e exige agente explícito', () => {
    expect(flowSchema.safeParse(flow).success).toBe(true);
    for (const kind of ['wait', 'agent'])
      expect(flowSchema.safeParse({ ...flow, steps: [{ kind, text: '91', agentId: '' }] }).success).toBe(false);
  });
  it('respeita virada do dia em São Paulo', () => {
    expect(dailyEvent(Date.parse('2026-12-02T02:59:59Z'))).toBe('2026-12-01');
    expect(dailyEvent(Date.parse('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });
  it('filtra pagamentos', () => {
    expect(isPaidEvent('orders', 'paid')).toBe(true);
    expect(isPaidEvent('orders', 'pending')).toBe(false);
    expect(isPaidEvent('ecommerce_orders', 'delivered')).toBe(true);
    expect(isPaidEvent('ecommerce_orders', 'returned')).toBe(false);
  });
  it('mantém a ordem sem reagendar o último passo', () => {
    const run: Run = {
      id: 'id',
      flow: flowSchema.parse(flow),
      event: 'manual',
      status: 'approval',
      index: 0,
      createdAt: 1,
      nextAt: 0,
      attempts: 1,
      error: '',
      log: [],
    };
    const approved = nextState(run, 2, 'Aprovado');
    expect(approved).toMatchObject({ index: 1, nextAt: 2, status: 'running' });
    expect(nextState(approved, 3, 'Prazo')).toMatchObject({
      index: 2,
      nextAt: 0,
      status: 'completed',
      log: ['Aprovado', 'Prazo'],
    });
  });
});

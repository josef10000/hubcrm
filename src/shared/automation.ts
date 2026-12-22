import { z } from 'zod';

export const triggers = {
  manual: 'Manual',
  daily: 'Todo dia',
  orders: 'Pagamento digital',
  ecommerce_orders: 'Pagamento físico',
};
export const actions = {
  task: 'Criar tarefa no Meu Espaço',
  alert: 'Enviar alerta interno',
  wait: 'Aguardar dias',
  approval: 'Pedir aprovação',
  agent: 'Delegar a agente',
  webhook: 'Solicitar webhook',
  finance: 'Solicitar lançamento financeiro',
  inventory: 'Solicitar ajuste de estoque',
};
export const statuses = {
  running: 'Em andamento',
  waiting: 'Aguardando prazo',
  approval: 'Aprovação necessária',
  agent: 'Na fila de Operações',
  completed: 'Concluída',
  failed: 'Falha',
  cancelled: 'Cancelada',
};
export type Trigger = keyof typeof triggers;
export type Step = { kind: keyof typeof actions; text: string; agentId: string; branch?: 'above' | 'below' };
export type Flow = {
  id: string;
  name: string;
  trigger: Trigger;
  thresholdCents?: number;
  enabled: boolean;
  steps: Step[];
  revision: number;
};
export type Run = {
  id: string;
  flow: Flow;
  event: string;
  status: keyof typeof statuses;
  index: number;
  createdAt: number;
  nextAt: number;
  attempts: number;
  error: string;
  log: string[];
};
export const flowSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(96),
    enabled: z.boolean(),
    revision: z.number().int().min(0),
    trigger: z.enum(['manual', 'daily', 'orders', 'ecommerce_orders']),
    thresholdCents: z.number().int().min(1).max(100000000000).optional(),
    steps: z
      .array(
        z
          .object({
            kind: z.enum(['task', 'alert', 'wait', 'approval', 'agent', 'finance', 'inventory', 'webhook']),
            branch: z.enum(['above', 'below']).optional(),
            text: z.string().trim().min(1).max(400),
            agentId: z.string().regex(/^[a-zA-Z0-9_-]{0,80}$/),
          })
          .refine((s) =>
            s.kind === 'wait' ? /^(?:[1-9]|[1-8][0-9]|90)$/.test(s.text) : s.kind !== 'agent' || !!s.agentId,
          ),
      )
      .min(1)
      .max(10),
  })
  .refine(
    (flow) =>
      flow.thresholdCents === undefined
        ? flow.steps.every((step) => !step.branch)
        : (flow.trigger === 'orders' || flow.trigger === 'ecommerce_orders') &&
          flow.steps.some((s) => s.branch) &&
          ['above', 'below'].every((side) => flow.steps.some((s) => !s.branch || s.branch === side)),
    'A condição precisa de pagamento, uma etapa condicional e pelo menos uma ação em cada caminho.',
  );

export function isRequest(kind: Step['kind']) {
  return ['finance', 'inventory', 'webhook'].includes(kind);
}
export function selectPath(flow: Flow, paidCents?: number) {
  if (flow.thresholdCents === undefined) return { branch: 'all', steps: flow.steps };
  if (paidCents === undefined || !Number.isSafeInteger(paidCents) || paidCents < 0) return null;
  const branch = paidCents >= flow.thresholdCents ? 'above' : 'below';
  return { branch, steps: flow.steps.filter((step) => !step.branch || step.branch === branch) };
}
export function rehearse(flow: Flow, paidCents: number, approved: boolean, failure: number) {
  const path = selectPath(flow, paidCents);
  let days = 0;
  const rows: { index: number; days: number; text: string; state: string }[] = [];
  for (const [i, step] of flow.steps.entries()) {
    if (!path?.steps.includes(step)) continue;
    if (step.kind === 'wait') days += Number(step.text);
    const gate = step.kind === 'approval' || isRequest(step.kind);
    const state =
      i === failure
        ? 'Falha simulada · revisar e tentar novamente'
        : gate && !approved
          ? 'Interrompida na aprovação'
          : isRequest(step.kind)
            ? 'Pedido para revisão humana'
            : step.kind === 'agent'
              ? 'Depende da fila de agentes'
              : actions[step.kind];
    rows.push({ index: i, days, state, text: step.text.replaceAll('{{evento}}', 'ensaio-16') });
    if (i === failure || (gate && !approved)) break;
  }
  return rows;
}

export function nextState(run: Run, now: number, detail: string) {
  const index = run.index + 1;
  return {
    ...run,
    index,
    log: [...run.log, detail].slice(-30),
    error: '',
    nextAt: index === run.flow.steps.length ? 0 : now,
    status: index === run.flow.steps.length ? ('completed' as const) : ('running' as const),
  };
}
export function dailyEvent(now: number) {
  return new Date(now - 10800000).toISOString().slice(0, 10);
}
export function isPaidEvent(source: Trigger, status: string) {
  return source === 'orders'
    ? status === 'paid'
    : source === 'ecommerce_orders' && ['paid', 'picking', 'shipped', 'delivered'].includes(status);
}

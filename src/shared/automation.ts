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
export type Step = { kind: keyof typeof actions; text: string; agentId: string };
export type Flow = {
  id: string;
  name: string;
  trigger: Trigger;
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
export const flowSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(96),
  enabled: z.boolean(),
  revision: z.number().int().min(0),
  trigger: z.enum(['manual', 'daily', 'orders', 'ecommerce_orders']),
  steps: z
    .array(
      z
        .object({
          kind: z.enum(['task', 'alert', 'wait', 'approval', 'agent']),
          text: z.string().trim().min(1).max(400),
          agentId: z.string().regex(/^[a-zA-Z0-9_-]{0,80}$/),
        })
        .refine((s) =>
          s.kind === 'wait' ? /^(?:[1-9]|[1-8][0-9]|90)$/.test(s.text) : s.kind !== 'agent' || !!s.agentId,
        ),
    )
    .min(1)
    .max(10),
});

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

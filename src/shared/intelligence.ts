export type PeriodKey = 'today' | 'daily' | 'weekly' | 'monthly';
export const periods = {
  today: 'Hoje',
  daily: 'Ontem',
  weekly: 'Últimos 7 dias completos',
  monthly: 'Mês anterior',
};
export type Signal = {
  title: string;
  evidence: string;
  action: string;
  link: string;
  priority: 'attention' | 'good' | 'info';
};
export type Activity = {
  productId?: string;
  id: string;
  at: number;
  dateKind?: string;
  title: string;
  module: string;
  product: string;
  agent: string;
  link: string;
  status: string;
  niche: string;
};
export type SalesPoint = {
  at: number;
  cents: number;
  status: string;
  product: string;
  channel: string;
  origin: string;
};
export type TrafficPoint = { day: string; steps: Record<string, number | undefined>; publicationId?: string };
export type Delivery = 'chat' | 'telegram' | 'whatsapp';
export type PulsePreferences = { periods: Exclude<PeriodKey, 'today'>[]; channels: Delivery[] };
export type PulseConfig = PulsePreferences & {
  ready: Delivery[];
  history: { at: number; summary: string; deliveries: Record<string, string> }[];
};
export type Intelligence = {
  from: string;
  to: string;
  partial: string[];
  summary: string;
  signals: Signal[];
  activity: Activity[];
  agents: { id: string; name: string }[];
  metrics: ReturnType<typeof summarize>;
  daily?: ReturnType<typeof import('./commercialTrends.js').trendDays>;
  previousMetrics?: ReturnType<typeof summarize>;
  readAt: number;
};
export const brDay = (at: number) => new Date(at - 10800000).toISOString().slice(0, 10);
export function windowFor(key: PeriodKey, now: number) {
  const today = brDay(now);
  const midnight = Date.parse(today + 'T00:00:00-03:00');
  const end =
    key === 'today'
      ? now
      : key === 'monthly'
        ? Date.parse(today.slice(0, 7) + '-01T00:00:00-03:00') - 1
        : midnight - 1;
  const to = brDay(end);
  const start =
    key === 'today'
      ? midnight
      : key === 'monthly'
        ? Date.parse(to.slice(0, 7) + '-01T00:00:00-03:00')
        : midnight - (key === 'weekly' ? 7 : 1) * 86400000;
  const previous =
    key === 'monthly'
      ? Date.parse(brDay(start - 1).slice(0, 7) + '-01T00:00:00-03:00')
      : start - (key === 'weekly' ? 7 : 1) * 86400000;
  return { start, end, from: brDay(start), to, previous: brDay(previous) };
}
export function summarize(sales: SalesPoint[], traffic: TrafficPoint[]) {
  const valid = sales.filter((s) => s.cents > 0);
  const total = (kind: string) => traffic.reduce((sum, row) => sum + (Number(row.steps?.[kind]) || 0), 0);
  return {
    orders: valid.length,
    cents: valid.reduce((sum, s) => sum + s.cents, 0),
    digital: valid.filter((s) => s.origin === 'Digital').length,
    refunds: sales.filter((s) => ['refunded', 'chargeback', 'returned'].includes(s.status)).length,
    untagged: valid.filter((s) => s.channel === 'Sem origem').length,
    sessions: total('session_started'),
    checkouts: total('checkout_started'),
  };
}
export const currency = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export function analyze(
  current: ReturnType<typeof summarize>,
  before: ReturnType<typeof summarize>,
  failures: number,
  compare: boolean,
) {
  const signals: Signal[] = [];
  const add = (
    title: string,
    evidence: string,
    action: string,
    link: string,
    priority: Signal['priority'] = 'attention',
  ) => signals.push({ title, evidence, action, link, priority });
  if (current.checkouts >= 5 && !current.digital)
    add(
      'Checkout sem venda digital registrada',
      current.checkouts + ' inícios rastreados. O pagamento pode ter ocorrido fora da janela.',
      'Verificar funil e integração de pagamentos',
      '/growth',
    );
  if (failures)
    add(
      'Execuções com falha',
      failures + ' falhas entre as atividades recentes.',
      'Revisar histórico e conexão',
      '/operations',
    );
  if (current.refunds)
    add(
      'Devoluções ou estornos',
      current.refunds + ' pedidos afetados na janela de pagamento.',
      'Revisar motivos e margem',
      '/business?tab=vendas',
    );
  if (current.untagged)
    add(
      'Origem incompleta',
      current.untagged + ' de ' + current.orders + ' vendas sem canal identificado.',
      'Conferir UTMs e canais',
      '/growth',
    );
  if (compare && before.cents > 0 && Math.abs(current.cents - before.cents) >= before.cents * 0.1) {
    const up = current.cents > before.cents;
    add(
      up ? 'Receita em alta' : 'Receita em queda',
      currency(current.cents) +
        ' frente a ' +
        currency(before.cents) +
        ' no período anterior. Diferença de ' +
        currency(current.cents - before.cents) +
        '.',
      'Comparar produtos e canais',
      '/business?tab=vendas',
      up ? 'good' : 'attention',
    );
  }
  if (
    compare &&
    current.sessions >= 30 &&
    before.sessions >= 30 &&
    current.digital / current.sessions < (before.digital / before.sessions) * 0.8
  )
    add(
      'Menos pedidos digitais por sessão',
      'Relação caiu mais de 20% entre períodos. São totais agregados, sem atribuição individual.',
      'Revisar o caminho dos visitantes',
      '/growth',
    );
  if (!signals.length)
    add(
      current.orders ? 'Sem alerta pelas regras atuais' : 'Amostra insuficiente',
      'As regras consideram vendas, origem, estornos, checkout e execução.',
      'Consultar a cobertura dos dados',
      '/business?tab=saude',
      'info',
    );
  return signals;
}

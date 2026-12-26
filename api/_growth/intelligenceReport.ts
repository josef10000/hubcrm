import {trendDays,opportunities} from '../../src/shared/commercialTrends.js';
import { Timestamp } from 'firebase-admin/firestore';
import { orgRef, readAgents } from '../_operations/store.js';
import { expiringCache } from '../_utils/expiringCache.js';
import { business } from './business.js';
import { readD1Daily, d1FromDay } from './d1Journey.js';
import { period } from './report.js';
import {
  summarize,
  windowFor,
  analyze,
  currency,
  type Activity,
  type Intelligence,
  type TrafficPoint,
  type PeriodKey,
} from '../../src/shared/intelligence.js';

const cache = expiringCache<Intelligence>(90000, 12);
export function intelligenceRange(org: string, from: string, to: string) {
  const start = Date.parse(from + 'T00:00:00-03:00');
  const end = Date.parse(to + 'T23:59:59.999-03:00');
  const previous = start - (end - start + 1);
  return cache.get(JSON.stringify([org, 'range', from, to]), () =>
    load(org, 'daily', { from, to, start, end, previous: new Date(previous - 10800000).toISOString().slice(0, 10) }),
  );
}
export function intelligence(org: string, key: PeriodKey, now = Date.now()) {
  const range = windowFor(key, now);
  return cache.get(JSON.stringify([org, key, range.to]), () => load(org, key, range));
}
const sources = [
  ['ecommerce_movements', 'createdAt', 'Estoque', '/ecommerce?tab=inventory'],
  ['wikiArticles', 'updatedAt', 'Conhecimento', '/wiki'],
  ['clients', 'createdAt', 'Clientes', '/projects'],
  ['operation_approvals', 'decidedAt', 'Aprovações', '/operation-desk'],
  ['launch_plans', 'updatedAt', 'Lançamentos', '/operation-desk'],
  ['operationEvents', 'atMs', 'Auditoria', '/operations'],
  ['operationExecutions', 'updatedAtMs', 'Agentes', '/operations'],
  ['ideas', 'createdAt', 'Ideias', '/ideas-studio'],
  ['offers', 'createdAt', 'Produtos', '/products'],
  ['ecommerce_products', 'updatedAt', 'Catálogo', '/ecommerce'],
  ['growth_queue', 'createdAt', 'Publicações', '/growth'],
  ['enterpriseAutomationRuns', 'createdAt', 'Automações', '/business?tab=automacoes'],
  ['enterpriseAssets', 'updatedAt', 'Biblioteca', '/business?tab=biblioteca'],
  ['enterpriseExperiments', 'updatedAt', 'Experimentos', '/business?tab=experimentos'],
  ['enterpriseAudit', 'at', 'Decisões', '/business?tab=pulse'],
] as const;

async function load(org: string, key: PeriodKey, range: ReturnType<typeof windowFor>): Promise<Intelligence> {
  const root = orgRef(org);
  const { from, to, start, end } = range;
  const first = key === 'today' ? from : range.previous;
  const partial: string[] = [];
  const cut = d1FromDay();
  const legacy = root.collection('growth_daily').where('day', '>=', first).where('day', '<=', to);
  const [report, agents, legacyDays, d1, events] = await Promise.all([
    business(org, first, to),
    readAgents(org),
    cut && first >= cut
      ? null
      : (cut ? legacy.where('day', '<', cut) : legacy)
          .limit(1501)
          .get()
          .catch(() => {
            partial.push('Tráfego Firestore indisponível');
            return null;
          }),
    readD1Daily(org, period(first, to)).catch(() => {
      partial.push('Tráfego D1 indisponível');
      return [];
    }),
    Promise.all(
      sources.map(async ([name, field, module, link]) => {
        const stamp = (ms: number) => (name === 'ideas' || name === 'clients' ? Timestamp.fromMillis(ms) : ms);
        const result = await root
          .collection(name)
          .where(field, '>=', stamp(start))
          .where(field, '<=', stamp(end))
          .orderBy(field, 'desc')
          .limit(101)
          .get()
          .catch(() => null);
        if (!result) {
          partial.push(module + ' indisponível');
          return [];
        }
        if (result.size > 100) partial.push(module + ' · 100 mais recentes');
        return result.docs.slice(0, 100).filter(doc => {
          if (name !== 'wikiArticles') return true;
          const { allowedRoles, allowedUserIds } = doc.data();
          return !allowedRoles?.length && !allowedUserIds?.length;
        }).map((doc): Activity => {
          const row = doc.data();
          const text = (x: unknown) => (typeof x === 'string' ? x.slice(0, 140) : '');
          return {
            id: name + '/' + doc.id,
            at: Number(row[field]?.toMillis?.() ?? row[field]),
            dateKind: field === 'createdAt' ? 'Criação registrada' : field === 'updatedAt' || field === 'updatedAtMs' ? 'Última atualização' : 'Evento registrado',
            module,
            link: name === 'wikiArticles' ? link+'?article='+encodeURIComponent(doc.id) : link,
            title: text(row.title || row.name || row.sku || row.action || row.flow?.name || row.platform) || module,
            agent: text(row.agentId || row.actor || row.authorName),
            productId: text(row.productId || row.offerId || (name === 'offers' || name === 'ecommerce_products' ? doc.id : '')),
            product: text(
              row.productName ||
                row.productId ||
                (name === 'offers' || name === 'ecommerce_products' ? row.name : ''),
            ),
            status: text(row.status),
            niche: text(row.productConfig?.businessNiche || row.niche || row.category),
          };
        });
      }),
    ),
  ]);
  if (report.partial) partial.push('Vendas · limite de 3 mil registros por origem');
  if (report.invalid) partial.push('Registros comerciais inválidos');
  if (d1.length > 15000 || (legacyDays?.size ?? 0) > 1500) partial.push('Tráfego limitado');
  const traffic: TrafficPoint[] = [
    ...d1,
    ...(legacyDays?.docs.slice(0, 1500).map((d) => d.data() as TrafficPoint) ?? []),
  ];
  const sales = report.sales.filter((s) => s.at >= start && s.at <= end);
  const metrics = summarize(
    sales,
    traffic.filter((row) => row.day >= from),
  );
  const previous = summarize(
    report.sales.filter((s) => s.at < start),
    traffic.filter((row) => row.day < from),
  );
  const activity = events.flat();
  for (const event of activity) event.agent = agents.find((a) => a.id === event.agent)?.name || event.agent;
  const signals = analyze(
    metrics,
    previous,
    activity.filter((e) => e.status === 'failed').length,
    key !== 'today' && end < Date.now() && !partial.length,
  );
  const complete = key !== 'today' && to < new Date(Date.now()-10800000).toISOString().slice(0,10);
  if(!partial.length){
    const extra=opportunities(from,report.sales,traffic,complete);
    if(extra.length && signals[0]?.priority==='info')signals.shift();
    signals.push(...extra);
  }
  const losses = sales.filter((s) => s.contribution !== undefined && s.contribution < 0);
  if (losses.length) {
    if (signals[0]?.priority === 'info') signals.shift();
    signals.unshift({
      title: 'Margem de contribuição negativa',
      evidence:
        losses.length +
        ' pedidos físicos com custos acima da receita. Impacto estimado de ' +
        currency(losses.reduce((sum, s) => sum + (s.contribution ?? 0), 0)) +
        '. Apenas canais com taxas cadastradas.',
      action: 'Revisar preço e taxas do canal',
      link: '/ecommerce',
      priority: 'attention',
    });
  }
  if (partial.length)
    signals.unshift({
      title: 'Leitura parcial',
      evidence: partial.join(' · '),
      action: 'Conferir fontes antes de decidir',
      link: '/business?tab=saude',
      priority: 'attention',
    });
  for (const s of sales)
    activity.push({
      id: s.id,
      at: s.at,
      dateKind: s.estimated ? 'Data estimada' : 'Venda registrada',
      title: s.origin + ' · ' + s.channel + (s.estimated ? ' · data estimada' : ''),
      module: 'Vendas',
      product: s.product,
      productId: s.productId,
      status: s.status,
      agent: '',
      niche: s.niche,
      link: s.origin === 'Físico' ? '/ecommerce' : s.origin === 'Digital' ? '/finance' : '/growth',
    });
  const summary =
    (partial.length ? 'Dados parciais. ' : '') +
    metrics.orders +
    ' vendas com receita de ' +
    currency(metrics.cents) +
    '. ' +
    metrics.sessions +
    ' sessões e ' +
    metrics.checkouts +
    ' checkouts iniciados. ' +
    signals[0].title +
    '. ' +
    signals[0].action +
    '.';
  return {
    from,
    to,
    partial,
    summary,
    metrics,
    ...(complete ? {previousMetrics: previous} : {}),
    daily:trendDays(start,end,sales,traffic),
    activity: activity.sort((a, b) => b.at - a.at),
    signals,
    agents: agents.map(({ id, name }) => ({ id, name })),
    readAt: Date.now(),
  };
}

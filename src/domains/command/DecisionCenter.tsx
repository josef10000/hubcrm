import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ClipboardCheck, PackageCheck } from 'lucide-react';
import { subscribeApprovals, subscribeLaunches } from './operations/operationService';
import type { ApprovalRequest, LaunchPlan } from './operations/operationModel';

type Finding = { id: string; title: string; detail: string; href: string; kind: 'approval' | 'launch' | 'product' | 'data'; priority: number };
type Product = { id: string; name: string; missing: string[] };
type Sales = { channel: string; status: string; estimated: boolean; productId?: string; origin?: string; cents?: number; at?: number }[];
const refunds = new Set(['returned', 'chargeback', 'refunded']);
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function decisionOutcome(request: ApprovalRequest, sales: Sales) {
  const at = request.decidedAt;
  if (!at || !Number.isFinite(at) || !request.productId || request.status === 'pending') return null;
  // Approval product IDs refer to offers. Exclude physical baskets and affiliate commissions.
  const observed = sales.filter(row => row.productId === request.productId && row.origin === 'Digital'
    && !row.estimated && Number.isFinite(row.at) && (row.at ?? 0) > at
    && (refunds.has(row.status) || (row.status === 'paid' && Number.isSafeInteger(row.cents) && (row.cents ?? -1) >= 0)));
  if (!observed.length) return null;
  const paid = observed.filter(row => row.status === 'paid');
  return { paid: paid.length, cents: paid.reduce((total, row) => total + (row.cents ?? 0), 0), refunds: observed.length - paid.length };
}

export function decisionContext(item: Finding) {
  switch (item.kind) {
    case 'approval': return { risk: 'Autorizar uma ação sem conferir o escopo.', upside: 'Liberar a execução com critérios claros.' };
    case 'launch': return { risk: 'Lançar com etapas em aberto.', upside: 'Resolver os bloqueios antes da divulgação.' };
    case 'product': return { risk: 'Perder pedidos por lacunas no cadastro.', upside: 'Deixar a oferta pronta para a jornada de compra.' };
    case 'data':
      if (item.id === 'refunds') return { risk: 'Superestimar a receita disponível.', upside: 'Reconciliar os recebimentos e revisar causas de devolução.' };
      if (item.id === 'missing-source') return { risk: 'Atribuir vendas ao canal errado.', upside: 'Comparar os canais com maior confiança.' };
      return { risk: 'Tomar decisões com dados incompletos ou repetidos.', upside: 'Restabelecer uma base confiável para análise.' };
  }
}

export function buildDecisionFindings(approvals: ApprovalRequest[], plans: LaunchPlan[], products: Product[], sales: Sales, quality?: { invalid: number; duplicates: number; partial: boolean }): Finding[] {
  const findings: Finding[] = [];
  for (const item of approvals.filter(item => item.status === 'pending')) findings.push({ id: `approval-${item.id}`, title: item.title, detail: item.detail?.trim() || 'Solicitação aguardando sua decisão', href: `/operation-desk?review=${encodeURIComponent(item.id)}`, kind: 'approval', priority: 0 });
  for (const plan of plans) {
    const remaining = plan.steps.filter(step => !step.done).length;
    if (remaining) findings.push({ id: `launch-${plan.id}`, title: plan.title, detail: `${remaining} de ${plan.steps.length} etapas pendentes`, href: '/operation-desk', kind: 'launch', priority: 1 });
  }
  for (const item of products.filter(item => item.missing.length)) findings.push({ id: `product-${item.id}`, title: item.name, detail: `Revisar ${item.missing.slice(0, 3).join(', ')}${item.missing.length > 3 ? ' e outros dados' : ''}`, href: `/products?offerId=${encodeURIComponent(item.id)}`, kind: 'product', priority: 2 });
  if (sales.some(item => item.channel === 'Sem origem')) findings.push({ id: 'missing-source', title: 'Vendas sem origem', detail: `${sales.filter(item => item.channel === 'Sem origem').length} pedidos no período sem canal identificado`, href: '/growth', kind: 'data', priority: 3 });
  if (sales.some(item => refunds.has(item.status))) findings.push({ id: 'refunds', title: 'Devoluções ou estornos', detail: `${sales.filter(item => refunds.has(item.status)).length} pedidos no período`, href: '/finance', kind: 'data', priority: 3 });
  if (quality?.invalid || quality?.duplicates || quality?.partial) findings.push({ id: 'quality', title: 'Qualidade dos dados', detail: `${quality.invalid} registros inválidos, ${quality.duplicates} pagamentos repetidos${quality.partial ? ' · consulta parcial' : ''}`, href: '/business?tab=saude', kind: 'data', priority: 3 });
  return findings.sort((a, b) => a.priority - b.priority);
}

const icons = { approval: ClipboardCheck, launch: CheckCircle2, product: PackageCheck, data: AlertTriangle };
export default function DecisionCenter({ orgId, products, sales, quality, masked }: { orgId: string; products: Product[]; sales: Sales; quality?: { invalid: number; duplicates: number; partial: boolean }; masked: boolean }) {
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [plans, setPlans] = useState<LaunchPlan[]>([]);
  const [ready, setReady] = useState({ approvals: false, plans: false });
  const [error, setError] = useState(false);
  useEffect(() => {
    setApprovals([]); setPlans([]); setReady({ approvals: false, plans: false }); setError(false);
    const failed = () => setError(true);
    const offApprovals = subscribeApprovals(orgId, items => { setApprovals(items); setReady(current => ({ ...current, approvals: true })); }, failed);
    const offPlans = subscribeLaunches(orgId, items => { setPlans(items); setReady(current => ({ ...current, plans: true })); }, failed);
    return () => { offApprovals(); offPlans(); };
  }, [orgId]);
  const findings = useMemo(() => buildDecisionFindings(approvals, plans, products, sales, quality), [approvals, plans, products, sales, quality]);
  const history = useMemo(() => approvals.filter(row => row.status === 'approved' || row.status === 'rejected')
    .sort((a,b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0)), [approvals]);
  const loading = !ready.approvals || !ready.plans;
  const brief = `Ajude-me a analisar as decisões pendentes da operação. Considere marketing, finanças, comercial e estratégia. Registros: ${findings.slice(0, 5).map(item => masked ? 'Registro protegido' : item.title).join('; ') || 'nenhum item detectado no período'}. Peça confirmação antes de qualquer ação.`.slice(0, 700);
  return <section className="space-y-5" aria-label="Central de decisões">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold">O que precisa de você</h2><p className="text-sm text-text-muted">Aprovações, lançamentos e registros que pedem revisão. Os dados de vendas seguem o período selecionado.</p></div><div className="flex flex-wrap gap-3"><Link to="/operation-desk" className="text-sm text-primary-400">Abrir operação <ArrowUpRight className="inline h-4 w-4"/></Link><Link to={'/chat?' + new URLSearchParams({ assistant: 'davinci', brief })} className="text-sm text-primary-400">Preparar análise com Davinci <ArrowUpRight className="inline h-4 w-4"/></Link></div></header>
    {error && <p role="alert" className="text-accent-warning">Aprovações ou lançamentos indisponíveis. Revise a operação antes de considerar esta lista completa.</p>}
    {loading && <p role="status">Carregando aprovações e lançamentos…</p>}
    {!loading && !error && findings.length === 0 && <div className="hub-panel p-6"><CheckCircle2 className="mb-3 text-accent-success"/><p className="font-semibold">Nenhuma pendência detectada neste período</p><p className="text-sm text-text-muted">Novas aprovações e etapas aparecerão aqui quando forem registradas.</p></div>}
    {findings.length > 0 && <div className="grid items-start gap-3 md:grid-cols-2">
      {findings.map(item => {
        const Icon = icons[item.kind];
        const { risk, upside } = decisionContext(item);
        return <article key={item.id} className="hub-panel min-w-0 space-y-3 p-4 [overflow-wrap:anywhere]">
          <Link to={item.href} className="flex items-center gap-3 font-semibold hover:text-primary-400">
            <Icon size={18} className="shrink-0 text-primary-400"/>
            <span className="flex-1">{masked ? 'Registro protegido' : item.title}</span><ArrowUpRight size={16}/>
          </Link>
          <details className="text-sm text-text-muted">
            <summary className="cursor-pointer text-primary-400">Evidência, risco e ganho potencial</summary>
            <dl className="mt-3 space-y-2">
              <div><dt className="font-semibold text-text-main">Evidência</dt><dd>{masked ? '••••' : item.detail}</dd></div>
              <div><dt className="text-accent-warning">Risco</dt><dd>{risk}</dd></div>
              <div><dt className="text-accent-success">Ganho potencial</dt><dd>{upside}</dd></div>
            </dl>
          </details>
        </article>;
      })}
    </div>}
    {history.length > 0 && <details className="hub-panel p-4">
      <summary className="cursor-pointer font-semibold">Retrospectiva das decisões {masked ? '' : ' · ' + history.length}</summary>
      <p className="my-3 text-xs text-text-muted">Resultados do produto no período selecionado, com pagamento posterior à decisão e data confirmada. Uma venda pode aparecer em várias decisões do mesmo produto. Esses valores não indicam causalidade.</p>
      {quality?.partial && <p className="text-sm text-accent-warning">A consulta de pedidos está parcial.</p>}
      {masked ? <p>Modo privacidade ativo</p> : history.map(row => {
        const result = decisionOutcome(row, sales);
        return <article key={row.id} className="space-y-1 border-t border-white/10 py-3 text-sm [overflow-wrap:anywhere]">
          <span className="text-xs text-primary-400">{row.status === 'approved' ? 'Aprovada' : 'Recusada'} · {row.decidedAt ? new Date(row.decidedAt).toLocaleDateString('pt-BR') : 'Sem data'}</span>
          <h3 className="font-semibold">{row.title}</h3>
          {row.decisionNote && <p className="text-text-muted">{row.decisionNote}</p>}
          <p>{!row.productId ? 'Sem produto vinculado' : !quality ? 'Dados comerciais indisponíveis' : result
            ? `${money.format(result.cents / 100)} · Pagos (${result.paid}) · Estornados ou devolvidos (${result.refunds})`
            : 'Sem pedidos digitais confirmados para comparação'}</p>
        </article>;
      })}
    </details>}
    <p className="text-xs text-text-muted">A análise com Davinci abre um rascunho para revisão e depende da conexão do agente. Aprovações ficam registradas na Operação. A lista de produtos reflete apenas os cadastros disponíveis nesta sessão. A análise comercial depende dos pedidos consolidados.</p>
  </section>;
}

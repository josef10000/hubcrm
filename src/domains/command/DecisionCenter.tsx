import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ClipboardCheck, PackageCheck } from 'lucide-react';
import { subscribeApprovals, subscribeLaunches } from './operations/operationService';
import type { ApprovalRequest, LaunchPlan } from './operations/operationModel';

type Finding = { id: string; title: string; detail: string; href: string; kind: 'approval' | 'launch' | 'product' | 'data'; priority: number };
type Product = { id: string; name: string; missing: string[] };
type Sales = { channel: string; status: string; estimated: boolean }[];

export function buildDecisionFindings(approvals: ApprovalRequest[], plans: LaunchPlan[], products: Product[], sales: Sales, quality?: { invalid: number; duplicates: number; partial: boolean }): Finding[] {
  const findings: Finding[] = [];
  for (const item of approvals.filter(item => item.status === 'pending')) findings.push({ id: `approval-${item.id}`, title: item.title, detail: 'Solicitação aguardando sua decisão', href: `/operation-desk?review=${encodeURIComponent(item.id)}`, kind: 'approval', priority: 0 });
  for (const plan of plans) {
    const remaining = plan.steps.filter(step => !step.done).length;
    if (remaining) findings.push({ id: `launch-${plan.id}`, title: plan.title, detail: `${remaining} de ${plan.steps.length} etapas pendentes`, href: '/operation-desk', kind: 'launch', priority: 1 });
  }
  for (const item of products.filter(item => item.missing.length)) findings.push({ id: `product-${item.id}`, title: item.name, detail: `Revisar ${item.missing.slice(0, 3).join(', ')}${item.missing.length > 3 ? ' e outros dados' : ''}`, href: `/products?offerId=${encodeURIComponent(item.id)}`, kind: 'product', priority: 2 });
  if (sales.some(item => item.channel === 'Sem origem')) findings.push({ id: 'missing-source', title: 'Vendas sem origem', detail: `${sales.filter(item => item.channel === 'Sem origem').length} pedidos no período sem canal identificado`, href: '/growth', kind: 'data', priority: 3 });
  if (sales.some(item => ['returned', 'chargeback', 'refunded'].includes(item.status))) findings.push({ id: 'refunds', title: 'Devoluções ou estornos', detail: `${sales.filter(item => ['returned', 'chargeback', 'refunded'].includes(item.status)).length} pedidos no período`, href: '/finance', kind: 'data', priority: 3 });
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
  const loading = !ready.approvals || !ready.plans;
  const brief = `Ajude-me a analisar as decisões pendentes da operação. Considere marketing, finanças, comercial e estratégia. Registros: ${findings.slice(0, 5).map(item => item.title).join('; ') || 'nenhum item detectado no período'}. Peça confirmação antes de qualquer ação.`.slice(0, 700);
  return <section className="space-y-5" aria-label="Central de decisões">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold">O que precisa de você</h2><p className="text-sm text-text-muted">Aprovações, lançamentos e registros que pedem revisão. Os dados de vendas seguem o período selecionado.</p></div><div className="flex flex-wrap gap-3"><Link to="/operation-desk" className="text-sm text-primary-400">Abrir operação <ArrowUpRight className="inline h-4 w-4"/></Link><Link to={'/chat?' + new URLSearchParams({ assistant: 'davinci', brief })} className="text-sm text-primary-400">Preparar análise com Davinci <ArrowUpRight className="inline h-4 w-4"/></Link></div></header>
    {error && <p role="alert" className="text-accent-warning">Aprovações ou lançamentos indisponíveis. Revise a operação antes de considerar esta lista completa.</p>}
    {loading && <p role="status">Carregando aprovações e lançamentos…</p>}
    {!loading && !error && findings.length === 0 && <div className="hub-panel p-6"><CheckCircle2 className="mb-3 text-accent-success"/><p className="font-semibold">Nenhuma pendência detectada neste período</p><p className="text-sm text-text-muted">Novas aprovações e etapas aparecerão aqui quando forem registradas.</p></div>}
    {(!loading || findings.length > 0) && <div className="grid gap-3 md:grid-cols-2">{findings.map(item => { const Icon = icons[item.kind]; return <Link key={item.id} to={item.href} className="hub-panel flex items-start gap-4 p-4 transition hover:border-primary-400/50"><span className="rounded-xl bg-primary-500/10 p-2 text-primary-400"><Icon size={18}/></span><span className="min-w-0 flex-1"><strong className="block truncate">{item.title}</strong><span className="mt-1 block text-sm text-text-muted">{masked ? '••••' : item.detail}</span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-text-muted"/></Link>; })}</div>}
    <p className="text-xs text-text-muted">A análise com Davinci abre um rascunho para revisão e depende da conexão do agente. Aprovações ficam registradas na Operação. A lista de produtos reflete apenas os cadastros disponíveis nesta sessão. A análise comercial depende dos pedidos consolidados.</p>
  </section>;
}

import { useEffect, useState, type FormEvent } from 'react';
import DistributionView from '../distribution/DistributionView';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth, usePermissions } from '@auth';
import { useCRM } from '@crm';
import { toast } from 'sonner';
import { createApproval, createLaunch, decideApproval, subscribeApprovals, subscribeLaunches, toggleLaunchStep } from '../operations/operationService';
import { safeOperationPath, type ApprovalRequest, type LaunchPlan } from '../operations/operationModel';
import { HubSelect } from '@/shared/components/HubSelect';
const field = 'w-full rounded-xl border border-white/15 bg-slate-900 p-3 text-sm text-white';

export default function OperationDeskView() {
  const { user, userProfile } = useAuth(); const { hasPermission } = usePermissions(); const { offers } = useCRM();
  const orgId = userProfile?.orgId; const allowed = hasPermission('MANAGE_SETTINGS');
  const [params] = useSearchParams();
  const fromChat = params.get('chat') && params.get('message');
  const reviewId = params.get('review');
  const [tab, setTab] = useState<'launch' | 'approval'>(fromChat || reviewId ? 'approval' : 'launch');
  const [plans, setPlans] = useState<LaunchPlan[]>([]); const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(false); const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState(reviewId ? 'all' : 'pending'); const [notes, setNotes] = useState<Record<string,string>>({});
  useEffect(() => {
    setPlans([]); setApprovals([]); setLoading(true); setError(false);
    if (!orgId || !allowed) { setLoading(false); return; }
    let remaining = 2;
    const loaded = () => { remaining--; if (!remaining) setLoading(false); };
    const failed = () => { setError(true); setLoading(false); };
    const offPlans = subscribeLaunches(orgId, items => { setPlans(items); loaded(); }, failed);
    const offApprovals = subscribeApprovals(orgId, items => { setApprovals(items); loaded(); }, failed);
    return () => { offPlans(); offApprovals(); };
  }, [orgId, allowed]);
  async function run(action: () => Promise<void>) { if (busy) return; setBusy(true); try { await action(); } catch (failure) { toast.error(failure instanceof Error ? failure.message : 'Não foi possível salvar.'); } finally { setBusy(false); } }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!orgId) return;
    const form = event.currentTarget; const data = new FormData(form);
    void run(async () => {
      if (tab === 'launch') await createLaunch(orgId, String(data.get('title')), String(data.get('product')), data.get('template') === 'affiliate' ? 'affiliate' : 'own');
      else await createApproval(orgId, String(data.get('title')), String(data.get('detail')), String(data.get('path') || ''), fromChat ? {chatId:params.get('chat')!, messageId:params.get('message')!, agentId:params.get('agent')||'', productId:String(data.get('product')||'')} : undefined);
      form.reset(); toast.success('Registro salvo.');
    });
  }
  if (!allowed) return <p className="p-6">Acesso restrito à gestão da operação.</p>;
  if (params.get('view')==='distribution' && orgId) return <DistributionView key={orgId} org={orgId}/>;
  return <main className="mx-auto max-w-6xl space-y-6 p-5 text-slate-100 md:p-8">
    <header><Link to="/" className="text-sm text-teal-300">← Hub Central</Link><h1 className="mt-3 text-3xl font-semibold">Lançamentos e aprovações</h1><p className="mt-2 text-sm text-slate-400">Prepare seus produtos e revise as entregas da operação.</p></header>
    <nav className="flex gap-3" aria-label="Fluxos da operação">{(['launch','approval'] as const).map(value => <button key={value} onClick={() => setTab(value)} className={`rounded-xl px-4 py-3 ${tab===value?'bg-teal-300 text-slate-950':'bg-white/5'}`}>{value==='launch'?'Checklists de lançamento':`Aprovações (${approvals.filter(item=>item.status==='pending').length})`}</button>)}</nav>
    {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-red-300">Não foi possível sincronizar os registros. Verifique sua conexão e as permissões da organização.</p>}
    <form key={tab} onSubmit={submit} className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="font-semibold">{tab==='launch'?'Preparar lançamento':'Solicitar revisão'}</h2><input className={field} name="title" required maxLength={150} aria-label="Título" placeholder="Título"/>
      {tab==='launch'?<div className="grid gap-3 md:grid-cols-2"><HubSelect className={field} name="product" required defaultValue={params.get('product') || ''} aria-label="Produto"><option value="">Selecione o produto</option>{offers.map(offer=><option key={offer.id} value={offer.id}>{offer.name}</option>)}</HubSelect><HubSelect name="template" className={field} aria-label="Modelo de lançamento"><option value="own">Produto próprio</option><option value="affiliate">Produto afiliado</option></HubSelect></div>:<>{fromChat&&<HubSelect className={field} required name="product" aria-label="Produto da entrega"><option value="">Produto da entrega</option>{offers.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</HubSelect>}<textarea name="detail" required maxLength={10000} className={field} aria-label="Conteúdo para revisão" placeholder="Conteúdo, alteração proposta e contexto para decidir"/><input name="path" className={field} placeholder="Caminho no Hub, ex.: /products (opcional)" aria-label="Destino no Hub"/><p className="text-xs text-slate-400">A decisão fica registrada. Aprovar não publica nem executa uma ação automaticamente.</p></>}
      <button disabled={busy} className="justify-self-end rounded-xl bg-teal-300 px-5 py-3 font-semibold text-slate-950 disabled:opacity-40">{busy?'Salvando…':'Criar'}</button>
    </form>
    {loading?<p role="status">Carregando registros…</p>:tab==='launch'?<section className="grid gap-4 md:grid-cols-2" aria-label="Lançamentos">{plans.length===0&&<p>Nenhum lançamento preparado.</p>}{plans.map(plan=><article key={plan.id} className="space-y-3 rounded-2xl border border-white/10 p-5"><h2 className="text-lg font-semibold">{plan.title}</h2><p className="text-xs text-teal-300">{plan.steps.filter(step=>step.done).length}/{plan.steps.length} etapas concluídas</p><progress className="w-full accent-teal-300" max={plan.steps.length} value={plan.steps.filter(step=>step.done).length} aria-label={`Progresso de ${plan.title}`}/>{plan.steps.map(step=><div key={step.id} className="flex gap-3"><label className="flex flex-1 gap-3"><input type="checkbox" checked={step.done} disabled={busy} onChange={()=>void run(()=>toggleLaunchStep(orgId!,plan.id,step.id))}/>{step.title}</label><Link className="text-xs text-teal-300" to={step.path}>Abrir</Link></div>)}</article>)}</section>:<section className="space-y-4" aria-label="Solicitações de aprovação"><HubSelect className={field} value={filter} onChange={event=>setFilter(event.target.value)} aria-label="Filtrar decisões"><option value="pending">Pendentes</option><option value="approved">Aprovadas</option><option value="rejected">Rejeitadas</option><option value="all">Todas</option></HubSelect>{approvals.filter(item=>filter==='all'||item.status===filter).length===0&&<p>Nenhuma solicitação neste filtro.</p>}{approvals.filter(item=>(!reviewId||item.id===reviewId)&&(filter==='all'||item.status===filter)).map(item=><article key={item.id} className="space-y-3 rounded-2xl border border-white/10 p-5"><h2 className="text-lg font-semibold">{item.title}</h2><p className="whitespace-pre-wrap text-sm text-slate-300">{item.detail}</p>{item.chatId&&item.messageId&&<Link className="block text-teal-300" to={'/chat?'+new URLSearchParams({chatId:item.chatId,messageId:item.messageId})}>Voltar à mensagem do pedido</Link>}{item.productId&&<Link to={'/products?offerId='+encodeURIComponent(item.productId)}>{offers.find(o=>o.id===item.productId)?.name||'Abrir produto'}</Link>}{item.agentId&&<p className="text-xs">Agente: {item.agentId}</p>}{safeOperationPath(item.targetPath)&&<Link to={safeOperationPath(item.targetPath)} className="text-teal-300">Abrir conteúdo</Link>}{item.status==='pending'?<><textarea className={field} aria-label={`Observação para ${item.title}`} placeholder="Observação da decisão" value={notes[item.id]||''} onChange={event=>setNotes(current=>({...current,[item.id]:event.target.value}))}/><div className="flex gap-3">{(['approved','rejected'] as const).map(status=><button key={status} disabled={busy} className="rounded-xl border border-white/20 px-4 py-2 disabled:opacity-40" onClick={()=>void run(()=>decideApproval(orgId!,item.id,user!.uid,status,notes[item.id]||''))}>{status==='approved'?'Aprovar':'Rejeitar'}</button>)}</div></>:<p className="text-sm text-slate-400">{item.status==='approved'?'Aprovada':'Rejeitada'} · {item.decidedAt?new Date(item.decidedAt).toLocaleString('pt-BR'):''} · {item.decisionNote||'Sem observação'}</p>}</article>)}</section>}
  </main>;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Clock3, RefreshCw, X } from 'lucide-react';
import type { FunnelLiveReport } from '@/shared/growth/contracts';
import { channelNames } from '@/shared/growth/contracts';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';

const dateKey = (date: Date) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date);
const number = (value: number) => value.toLocaleString('pt-BR');
const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const reportInterval = 5 * 60_000;
const stages: Array<{ key: keyof NonNullable<FunnelLiveReport['stages']> | 'paidOrders'; label: string }> = [
  { key: 'session_started', label: 'Visitas / sessões' },
  { key: 'page_view', label: 'Páginas vistas' },
  { key: 'product_view', label: 'Interesse no produto' },
  { key: 'link_click', label: 'Cliques em links' },
  { key: 'lead_created', label: 'Leads registrados' },
  { key: 'checkout_started', label: 'Checkouts iniciados' },
  { key: 'paidOrders', label: 'Vendas pagas' },
];

export function FunnelLiveMetricsDialog({ orgId, productId, funnelTitle, onClose }: {
  orgId: string; productId: string; funnelTitle: string; onClose(): void;
}) {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<FunnelLiveReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const lastFetch = useRef(0);
  const period = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    return { from: dateKey(start), to: dateKey(end) };
  }, [days]);

  useEffect(() => {
    const abort = new AbortController();
    lastFetch.current = Date.now();
    setError('');
    setLoading(true);
    void growthRequest<FunnelLiveReport>(orgId, 'funnel-report', undefined, {
      productId, ...period,
    }, abort.signal)
      .then(result => { if (!abort.signal.aborted) setReport(result); })
      .catch(failure => { if (!abort.signal.aborted) setError(failure instanceof Error ? failure.message : 'Não foi possível atualizar as métricas.'); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [orgId, productId, period, refreshKey]);

  useEffect(() => {
    const refreshVisible = () => {
      if (!document.hidden && Date.now() - lastFetch.current >= reportInterval)
        setRefreshKey(value => value + 1);
    };
    const timer = window.setInterval(refreshVisible, 60_000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, []);

  const conversionRows = stages.map((stage, index) => {
    const value = stage.key === 'paidOrders' ? report?.paidOrders : report?.stages?.[stage.key];
    const previous = index === 0 ? undefined : stages[index - 1];
    const previousValue = previous ? (previous.key === 'paidOrders' ? report?.paidOrders : report?.stages?.[previous.key]) : undefined;
    return { ...stage, previous, previousValue, value, rate: typeof value === 'number' && typeof previousValue === 'number' && previousValue > 0 ? value / previousValue : null };
  });

  const drop = report?.partial || !report?.trackingSites ? undefined : conversionRows
    .filter(row => (row.previousValue ?? 0) >= 30 && row.rate !== null && row.rate < 1)
    .sort((a,b)=>(a.rate ?? 1)-(b.rate ?? 1))[0];

  return <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-[1000001] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-6" role="dialog" aria-modal="true" aria-labelledby="funnel-live-title">
    <section className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-emerald-300/15 bg-[#07111d] text-white shadow-2xl shadow-black/50">
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-xl bg-emerald-300/10 p-2.5 text-emerald-200"><Activity size={20}/></span>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 id="funnel-live-title" className="text-lg font-bold">Métricas reais do funil</h2><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-200">Atualiza automaticamente</span></div><p className="truncate text-xs text-slate-400">{funnelTitle} · produto vinculado</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <HubSelect aria-label="Período das métricas" value={days} onChange={event => setDays(Number(event.target.value))} className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option></HubSelect>
          <button type="button" onClick={() => setRefreshKey(value => value + 1)} disabled={loading} aria-label="Atualizar relatório" title="Consultar relatório · cache de até 4 minutos" className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/></button>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18}/></button>
        </div>
      </header>
      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-7">
        {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-sm text-rose-100"><AlertCircle size={16}/>{error}<button type="button" onClick={() => setRefreshKey(value => value + 1)} className="ml-auto font-bold underline">Tentar novamente</button></div>}
        {!report && !error && <p role="status" className="py-10 text-center text-sm text-slate-400">Carregando eventos reais do rastreador, checkout e canais…</p>}
        {report && <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"><span>Período: {new Date(report.from + 'T12:00:00').toLocaleDateString('pt-BR')} – {new Date(report.to + 'T12:00:00').toLocaleDateString('pt-BR')}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={13}/>{report.updatedAt ? `Último dado registrado ${new Date(report.updatedAt).toLocaleString('pt-BR')}` : report.trackingSites ? 'Sem evento recente registrado' : 'Aguardando dados'}</span></div>
          {report.trackingSites === 0 && <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4 text-sm text-amber-100"><strong className="flex items-center gap-2"><AlertCircle size={16}/>Rastreamento do site ainda não está ativo para este produto</strong><p className="mt-1 text-xs text-amber-100/70">As vendas confirmadas continuam sendo lidas do checkout. Para visitas, páginas, cliques e leads, cadastre o site em Crescimento → Conexões, instale o rastreador e vincule o produto.</p></div>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.06] p-4"><small className="text-xs text-slate-400">Pedidos pagos</small><strong className="mt-1 block text-2xl">{number(report.paidOrders)}</strong><span className="text-xs text-slate-400">Receita própria {money(report.grossRevenue)}</span></article>
            <article className="rounded-2xl border border-teal-300/15 bg-teal-300/[0.05] p-4"><small className="text-xs text-slate-400">Comissões de afiliado</small><strong className="mt-1 block text-2xl">{money(report.affiliateCommissions)}</strong><span className="text-xs text-slate-400">Incluídas no acompanhamento real</span></article>
            <article className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.05] p-4"><small className="text-xs text-slate-400">Reembolsos / estornos</small><strong className="mt-1 block text-2xl">{number(report.refundedOrders)}</strong><span className="text-xs text-slate-400">Chargebacks: {number(report.chargebacks)}</span></article>
            <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><small className="text-xs text-slate-400">Atualização</small><strong className="mt-1 block text-2xl">5 min</strong><span className="text-xs text-slate-400">Enquanto a aba estiver visível</span></article>
          </div>

          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><span className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200">Eventos capturados</span><h3 className="mt-1 font-bold">Da visita à compra</h3></div><span className="text-[10px] text-slate-500">Contagens por etapa e produto no rastreador configurado</span></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {conversionRows.map((row, index) => <article key={row.key} data-drop={row===drop} className="data-[drop=true]:ring-1 data-[drop=true]:ring-amber-400 relative overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 p-3" style={{ borderTopColor: `rgba(45, 212, 191, ${Math.max(.15, .8 - index * .08)})` }}><small className="text-xs text-slate-400">{row.label}</small><strong className="mt-1 block text-xl">{typeof row.value === 'number' ? number(row.value) : report.trackingSites ? '0' : 'Sem dados'}</strong>{row.rate !== null && <span className="text-[10px] text-emerald-200">{(row.rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% da etapa anterior</span>}</article>)}
            </div>
            {drop && <p className="mt-3 text-xs text-amber-200">
            Maior queda de volume entre etapas com pelo menos 30 registros na origem · {drop.previous?.label} → {drop.label} · {((1-(drop.rate ?? 1))*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%. Verifique o rastreamento e se o caminho exige essa etapa antes de alterar a oferta.
          </p>}
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">O rastreador conta sessões com cada evento por dia; a mesma pessoa pode aparecer novamente em outro dia. As taxas são leitura operacional, não uma coorte fechada. Páginas e leads só aparecem depois que o rastreador e os eventos forem configurados.</p>
          </section>

          <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            <div className="border-b border-white/10 px-4 py-3"><span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Origem registrada</span><h3 className="mt-1 font-bold">Canais deste produto</h3></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Canal / UTM</th><th className="px-4 py-3">Sessões</th><th className="px-4 py-3">Vendas</th><th className="px-4 py-3">Receita atribuída</th><th className="px-4 py-3">Impressões</th><th className="px-4 py-3">Cliques</th><th className="px-4 py-3">Investimento</th></tr></thead><tbody>{report.channels.map(row => <tr key={row.channel} className="border-t border-white/5"><td className="px-4 py-3 font-semibold">{channelNames[row.channel as keyof typeof channelNames] || (row.channel === 'direct' ? 'Direto / sem UTM' : row.channel)}</td><td className="px-4 py-3">{number(row.sessions)}</td><td className="px-4 py-3">{number(row.paidOrders)}</td><td className="px-4 py-3">{money(row.revenue)}</td><td className="px-4 py-3">{row.impressions === null ? 'Não medido' : number(row.impressions)}</td><td className="px-4 py-3">{row.clicks === null ? 'Não medido' : number(row.clicks)}</td><td className="px-4 py-3">{row.spendCents === null ? 'Não medido' : money(row.spendCents / 100)}</td></tr>)}{report.channels.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Ainda não há sessões, pedidos ou métricas de canal para o produto neste período.</td></tr>}</tbody></table></div>
          </section>
          {report.partial && <p className="rounded-xl border border-amber-300/15 bg-amber-300/[0.05] p-3 text-xs text-amber-100/80">O relatório atingiu o limite de leitura; os totais podem estar parciais. Reduza o período para ver os dados com mais precisão.</p>}
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-500"><CheckCircle2 size={14} className="mt-px shrink-0 text-emerald-300"/>As compras e comissões vêm de registros confirmados do checkout e integrações. Impressões, cliques e investimento só aparecem quando o conector da plataforma envia dados; o painel não inventa valores para canais desconectados.</p>
        </>}
      </div>
    </section>
  </div>;
}

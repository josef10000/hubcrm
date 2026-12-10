import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, X } from 'lucide-react';
import type { FunnelBlueprint, FunnelObservedPeriod } from '@/types';
import { funnelService, type FunnelVersion } from '@/services/funnelService';
import { HubSelect } from '@/shared/components/HubSelect';

type NodeValues = { visits: string; conversions: string; spend: string; revenue: string };
const blankValues = (): NodeValues => ({ visits: '', conversions: '', spend: '', revenue: '' });
const moneyCents = (value: string) => Math.max(0, Math.round((Number(value.replace(',', '.')) || 0) * 100));
const periodKey = (period: Pick<FunnelObservedPeriod, 'periodStart' | 'periodEnd'>) => `${period.periodStart}|${period.periodEnd}`;
const currentPeriod = () => {
  const now = new Date();
  const dateString = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return { periodStart: dateString(new Date(now.getFullYear(), now.getMonth(), 1)), periodEnd: dateString(now) };
};

export function FunnelObservedMetricsDialog({ funnel, onClose, onSave }: {
  funnel: FunnelBlueprint; onClose(): void; onSave(period: FunnelObservedPeriod): void;
}) {
  const fallback = currentPeriod();
  const [periodStart, setPeriodStart] = useState(fallback.periodStart);
  const [periodEnd, setPeriodEnd] = useState(fallback.periodEnd);
  const [values, setValues] = useState<Record<string, NodeValues>>({});
  const [funnelVersionId, setFunnelVersionId] = useState('');
  const [versions, setVersions] = useState<FunnelVersion[]>([]);
  const [compareKey, setCompareKey] = useState('');
  const matching = useMemo(() => funnel.observedPerformance?.find(period => periodKey(period) === periodKey({ periodStart, periodEnd })), [funnel.observedPerformance, periodStart, periodEnd]);

  useEffect(() => {
    if (!funnel.id) return;
    let active = true;
    void funnelService.getFunnelVersions(funnel.orgId, funnel.id).then(rows => { if (active) setVersions(rows); }).catch(() => { if (active) setVersions([]); });
    return () => { active = false; };
  }, [funnel.id, funnel.orgId]);

  useEffect(() => {
    const next: Record<string, NodeValues> = {};
    for (const node of funnel.nodes) {
      const row = matching?.nodes[node.id];
      next[node.id] = row ? {
        visits: row.visits === undefined ? '' : String(row.visits),
        conversions: row.conversions === undefined ? '' : String(row.conversions),
        spend: row.spendCents === undefined ? '' : (row.spendCents / 100).toFixed(2).replace('.', ','),
        revenue: row.revenueCents === undefined ? '' : (row.revenueCents / 100).toFixed(2).replace('.', ','),
      } : blankValues();
    }
    setValues(next);
    setFunnelVersionId(matching?.funnelVersionId || '');
  }, [funnel.nodes, matching]);

  const totals = useMemo(() => funnel.nodes.reduce((total, node) => {
    const row = values[node.id] || blankValues();
    if (node.type === 'traffic') {
      total.visits += Math.max(0, Number(row.visits) || 0);
      total.spend += moneyCents(row.spend);
    }
    if (node.type === 'offer') {
      total.purchases += Math.max(0, Number(row.conversions) || 0);
      total.revenue += moneyCents(row.revenue);
    }
    return total;
  }, { visits: 0, purchases: 0, spend: 0, revenue: 0 }), [funnel.nodes, values]);
  const comparablePeriods = (funnel.observedPerformance || []).filter(period => periodKey(period) !== periodKey({ periodStart, periodEnd }));
  const comparedPeriod = comparablePeriods.find(period => periodKey(period) === compareKey);
  const comparedTotals = useMemo(() => comparedPeriod ? funnel.nodes.reduce((total, node) => {
    const row = comparedPeriod.nodes[node.id] || {};
    if (node.type === 'traffic') { total.visits += row.visits || 0; total.spend += row.spendCents || 0; }
    if (node.type === 'offer') { total.purchases += row.conversions || 0; total.revenue += row.revenueCents || 0; }
    return total;
  }, { visits: 0, purchases: 0, spend: 0, revenue: 0 }) : null, [comparedPeriod, funnel.nodes]);
  const setValue = (nodeId: string, key: keyof NodeValues, value: string) => setValues(current => ({ ...current, [nodeId]: { ...(current[nodeId] || blankValues()), [key]: value } }));
  const save = () => {
    if (!periodStart || !periodEnd || periodEnd < periodStart) return;
    const nodes: FunnelObservedPeriod['nodes'] = {};
    for (const [nodeId, row] of Object.entries(values)) {
      const numeric = (value: string) => value.trim() === '' ? undefined : Math.max(0, Math.floor(Number(value) || 0));
      nodes[nodeId] = {
        visits: numeric(row.visits), conversions: numeric(row.conversions),
        spendCents: row.spend.trim() === '' ? undefined : moneyCents(row.spend),
        revenueCents: row.revenue.trim() === '' ? undefined : moneyCents(row.revenue),
      };
    }
    onSave({ periodStart, periodEnd, source: 'manual', funnelVersionId: funnelVersionId || undefined, nodes, updatedAt: Date.now() });
    onClose();
  };

  return <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="observed-metrics-title">
    <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b1222] shadow-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5"><div className="flex items-center gap-3"><span className="rounded-xl bg-teal-400/15 p-2 text-teal-300"><Activity size={20}/></span><div><h2 id="observed-metrics-title" className="font-bold text-white">Dados observados do funil</h2><p className="text-xs text-slate-400">Registro manual por etapa. Métricas do checkout e dos sites rastreados ficam em Crescimento.</p></div></div><button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18}/></button></header>
      <div className="grid gap-3 border-b border-white/10 bg-black/20 px-6 py-4 sm:grid-cols-3"><label className="text-xs font-semibold text-slate-400">De<input type="date" value={periodStart} onChange={event => setPeriodStart(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"/></label><label className="text-xs font-semibold text-slate-400">Até<input type="date" value={periodEnd} onChange={event => setPeriodEnd(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"/></label><label className="text-xs font-semibold text-slate-400">Versão durante o período<HubSelect value={funnelVersionId} onChange={event => setFunnelVersionId(event.target.value)} className="mt-1 block w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"><option value="">Versão atual / não vinculada</option>{versions.map(version => <option key={version.id} value={version.id}>Snapshot de {version.createdAt.toLocaleString('pt-BR')}</option>)}</HubSelect></label></div>
      <div className="grid grid-cols-2 gap-2 border-b border-white/10 px-6 py-4 sm:grid-cols-5">{[['Visitas de tráfego', totals.visits.toLocaleString('pt-BR')], ['Compras registradas', totals.purchases.toLocaleString('pt-BR')], ['Conversão observada', `${totals.visits ? ((totals.purchases / totals.visits) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '0'}%`], ['Investimento em mídia', (totals.spend / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })], ['Receita atribuída', (totals.revenue / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/5 bg-white/[0.03] p-3"><small className="block text-[10px] text-slate-500">{label}</small><strong className="text-sm text-white">{value}</strong></div>)}</div>
      {comparablePeriods.length > 0 && <div className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-400/15 bg-indigo-400/[0.04] p-3 text-xs"><label className="font-semibold text-slate-300">Comparar com período salvo<HubSelect value={compareKey} onChange={event => setCompareKey(event.target.value)} className="ml-2 rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-xs text-white"><option value="">Escolha um período</option>{comparablePeriods.map(period => <option key={periodKey(period)} value={periodKey(period)}>{period.periodStart} a {period.periodEnd}{period.funnelVersionId ? ' · versão vinculada' : ''}</option>)}</HubSelect></label>{comparedTotals && <span className="text-slate-400">Visitas {totals.visits - comparedTotals.visits >= 0 ? '+' : ''}{(totals.visits - comparedTotals.visits).toLocaleString('pt-BR')} · vendas {totals.purchases - comparedTotals.purchases >= 0 ? '+' : ''}{(totals.purchases - comparedTotals.purchases).toLocaleString('pt-BR')} · receita {((totals.revenue - comparedTotals.revenue) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>}</div>}
      <div className="m-4 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-100/80"><AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-300"/><p>Esses valores são informados manualmente e não substituem os dados de plataformas, checkout ou APIs. Visitas são somadas nos blocos de tráfego; compras e receita nos blocos de oferta.</p></div>
      <div className="flex-1 overflow-auto px-4 pb-4"><table className="w-full min-w-[780px] border-separate border-spacing-y-2 text-left text-xs"><thead className="text-[10px] uppercase text-slate-500"><tr><th className="px-3">Etapa</th><th className="px-2">Visitas</th><th className="px-2">Conversões / vendas</th><th className="px-2">Investimento (R$)</th><th className="px-2">Receita (R$)</th></tr></thead><tbody>{funnel.nodes.map(node => { const row = values[node.id] || blankValues(); return <tr key={node.id} className="bg-white/[0.03]"><td className="max-w-64 rounded-l-xl px-3 py-2"><strong className="block truncate text-white">{node.label}</strong><span className="text-[10px] text-slate-500">{node.type === 'traffic' ? 'Aquisição' : node.type === 'offer' ? 'Oferta' : node.type}</span></td>{(['visits', 'conversions', 'spend', 'revenue'] as const).map((key, index) => <td key={key} className={index === 3 ? 'rounded-r-xl px-2 py-2' : 'px-2 py-2'}><input type={key === 'spend' || key === 'revenue' ? 'text' : 'number'} min="0" inputMode={key === 'spend' || key === 'revenue' ? 'decimal' : 'numeric'} aria-label={`${node.label}: ${key}`} value={row[key]} onChange={event => setValue(node.id, key, event.target.value)} className="w-full min-w-28 rounded-lg border border-white/10 bg-slate-950 px-2.5 py-2 text-sm text-white"/></td>)}</tr>; })}</tbody></table></div>
      <footer className="flex justify-end gap-2 border-t border-white/10 bg-black/20 px-6 py-4"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white">Cancelar</button><button type="button" onClick={save} disabled={!periodStart || !periodEnd || periodEnd < periodStart} className="rounded-xl bg-teal-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-teal-300 disabled:opacity-50">Salvar métricas</button></footer>
    </div>
  </div>;
}

import { useEffect, useState } from 'react';
import { Activity, Link2, LoaderCircle, Target, X } from 'lucide-react';
import type { FunnelBlueprint, ICP, OfferBlueprint } from '@/types';
import type { GrowthProduct } from '@/shared/growth/contracts';
import { offerService } from '@/services/offerService';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';

const channelOptions = ['Instagram', 'TikTok', 'Kwai', 'YouTube', 'Pinterest', 'Blog / SEO', 'WhatsApp', 'Telegram', 'Afiliados', 'Tráfego pago'];
type FunnelContext = Pick<FunnelBlueprint, 'linkedOfferBlueprintId' | 'linkedOfferTitle' | 'linkedProductId' | 'linkedIcpId' | 'businessNiche' | 'primaryGoal' | 'acquisitionChannels'>;

export function FunnelContextDialog({ orgId, funnel, icps, onClose, onSave }: {
  orgId: string; funnel: FunnelBlueprint; icps: readonly ICP[]; onClose(): void; onSave(context: FunnelContext): void;
}) {
  const [offers, setOffers] = useState<OfferBlueprint[]>([]);
  const [productOptions, setProductOptions] = useState<GrowthProduct[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offerId, setOfferId] = useState(funnel.linkedOfferBlueprintId || '');
  const [productId, setProductId] = useState(funnel.linkedProductId || '');
  const [icpId, setIcpId] = useState(funnel.linkedIcpId || '');
  const [niche, setNiche] = useState(funnel.businessNiche || '');
  const [goal, setGoal] = useState<FunnelContext['primaryGoal']>(funnel.primaryGoal || 'sales');
  const [channels, setChannels] = useState<string[]>(funnel.acquisitionChannels || []);
  const [extraChannels, setExtraChannels] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      offerService.getOffers(orgId).catch(() => [] as OfferBlueprint[]),
      growthRequest<GrowthProduct[]>(orgId, 'funnel-products').catch(() => [] as GrowthProduct[]),
    ]).then(([rows, growth]) => {
      if (!active) return;
      setOffers(rows);
      setProductOptions(growth);
      if (funnel.linkedProductId && !growth.some(product => product.id === funnel.linkedProductId)) setProductId('');
    }).finally(() => { if (active) setLoadingOffers(false); });
    return () => { active = false; };
  }, [orgId, funnel.linkedProductId]);

  const toggleChannel = (channel: string) => setChannels(current => current.includes(channel) ? current.filter(item => item !== channel) : [...current, channel]);
  const save = () => {
    const offer = offers.find(item => item.id === offerId);
    const custom = extraChannels.split(',').map(item => item.trim()).filter(Boolean);
    onSave({
      linkedOfferBlueprintId: offerId || undefined,
      linkedOfferTitle: offer ? (offer.catchyName || offer.title) : undefined,
      linkedProductId: productId || undefined,
      linkedIcpId: icpId || undefined,
      businessNiche: niche.trim() || undefined,
      primaryGoal: goal,
      acquisitionChannels: [...new Set([...channels, ...custom])],
    });
    onClose();
  };

  return <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="funnel-context-title">
    <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#0b1222] shadow-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-500/15 p-2 text-indigo-300"><Target size={20}/></span><div><h2 id="funnel-context-title" className="font-bold text-white">Contexto do funil</h2><p className="text-xs text-slate-400">Vincule oferta, nicho, objetivo e canais de aquisição.</p></div></div>
        <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18}/></button>
      </header>
      <div className="grid gap-4 p-6 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs font-semibold text-slate-300 sm:col-span-2"><span>Oferta do Laboratório</span><div className="relative"><HubSelect value={offerId} onChange={event => setOfferId(event.target.value)} className="w-full appearance-none rounded-xl border border-white/10 bg-slate-950 px-3 py-3 pr-9 text-sm text-white"><option value="">Sem oferta vinculada</option>{offers.map(offer => <option key={offer.id} value={offer.id}>{offer.catchyName || offer.title}{offer.status ? ` · ${offer.status}` : ''}</option>)}</HubSelect>{loadingOffers ? <LoaderCircle className="absolute right-3 top-3 animate-spin text-slate-500" size={16}/> : <Link2 className="absolute right-3 top-3 text-slate-500" size={16}/>}</div><small className="block font-normal text-slate-500">Referência estratégica do Laboratório. O vínculo de medição real é escolhido separadamente abaixo.</small></label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-300 sm:col-span-2"><span>Produto acompanhado por Crescimento</span><div className="relative"><HubSelect value={productId} onChange={event => setProductId(event.target.value)} className="w-full appearance-none rounded-xl border border-emerald-300/20 bg-slate-950 px-3 py-3 pr-9 text-sm text-white"><option value="">Sem produto monitorado</option>{productOptions.map(product => <option key={product.id} value={product.id}>{product.name} · {product.id}{product.niche ? ` · ${product.niche}` : ''}</option>)}</HubSelect>{loadingOffers ? <LoaderCircle className="absolute right-3 top-3 animate-spin text-slate-500" size={16}/> : <Activity size={16} className="absolute right-3 top-3 text-emerald-300"/>}</div><small className="block font-normal text-slate-500">Este ID conecta as métricas às visitas do rastreador, UTMs, pedidos pagos e observações dos canais. Ele deve corresponder ao produto usado no painel Crescimento.</small></label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-300"><span>Perfil de público (ICP)</span><HubSelect value={icpId} onChange={event => { const id = event.target.value; setIcpId(id); const selected = icps.find(item => item.id === id); if (selected?.niche) setNiche(selected.niche); }} className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white"><option value="">Sem ICP vinculado</option>{icps.map(icp => <option key={icp.id} value={icp.id}>{icp.name}{icp.niche ? ` · ${icp.niche}` : ''}</option>)}</HubSelect></label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-300"><span>Nicho / mercado</span><input value={niche} onChange={event => setNiche(event.target.value)} placeholder="Ex.: organização financeira" className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white placeholder:text-slate-600"/></label>
        <label className="space-y-1.5 text-xs font-semibold text-slate-300 sm:col-span-2"><span>Objetivo principal</span><HubSelect value={goal} onChange={event => setGoal(event.target.value as FunnelContext['primaryGoal'])} className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white"><option value="sales">Gerar vendas</option><option value="leads">Capturar leads</option><option value="content">Distribuir conteúdo</option><option value="retention">Pós-venda e recompra</option><option value="affiliate">Vender como afiliado</option></HubSelect></label>
        <fieldset className="space-y-2 sm:col-span-2"><legend className="mb-2 text-xs font-semibold text-slate-300">Canais previstos</legend><div className="flex flex-wrap gap-2">{channelOptions.map(channel => <button key={channel} type="button" onClick={() => toggleChannel(channel)} className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${channels.includes(channel) ? 'border-teal-300/50 bg-teal-300/15 text-teal-200' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'}`}>{channel}</button>)}</div><input value={extraChannels} onChange={event => setExtraChannels(event.target.value)} placeholder="Outros canais separados por vírgula" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder:text-slate-600"/></fieldset>
      </div>
      <footer className="flex justify-end gap-2 border-t border-white/10 bg-black/20 px-6 py-4"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white">Cancelar</button><button type="button" onClick={save} className="rounded-xl bg-indigo-500 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-400">Salvar contexto</button></footer>
    </div>
  </div>;
}

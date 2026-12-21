import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Crosshair, RefreshCw } from 'lucide-react';
import { growthRequest } from '@/shared/growth/growthApi';
import type { GrowthOverview } from '@/shared/growth/contracts';
import { currency } from '@/shared/intelligence';
import type { GlobeSale, GlobeSaleRegion } from '../hooks/useGlobeSales';

import { conversionPaths } from './executivePulseModel';

function summarize(data: GrowthOverview, sales: GlobeSale[]) {
  const visitors = new Set(data.sessions.map(s => s.visitorKey).filter(Boolean));
  const campaigns = data.queue.filter(row => row.mode === 'paid' || row.format === 'campaign');
  const observed = (data.observations ?? []).filter(o => o.mode === 'paid' && (o.clicks > 0 || o.impressions > 0 || o.spendCents > 0));
  const paid = new Set(observed.map(o => o.publicationId).filter(Boolean));
  const sessions = data.daily.reduce((n,row) => n + (row.steps.session_started ?? 0), 0);
  return {
    visitors: visitors.size, sessions,
    leads: new Set(data.sessions.filter(s=>s.steps.lead_created&&s.visitorKey).map(s=>s.visitorKey)).size,
    checkouts: new Set(data.sessions.filter(s=>s.steps.checkout_started&&s.visitorKey).map(s=>s.visitorKey)).size,
    paths: conversionPaths(data,sales),
    tracked: data.daily.length > 0,
    limited: data.partial || data.sessions.length >= 1000 || data.queue.length >= 100,
    observed: paid.size,
    processing: campaigns.filter(c => c.status === 'running').length,
    spend: observed.reduce((n,o) => n + o.spendCents,0),
    names: campaigns.filter(c=>paid.has(c.id) || c.status === 'running').slice(0,4).map(c=>c.title),
  };
}

export function OperationToday({org,day,sales,show}:{org:string;day:string;sales:GlobeSale[];show:(region:GlobeSaleRegion)=>void}) {
  const [auto,setAuto]=useState(false);
  const query = useQuery({
    queryKey:['globe-operations',org,day],
    queryFn:({signal})=>growthRequest<GrowthOverview>(org,'overview',undefined,{from:day,to:day},signal),
    select: (overview)=>summarize(overview,sales),
    refetchInterval:auto?180000:false, refetchIntervalInBackground:false,
    retry:false, staleTime:180000, refetchOnWindowFocus:false,
  });
  const data=query.data;
  return <section className="hub-panel w-full min-w-0 space-y-2 p-3 text-xs" aria-label="Operação de hoje">
    <div className="flex items-center justify-between"><strong>Hoje em Brasília</strong>
      <button type="button" className="flex items-center gap-1 p-2 text-primary-400" disabled={query.isFetching} onClick={()=>void query.refetch()}>
        <RefreshCw size={13}/> {query.isFetching?'Atualizando…':'Atualizar'}
      </button></div>
    {query.isError && <p role="status">Falha na consulta de tráfego.{data?' Exibindo a consulta anterior.':''}</p>}
    {data && <>
      <p>{data.visitors ? data.visitors+' visitantes distintos observados':'Sem visitantes identificados'} · {data.tracked ? data.sessions+' sessões':'Sem contagem de sessões'}</p>
      <p className="text-primary-400">{data.leads} visitantes com lead · {data.checkouts} com checkout iniciado</p>
      <details><summary className="cursor-pointer py-1">{data.paths.length} vendas com jornada vinculada</summary>
        <p className="my-2 text-text-muted">Primeira origem observada hoje no mesmo navegador e etapas registradas antes do pagamento. O arco ilustra a região da venda. Visitas e leads não têm coordenadas.</p>
        <div className="max-h-36 overflow-auto overscroll-contain">{data.paths.map(path=>
          <button key={path.id} type="button" disabled={!path.region} onClick={()=>path.region&&show(path.region)}
            className="block w-full break-words border-t border-current/10 py-2 text-left enabled:hover:text-primary-400">
            {path.source} → venda em {path.minutes||'< 1'} min {path.lead&&'· Lead '} {path.checkout&&'· Checkout '}
            {path.region&&<span className="text-primary-400"> · Ver no globo</span>}
          </button>)}</div>
      </details>
      <p>{data.observed ? data.observed+' publicações pagas com atividade · '+currency(data.spend)+' de gasto registrado':'Sem atividade paga identificada'} · {data.processing} em processamento</p>
      {data.names.length>0 && <p className="break-words">{data.names.join(' · ')}</p>}
      <p className="text-text-muted">{data.limited?'Amostra limitada · ':''}Consulta às {new Date(query.dataUpdatedAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'})} · Visitantes por identificador de navegador</p>
    </>}
    <button type="button" aria-pressed={auto} className="mr-3 rounded-lg p-2 aria-pressed:bg-primary-400/15" onClick={()=>setAuto(!auto)}>{auto?'Pausar atualização':'Atualizar a cada 3 min'}</button>
    <Link className="inline-block text-primary-400" to="/growth">Explorar campanhas e jornadas →</Link>
  </section>;
}

export function RegionInsights({sales,show,unavailable,loading}:{sales:GlobeSale[];show:(region:GlobeSaleRegion)=>void;unavailable:boolean;loading:boolean}){
  const [metric,setMetric]=useState<'cents'|'count'>('cents');
  const regions=useMemo(()=>{
    const groups=new Map<string,{name:string;coords?:GlobeSaleRegion;count:number;cents:number}>();
    for(const sale of sales){
      const coords=sale.regionLat!=null && sale.regionLon!=null ? {lat:sale.regionLat,lon:sale.regionLon}:undefined;
      const name=sale.regionName || (coords ? [coords.lat.toFixed(1),coords.lon.toFixed(1)].join('°, ')+'°' : '');
      if(!name) continue;
      const row=groups.get(name) ?? {name,coords,count:0,cents:0};
      row.coords??=coords;
      row.count++;
      row.cents+=Math.round(sale.amount*100);
      groups.set(name,row);
    }
    return [...groups.values()].sort((a,b)=>b[metric]-a[metric]);
  },[metric,sales]);
  if(loading || unavailable) return <p role="status">{loading?'Consultando regiões…':'Vendas indisponíveis.'}</p>;
  const total=metric==='count'?sales.length:sales.reduce((n,s)=>n+Math.round(s.amount*100),0);
  const identified=regions.reduce((n,r)=>n+r.count,0);
  return <section className="hub-panel w-full min-w-0 p-3 text-xs space-y-2" aria-label="Concentração regional">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <strong>Concentração regional · Hoje</strong>
      <div>{(['cents','count'] as const).map(key=><button key={key} type="button" className="rounded-lg px-2 py-1.5 aria-pressed:text-primary-400 aria-pressed:bg-primary-400/10" aria-pressed={metric===key} onClick={()=>setMetric(key)}>{key==='count'?'Vendas':'Receita'}</button>)}</div>
    </div>
    <p className="text-text-muted">{sales.length ? identified+' de '+sales.length+' pedidos com região. Participação sobre o total do dia. Os pontos mostram o volume de pedidos em até 250 locais com coordenadas.':'Ainda não há vendas confirmadas hoje.'}</p>
    <div className="max-h-40 overflow-auto overscroll-contain">
      {regions.map(row=>{
        const share=total>0 ? row[metric]*100/total : 0;
        return <button type="button" key={row.name} disabled={!row.coords} onClick={()=>row.coords&&show(row.coords)} className="block w-full px-1 py-2 text-left enabled:hover:text-primary-400">
          <span className="flex items-center gap-2">{row.coords&&<Crosshair size={13}/>}<span className="flex-1 truncate">{row.name}</span>{metric==='count'?row.count:currency(row.cents)} · {share.toLocaleString('pt-BR',{maximumFractionDigits:1})}%</span>
          <span className="mt-1 block h-1 rounded-full bg-current/10"><span className="block h-full bg-primary-400 rounded-full" style={{width:share+'%'}}/></span>
        </button>;
      })}
    </div>
    <Link className="inline-block text-primary-400" to="/business?tab=inicio#radar">Ver oportunidades de investimento →</Link>
  </section>;
}

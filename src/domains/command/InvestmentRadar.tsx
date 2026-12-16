import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {currency} from '@/shared/intelligence';
import type {Sale} from './BusinessView';

type Group = {name:string;origin:string;id?:string;paid:number;refunds:number;cents:number;channels:Set<string>;uncertain:boolean};

function groupSales(rows:Sale[]) {
  const groups=new Map<string,Group>();
  for(const row of rows){
    // Basket totals can cover multiple items. Do not allocate them to the first SKU.
    const physical=row.origin==='Físico';
    const id=physical?undefined:row.productId;
    const name=physical?'Canal físico · '+row.channel:row.product;
    const key=JSON.stringify([row.origin,id||name]);
    const group:Group=groups.get(key)??{name,id,origin:row.origin,paid:0,refunds:0,cents:0,channels:new Set<string>(),uncertain:false};
    group.cents+=row.cents;
    if(['returned','chargeback','refunded'].includes(row.status))group.refunds++;
    else if(row.cents>0)group.paid++;
    if(row.channel!=='Sem origem')group.channels.add(row.channel);
    if(row.estimated || !id)group.uncertain=true;
    groups.set(key,group);
  }
  return [...groups.values()].sort((a,b)=>b.cents-a.cents);
}

export default function InvestmentRadar({rows,days,setDays,loading,unavailable,partial}:{
  rows:Sale[];days:number;setDays:(days:number)=>void;loading:boolean;unavailable:boolean;partial:boolean;
}){
  const [margin,setMargin]=useState(30);
  const [showAll,setShowAll]=useState(false);
  const groups=useMemo(()=>groupSales(rows),[rows]);
  const peak=groups[0]?.cents||1;
  const candidates=groups.filter(g=>!partial&&!g.uncertain&&g.paid>=5&&!g.refunds&&g.channels.size>0);
  return <section id="radar" className="hub-panel space-y-4 p-5 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-semibold">Radar de investimento</h3>
      <div>{[1,7,30,90].map(n=><button key={n} type="button" aria-pressed={days===n} className="rounded-lg p-2 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400" onClick={()=>{setDays(n);setShowAll(false);}}>{n===1?'Hoje':n+' dias'}</button>)}</div>
    </div>
    {loading?<p role="status">Consultando vendas…</p>:unavailable?<p role="status">Vendas indisponíveis.</p>:!groups.length?<p className="text-text-muted">Escolha outro período ou registre as primeiras vendas.</p>:<>
      {partial?<p className="text-amber-500">Leitura parcial ou registros inconsistentes. Sugestões de teste suspensas.</p>:
        <p>{candidates.length?'Maior receita elegível para teste · '+candidates[0].name:'Ainda não há produto com evidência suficiente para sugerir um teste.'}</p>}
      <p className="text-xs text-text-muted">O teste exige produto identificado, cinco vendas com datas confirmadas, alguma origem conhecida e nenhum estorno no recorte. Confira os custos e a margem antes de investir.</p>
      <label className="flex flex-wrap items-center gap-3">Margem simulada antes da aquisição
        <input type="range" min={0} max={100} step={1} value={margin} className="accent-primary-400" onChange={e=>setMargin(Number(e.target.value))}/>
        <output>{margin}%</output>
      </label>
      <div className="divide-y divide-current/10">
      {groups.slice(0,showAll?groups.length:5).map(g=><div key={JSON.stringify([g.origin,g.id||g.name])} className="py-3 space-y-2">
        <div className="flex items-start gap-2 justify-between flex-wrap">
          <strong className="break-words">{g.name}</strong><span className="tabular-nums">{currency(g.cents)}</span>
        </div>
        <div className="h-1 rounded-full bg-current/10"><div className="h-full rounded-full bg-primary-400" style={{width:g.cents/peak*100+'%'}}/></div>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-text-muted">
          <span>{g.origin} · {g.paid} vendas · {g.refunds} estornos ou devoluções · {g.channels.size} canais conhecidos</span>
          {g.paid>0&&!g.refunds&&<span>Teto simulado por venda · {currency(Math.round(g.cents*margin/100/g.paid))}</span>}
        </div>
        <Link className="inline-block text-xs text-primary-400" to={g.origin==='Físico'?'/ecommerce':g.id?'/growth?product='+encodeURIComponent(g.id):'/growth'}>
          {g.refunds?'Revisar devoluções':candidates.includes(g)?'Avaliar teste de aquisição':'Conferir dados de origem'} →
        </Link>
      </div>)}
      </div>
      {groups.length>5&&<button type="button" className="text-primary-400" onClick={()=>setShowAll(!showAll)}>{showAll?'Mostrar menos':'Exibir todos'}</button>}
      <p className="text-xs text-text-muted">Teto de aquisição no ponto de equilíbrio = receita média por venda × margem simulada. Para afiliados, a base é a comissão. Pedidos físicos são agrupados por canal porque podem incluir vários itens.</p>
    </>}
  </section>;
}

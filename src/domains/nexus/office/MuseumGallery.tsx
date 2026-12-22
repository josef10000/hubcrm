import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Boxes, ChevronLeft, ChevronRight, History, Landmark, LockKeyhole, Megaphone, Trophy, Users, X } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { growthRequest } from '@/shared/growth/growthApi';
import { brDay, currency, type Intelligence } from '@/shared/intelligence';
import type { HubLink } from '@/shared/hubLinks';
import { HubSelect } from "@/shared/components/HubSelect";
import { declared17,personalEvents,type Declaration,badges17,thresholds, type Museum17, type Heritage } from './heritage17';
import './MuseumGallery.css';

type Sale = { at:number; estimated:boolean; status:string; product:string; origin:string; channel:string; cents:number };
type SalesReport = { sales:Sale[]; partial:boolean; invalid:number; duplicates:number };
type Collection = { partial:boolean; products:{id:string; name:string}[] };
type Campaigns = { partial:boolean; links:HubLink[] };
type ShelfRow = { title:string; note:string; value:string };
const cabinets = [
  { label:'Troféus', icon:Trophy, index:0 }, { label:'Produtos', icon:Boxes, index:5 },
  { label:'Agentes', icon:Users, index:6 }, { label:'Campanhas', icon:Megaphone, index:7 },
  { label:'História', icon:History, index:8 },
];
const targets = thresholds;
const captions = ['1ª venda','R$ 1 mil','R$ 10 mil','R$ 100 mil','R$ 1 milhão'];
const tones = [
  ['#f29761','#ffcf96','#a05041'], ['#62cfbf','#c0f8de','#288685'],
  ['#92bdf0','#ddf4ff','#596fbe'], ['#c9a1eb','#f1daff','#8555be'], ['#ffbf45','#fff4a6','#b36725']
];
const date = (at:number) => new Date(at).toLocaleDateString('pt-BR',{ timeZone:'America/Sao_Paulo' });
const monthLabel = new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'});
const int = (n:number) => n.toLocaleString('pt-BR');
const dayMs = 86400000;

function Cup({index,locked}:{index:number; locked:boolean}) {
  const [metal,shine,shade] = locked ? ['#747c90','#b2becd','#465366'] : tones[index];
  return <svg viewBox="0 0 54 54" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#161a33" d="M8 47h38v4H8zM12 44h30v3H12z"/>
    <path fill="#98604c" d="M13 42h28v6H13z"/><path fill="#e9ae72" d="M13 42h28v2H13z"/>
    <path fill={shade} d="M15 8h24v3h7v13h-4v4h-8v3h-4v6h5v3h3v2H16v-2h3v-3h5v-6h-4v-3h-8v-4H8V11h7z"/>
    <path fill="none" stroke={metal} strokeWidth="3" d="M17 12H9v9h3v4h7m18-13h8v9h-3v4h-7"/>
    <path fill="#203043" d="M11 14h4v7h-2v-2h-2zM39 14h4v5h-2v2h-2z"/>
    <path fill={metal} d="M15 9h22v13h-3v4h-4v3h-7v-2h-4v-4h-4zM26 29h2v8h-2zM20 37h14v3H20z"/>
    <path fill={shine} d="M14 7h26v3H14zM17 12h3v9h-3zM20 21h3v3h-3zM19 37h9v2h-9z"/>
    <path fill={shade} d="M26 12h3v4h4v3h-2v4h-3v-2h-2v2h-3v-4h-2v-3h5z"/>
    <path fill={shine} d="M26 14h2v3h3v1h-3v3h-2v-3h-3v-1h3z"/>
    {!locked && <path className="museum-spark" fill={shine} d="M6 2h2v3h3v2H8v3H6V7H3V5h3zM46 30h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>}
  </svg>;
}

function Honors({report,index,onSelect,record}:{report:SalesReport;index:number;onSelect:(i:number)=>void;record:Museum17['record']}){
  const { wins,total,orders,estimated }=useMemo(()=>{
    let sum=0;
    const wins:Sale[]=[];
    const paid=report.sales.filter(s=>Number.isFinite(s.at)&&Number.isSafeInteger(s.cents)&&s.cents>0&&!['refunded','returned','chargeback'].includes(s.status));
    const rows=paid.filter(s=>!s.estimated).sort((a,b)=>a.at-b.at);
    for(const row of rows){
      sum+=row.cents;
      while(wins.length<targets.length && sum>=targets[wins.length]) wins.push(row);
    }
    return {wins,total:sum,orders:rows.length,estimated:paid.length-rows.length};
  },[report]);
  const limited=report.partial||report.invalid>0;
  useEffect(()=>{
    if(limited||!wins.length)return;
    const keys=['sale','thousand','ten','hundred','million'];
    record(Object.fromEntries(wins.map((sale,i)=>[keys[i],brDay(sale.at)])));
  },[wins,limited,record]);
  const reached=wins[index];
  const goal=targets[index];
  return <>
    <div className="museum-case" role="group" aria-label="Escolha uma conquista">
      {captions.map((name,i)=><button type="button" key={name} aria-pressed={i===index} onClick={()=>onSelect(i)}
        aria-label={name+(wins[i]?' · conquistado':' · pendente')}>
        <Cup index={i} locked={!wins[i]}/><span>{name}</span>
      </button>)}
    </div>
    <section className="museum-honor" aria-live="polite">
      <div className="museum-honor-icon"><Cup index={index} locked={!reached}/></div>
      <div className="min-w-0">
        <p className="flex items-center gap-1">{reached?<Trophy size={14}/>:<LockKeyhole size={14}/>}
          {reached?(limited?'Marco nos dados disponíveis':'Conquista do período'):limited?'Sem confirmação':'A conquistar'}</p>
        <h3>{index===0?'Primeira venda do período':currency(goal)+' em receita'}</h3>
        <p>{reached?(limited?'Consta nos registros disponíveis.':date(reached.at)+' · '+reached.origin+' · '+reached.channel+' · '+currency(reached.cents)):
          limited?'A leitura parcial pode omitir pedidos.':index===0?'A primeira venda com pagamento confirmado libera este troféu.':'Faltam '+currency(goal-total)+' para alcançar o marco.'}</p>
        <progress max={goal} value={Math.min(total,goal)} aria-label="Progresso da conquista"/>
        <p>{currency(total)} · {int(orders)} {orders===1?'venda confirmada':'vendas confirmadas'}</p>
      </div>
    </section>
    <p className="museum-footnote">Vendas digitais e físicas e comissões de afiliados no período, em horário de Brasília. Pedidos estornados ou com data estimada ficam de fora.
      {estimated>0 && ' Datas estimadas excluídas · '+int(estimated)+'.'}
      {limited && ' Leitura parcial. Os marcos podem mudar com a atualização dos registros.'}
      {report.duplicates>0 && ' Pagamentos repetidos foram descontados.'}</p>
  </>;
}

function ranked(rows:{key:string;count:number}[],unit:string):ShelfRow[]{
  const groups=new Map<string,number>();
  for (const {key,count} of rows) if(key&&count>0) groups.set(key,(groups.get(key)??0)+count);
  return [...groups].sort((a,b)=>b[1]-a[1]).map(([title,n])=>({title,value:int(n),note:unit}));
}

function Exhibit({rows,partial,note,empty}:{rows:ShelfRow[];partial:boolean;note:string;empty:string}){
  const [count,show]=useState(12);
  return <section className="museum-exhibit">
    <p>{note}</p>
    {partial&&<p role="status">Consulta parcial. A galeria mostra os registros disponíveis.</p>}
    {rows.length===0?<p className="museum-empty">{empty}</p>:<ol>
      {rows.slice(0,count).map((row,i)=><li key={i}>
        <span className="museum-mark" aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
        <div className="min-w-0"><strong>{row.title}</strong><p>{row.note}</p></div><b>{row.value}</b>
      </li>)}
    </ol>}
    {rows.length>count&&<button type="button" className="hub-button" onClick={()=>show(count+12)}>Mostrar mais</button>}
  </section>;
}

const queryOptions={staleTime:180_000,refetchOnWindowFocus:false,retry:false};
function PersonalEvents({org,uid}:{org:string;uid:string}){
 const key='hub.museum.dates.17:'+JSON.stringify([org,uid])
 const today=brDay(Date.now())
 const [event,choose]=useState<Declaration>('founding')
 const [when,date]=useState(today)
 const [notice,tell]=useState('')
 const [rows,set]=useState(()=>{
 try{return personalEvents(JSON.parse(localStorage.getItem(key)||'{}'),today)}
 catch{return {}}
 })
 function save(next:typeof rows){
 try{
 const confirmed=personalEvents(next,today)
 localStorage.setItem(key,JSON.stringify(confirmed))
 set(confirmed)
 tell('Datas atualizadas neste navegador.')
 }catch{tell('Não foi possível salvar nesta instalação.')}
 }
 return <details className="museum-heritage">
 <summary>Datas informadas pelo proprietário · {Object.keys(rows).length}</summary>
 <p>Registre marcos sem integração automática. Essas datas ficam separadas dos resultados confirmados e podem ser corrigidas.</p>
 <ol>{(Object.keys(rows) as Declaration[]).map(k=><li key={k}><span>{declared17[k]}<small>{rows[k]?.split('-').reverse().join('/')}</small></span>
 <button type="button" aria-label={'Remover data de '+declared17[k]} onClick={()=>save({...rows,[k]:undefined})}><X size={15}/></button></li>)}</ol>
 <form className="flex flex-wrap items-center gap-2 mt-3" onSubmit={e=>{e.preventDefault();save({...rows,[event]:when})}}>
 <HubSelect value={event} aria-label="Marco declarado" onChange={e=>{const k=e.target.value as Declaration;choose(k);date(rows[k]??today)}}>
 {Object.entries(declared17).map(([k,label])=><option key={k} value={k}>{label}</option>)}</HubSelect>
 <input aria-label="Data do marco" type="date" required max={today} value={when} onChange={e=>date(e.target.value)}/>
 <button type="submit">{rows[event]?'Corrigir data':'Registrar data'}</button></form>
 <p role="status">{notice}</p>
 </details>
}
function HeritageDisplay({heritage}:{heritage:Museum17}){
  const entries=Object.keys(badges17) as (keyof Heritage)[];
  const confirmed=entries.filter(k=>heritage.history[k]).sort((a,b)=>heritage.history[a]!.localeCompare(heritage.history[b]!))
  return <details className="museum-heritage">
    <summary>Memória da Hub Symples · {confirmed.length} de {entries.length} marcos</summary>
    <p>Primeira data observada pelo Office ou encontrada nas consultas do museu. As vitrines preservam marcos de períodos já consultados neste navegador. Não representam o faturamento acumulado.</p>
    {heritage.transient&&<p>O navegador não permitiu gravar. Os novos registros duram apenas nesta sessão.</p>}
    <ol>{[...confirmed,...entries.filter(k=>!heritage.history[k])].map(k=><li key={k}>
      {heritage.history[k]?<Trophy size={15}/>:<LockKeyhole size={15}/>}
      <span>{badges17[k]}<small>{heritage.history[k]?.split('-').reverse().join('/')||'Ainda não registrado'}</small></span>
    </li>)}</ol>
  </details>
}
function MuseumData({org,uid,index,onSelect,heritage}:{heritage:Museum17;org:string;uid:string;index:number;onSelect:(i:number)=>void}){
  const [month,choose]=useState(()=>brDay(Date.now()).slice(0,7));
  const [wide,broaden]=useState(false);
  const monthly=index===6||index===8;
  const today=brDay(Date.now());
  const first=Date.parse(month+'-01T00:00:00Z');
  const shift=(n:number)=>{
    const d=new Date(first);
    d.setUTCMonth(d.getUTCMonth()+n);
    return d.toISOString().slice(0,7);
  };
  const last=new Date(Date.parse(shift(1)+'-01T00:00:00Z')-dayMs).toISOString().slice(0,10);
  const to=last<today?last:today;
  const rolling=index<5&&wide;
  const from=rolling?brDay(Date.parse(to+'T00:00:00-03:00')-89*dayMs):month+'-01';
  const sales=useQuery({
    ...queryOptions,queryKey:['business',org,uid,from,to],enabled:index<5,
    queryFn:({signal})=>growthRequest<SalesReport>(org,'business',undefined,{from,to},signal)
  });
  const products=useQuery({
    ...queryOptions,queryKey:['museum-products',org,uid],enabled:index===5,
    queryFn:({signal})=>growthRequest<Collection>(org,'distribution-list',undefined,{},signal)
  });
  const reports=useQuery({
    ...queryOptions,queryKey:['museum-report',org,uid,from,to],enabled:monthly,
    queryFn:({signal})=>growthRequest<Intelligence>(org,'intelligence-range',undefined,{from,to},signal)
  });
  const campaigns=useQuery({
    ...queryOptions,queryKey:['museum-links',org,uid],enabled:index===7,
    queryFn:({signal})=>growthRequest<Campaigns>(org,'links-list',undefined,{},signal)
  });
  const record=heritage.record;
  useEffect(()=>{
    const completion=reports.data?.activity.filter(a=>a.module==='Agentes'&&a.status==='completed'&&Number.isFinite(a.at)).sort((a,b)=>a.at-b.at)[0];
    if(completion)record({team:brDay(completion.at)});
  },[reports.data,record]);
  useEffect(()=>{
    if(campaigns.data?.links.some(l=>l.campaign?.trim()&&l.clicks>0))record({campaign:today});
  },[campaigns.data,record,today]);
  const current=index<5?sales:index===5?products:index===7?campaigns:reports;
  return <>
    <HeritageDisplay heritage={heritage}/>
    {index===8&&<PersonalEvents key={JSON.stringify([org,uid])} org={org} uid={uid}/>}
    {(monthly||index<5)&&<div className="museum-period">
      <button type="button" aria-label="Mês anterior" onClick={()=>choose(shift(-1))}><ChevronLeft size={16}/></button>
      <span>{rolling?[from,to].map(d=>d.split('-').reverse().join('/')).join(' – '):monthLabel.format(first)}</span>
      <button type="button" aria-label="Mês seguinte" disabled={month>=today.slice(0,7)} onClick={()=>choose(shift(1))}><ChevronRight size={16}/></button>
      {index<5&&<button type="button" aria-pressed={wide} onClick={()=>broaden(!wide)}>90 dias</button>}
    </div>}
    {current.isPending?<p className="museum-empty" role="status">Consultando o acervo…</p>:
      current.isError?<div className="museum-empty" role="alert"><p>Não foi possível consultar esta coleção.</p>
        <button type="button" className="hub-button" onClick={()=>void current.refetch()}>Tentar novamente</button></div>:
        <>
          {index<5&&sales.data&&<Honors record={record} report={sales.data} index={index} onSelect={onSelect}/>}
          {index===5&&products.data&&<Exhibit key="products" partial={products.data.partial}
            note="Produtos cadastrados nos catálogos digital e físico da empresa." empty="Nenhum produto disponível no acervo."
            rows={(products.data.products??[]).map(p=>({title:p.name,note:'',value:''}))}/>}
          {index===6&&reports.data&&<Exhibit key={month+'team'} partial={!!reports.data.partial.length}
            note="Execuções concluídas por agente, pela data da última atualização. Até 100 execuções do mês."
            empty="Nenhuma conclusão vinculada a um agente neste mês."
            rows={ranked(reports.data.activity.filter(a=>a.module==='Agentes'&&a.status==='completed')
              .map(a=>({key:a.agent,count:1})),'Execuções concluídas')}/>}
          {index===7&&campaigns.data&&<Exhibit key="campaigns" partial={campaigns.data.partial}
            note="Cliques acumulados nos links do Hub, agrupados pelo nome da campanha UTM."
            empty="Ainda não há cliques vinculados a campanhas."
            rows={ranked(campaigns.data.links.map(l=>({key:l.campaign?.trim(),count:l.clicks})),'Cliques em links')}/>}
          {index===8&&reports.data&&<Exhibit key={month+'history'} partial={!!reports.data.partial.length}
            note="Acontecimentos da empresa, dos mais recentes aos mais antigos." empty="Nenhum evento encontrado neste mês."
            rows={reports.data.activity.map(a=>({title:a.title,note:[a.module,a.agent,a.dateKind].filter(Boolean).join(' · '),value:date(a.at)}))}/>}
        </>}
  </>;
}

export function MuseumGallery({initialIndex,onClose,heritage}:{heritage:Museum17;initialIndex:number;onClose:()=>void}){
  const [index,select]=useState(initialIndex);
  const {orgId,uid,isOwner}=useOrgQueryScope();
  const masked=useHubPrivacy();
  const dialog=useRef<HTMLDialogElement>(null);
  const shelf=useRef<HTMLDivElement>(null);
  const section=index<5?0:index;
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{shelf.current?.scrollTo(0,0);},[section]);
  return <dialog ref={dialog} className="museum-dialog" aria-labelledby="museum-name" data-hub-popup data-dock-suppress="true"
    onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="museum-shell">
      <header><Landmark size={22}/><h2 id="museum-name">Museu do Hub</h2>
        <button type="button" aria-label="Fechar museu" onClick={onClose}><X size={18}/></button></header>
      <nav aria-label="Coleções do museu">
        {cabinets.map(({index:i,label,icon:Icon})=><button type="button" key={i} onClick={()=>select(i)} aria-pressed={section===i}>
          <Icon size={15}/>{label}</button>)}
      </nav>
      <div className="museum-body" ref={shelf}>
        {masked?<p className="museum-empty">**** · Acervo oculto pelo modo privacidade.</p>:
          !orgId||!uid||!isOwner?<p className="museum-empty">O acervo empresarial está disponível para o proprietário.</p>:
          <MuseumData heritage={heritage} org={orgId} uid={uid} index={index} onSelect={select}/>}
      </div>
    </div>
  </dialog>;
}

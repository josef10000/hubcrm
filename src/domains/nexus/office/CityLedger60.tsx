import { ChroniclePanel, type useChronicle } from './ChroniclePanel';
import {kinds70,type Event70} from './simulation70';
import {Timeline70} from './Timeline70';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ChevronRight,MapPinned,Search,X} from 'lucide-react';
import {categories60,districts60,expansion60} from './progression60';
import type {Progress60} from './useProgression60';
import {teamFor} from './team60';
import type {OfficeAgent} from './officeModel';
import {useHubPrivacy} from '@/shared/hooks/useHubPrivacy';
import './CityLedger60.css';

const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const dayLabel=(day:string)=>day.split('-').reverse().join('/');
export function Crew60({leader,size,events}:{leader:OfficeAgent;size:number;events:Event70[]}){
  const privacy=useHubPrivacy();
  return <details className="office-task-card crew60"><summary>Equipe virtual de {leader.name}</summary>
    <p>Simulação local. Só o líder recebe tarefas reais. Até duas pessoas por sala de trabalho, conforme o turno e o espaço.</p>
    {!privacy&&events.filter(e=>e.agentId===leader.id).slice(-3).reverse().map(e=>
      <small key={e.id}>{new Date(e.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · {kinds70[e.kind]}</small>)}
    {teamFor(leader,size).map(member=><div key={member.id}>
      <strong>{member.name}</strong> · {member.role}
      <small>{member.personality} · {privacy?'** – **':member.shift}</small>
    </div>)}
  </details>;
}

export function CityLedger60({progress:p,record}:{progress:Progress60;record:ReturnType<typeof useChronicle>}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [term,search]=useState('');
  const [limit,more]=useState(24);
  const selected=p.products.find(product=>product.id===p.inspecting);
  const level=p.visual.level;
  const next=expansion60[level];
  const close=()=>p.inspect(null);
  useEffect(()=>{
    const el=dialog.current;el?.showModal();
    return ()=>el?.close();
  },[]);
  const filtered=p.products.filter(product=>(product.name+' '+categories60[product.kind]).toLowerCase().includes(term.trim().toLowerCase()));
  const district=p.slots.findIndex(slots=>slots.some(product=>product?.id===selected?.id));
  return <dialog className="hub-panel ledger60" ref={dialog} aria-labelledby="ledger-title" data-hub-popup
    onClick={e=>{if(e.target===e.currentTarget)close();}} onCancel={e=>{e.preventDefault();close();}}>
    <section>
      <header><MapPinned size={21}/><h2 id="ledger-title">Evolução da cidade</h2>
        <button aria-label="Fechar evolução" onClick={close}><X size={19}/></button></header>
      {selected?<article>
        <button onClick={()=>p.inspect('')}><ArrowLeft size={16}/> Todos os produtos</button>
        {selected.cover&&/^https:\/\//.test(selected.cover)&&<img src={selected.cover} alt="" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;}}/>}
        <small>{categories60[selected.kind]} · {level&&district>=0?districts60[district]:'Vitrine da cidade'}</small>
        <h3>{selected.name}</h3>
        {selected.stage38!==undefined&&<p>{['Vitrine inicial','Primeira venda · jardineiras','Dez vendas · marquise iluminada','Cinquenta vendas · segundo piso','Duzentas vendas · cobertura verde'][selected.stage38]}<br/>{selected.observed38} vendas observadas neste navegador · soma dos maiores totais diários vistos, não contábil.</p>}
        <p>Resultados de {dayLabel(p.data?.period??'')} · Brasília</p>
        <dl>{[['Vendas',selected.sales],['Receita',selected.revenue===undefined?undefined:money.format(selected.revenue)],['Visitas',selected.visits],['Checkouts',selected.checkouts]].map(([title,value])=>
          <div key={title}><dt>{title}</dt><dd>{value??'—'}</dd></div>)}</dl>
        {selected.campaign&&<strong>Campanha ativa</strong>}
        <small>O traço indica que não há medição disponível.</small>
      </article>:<>
        <h3>{districts60[level-1]??'Centro local'}</h3>
        {p.data?<><p>{p.products.length} produtos e sites ativos · {16+level} locais</p>
        {next?<><progress max={next} value={p.products.length} aria-label="Progresso da expansão"/>
          <small>Próxima expansão · {districts60[level]} com {next} ativos</small></>:<small>Metrópole completa</small>}
        <dl>{[['Vendas',p.data.sales],['Visitas',p.data.traffic],['Campanhas',p.data.campaigns]].map(([name,n])=>
          <div key={name}><dt>{name}</dt><dd>{n??'—'}</dd></div>)}</dl>
        <small>{dayLabel(p.data.period)} · Brasília · Traço indica dado indisponível</small></>:<p>Dados da empresa indisponíveis no momento.</p>}
        <ChroniclePanel record={record}/><Timeline70 p={p} record={record.c}/>
        {p.data&&<><label><Search size={16}/><input type="search" placeholder="Buscar produto ou tipo" aria-label="Buscar produto ou tipo" value={term} onChange={e=>{search(e.target.value);more(24);}}/></label>
        {filtered.slice(0,limit).map(product=><button className="ledger60-item" key={product.id} onClick={()=>p.inspect(product.id)}>
          <span>{product.name}<small>{categories60[product.kind]}</small></span><ChevronRight size={16}/></button>)}
        {!filtered.length&&<p>Nenhum produto encontrado.</p>}
        {filtered.length>limit&&<button onClick={()=>more(limit+24)}>Mostrar mais</button>}</>}
      </>}
    </section>
  </dialog>;
}

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '@auth';
import { brDay, currency } from '@/shared/intelligence';
import { growthRequest } from '@/shared/growth/growthApi';
import type { ArchiveResponse, DayArchive } from '@/shared/dayArchive';
import { ArchiveComparison } from './components/ArchiveComparison';
import { Camera, History } from 'lucide-react';

function missionLog(org:string, uid:string, day:string) {
  if(!uid)return [];
  try {
    const missions=JSON.parse(localStorage.getItem(JSON.stringify(['hub.missions.v1',org,uid]))??'[]') as
      {title:string; log:{at:number;text:string}[]}[];
    return missions.flatMap(m=>m.log.filter(entry=>brDay(entry.at)===day)
      .map(entry=>({...entry,title:m.title}))).sort((a,b)=>b.at-a.at);
  }catch{return [];}
}

const clock=(at:number)=>new Date(at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',timeStyle:'short'});
export function ArchivePanel({org,day}:{org:string;day:string}){
  const uid=useAuth().user?.uid??'';
  const [compare,toggle]=useState(false);
  const [term,search]=useState('');
  const client=useQueryClient();
  const options=(date:string)=>({
    queryKey:['daily-archive',org,uid,date],
    queryFn:({signal}:{signal:AbortSignal})=>growthRequest<ArchiveResponse>(org,'archive-day',undefined,{day:date},signal),
    staleTime:90000, retry:false
  });
  const current=useQuery(options(day));
  const last=brDay(Date.parse(day+'T00:00:00-03:00')-1);
  const [base,setBase]=useState(last);
  const [draft,setDraft]=useState(last);
  const valid=base<=last&&base.length===10;
  const previous=useQuery({...options(base),enabled:compare&&valid});
  const capture=useMutation({
    mutationFn:()=>growthRequest<DayArchive>(org,'archive-create',{}),
    onSuccess:record=>client.setQueryData<ArchiveResponse>(options(record.day).queryKey,old=>({snapshot:record,closing:old?.closing??null}))
  });
  const local=missionLog(org,uid,day);
  const snapshot=current.data?.snapshot;
  const closing=current.data?.closing;
  return <section className="hub-panel space-y-4 p-5 text-sm">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 font-semibold"><History size={18}/> Empresa em {day.split('-').reverse().join('/')}</h3>
      {(snapshot||closing) && <button className="hub-button" aria-pressed={compare} onClick={()=>toggle(!compare)}>{compare?'Encerrar comparação':'Comparar datas'}</button>}
    </header>
    {compare&&<div className="space-y-3">
      <form className="flex flex-wrap items-center gap-2" onSubmit={event=>{event.preventDefault(); setBase(draft)}}>
        <label>Data base <input className="rounded-lg border border-current/15 bg-transparent p-2" type="date" required max={last} value={draft} onChange={event=>setDraft(event.target.value)}/></label>
        <button className="hub-button" disabled={!draft||draft>last||draft===base}>Aplicar</button>
      </form>
      <p role="status">{!valid?'Escolha uma data anterior.':previous.isPending?'Consultando arquivo…':previous.isError?'Falha ao consultar a data base.':'Base de '+base.split('-').reverse().join('/')+(previous.data?.snapshot?' · Captura das '+clock(previous.data.snapshot.at):' · Sem captura')}</p>
      {valid&&previous.data&&current.data&&<ArchiveComparison prior={previous.data} current={current.data}/>}
    </div>}
    {closing&&<div className="rounded-xl border border-current/10 p-3">
      <strong>Fechamento registrado em {new Date(closing.readAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</strong>
      <p>{currency(closing.metrics.cents)} · {closing.metrics.orders} vendas · {closing.metrics.refunds} estornos e devoluções</p>
      <p>{closing.traffic ? closing.metrics.sessions+' sessões · '+closing.metrics.checkouts+' checkouts · '+(closing.metrics.sessions?(100*closing.metrics.digital/closing.metrics.sessions).toLocaleString('pt-BR',{maximumFractionDigits:2})+' pedidos digitais por 100 sessões':'Sem base para conversão'):'Tráfego sem registro'}</p>
      {closing.partial.length>0&&<small>Fechamento parcial · {closing.partial.join(' · ')}</small>}
    </div>}
    {current.isPending?<p>Consultando arquivo…</p>:current.isError?<button onClick={()=>void current.refetch()}>Consulta indisponível · Tentar novamente</button>:!snapshot?
      <div className="space-y-3"><p>Sem captura nesta data. A linha do tempo mostra os eventos disponíveis.</p>
      {day===brDay(Date.now())&&<button disabled={capture.isPending} className="hub-button flex gap-2" onClick={()=>capture.mutate()}><Camera size={16}/>Guardar estado de hoje</button>}
      {capture.isError&&<p role="alert">Falha ao guardar a captura.</p>}</div>:
      <>
        <p className="text-text-muted">Captura das {clock(snapshot.at)} de Brasília · Até 50 registros por área. A comparação considera somente os campos exibidos.</p>
        <input type="search" aria-label="Buscar na captura" value={term} onChange={e=>search(e.target.value)} className="w-full rounded-xl border border-current/15 bg-transparent p-2" placeholder="Buscar um produto, agente ou projeto…"/>
        <div className="grid items-start gap-3 md:grid-cols-2">
          {snapshot.groups.map(group=>{
            const prior=compare&&valid?previous.data?.snapshot?.groups.find(g=>g.label===group.label):undefined;
            const complete=prior&&!prior.partial&&!group.partial&&!group.unavailable&&!prior.unavailable;
            const rows=group.rows.map(row=>{
              const before=prior?.rows.find(item=>item.id===row.id);
              const change=before ? before.state!==row.state||before.name!==row.name||before.detail!==row.detail?'Antes · '+[before.name,before.state,before.detail].filter(Boolean).join(' · '):'':complete?'Novo na captura':'';
              return {...row,change};
            });
            if(complete)for(const item of prior.rows)if(!group.rows.some(row=>row.id===item.id))rows.push({...item,change:'Apenas na data base'});
            const matches=rows.filter(item=>Object.values(item).join(' ').toLowerCase().includes(term.trim().toLowerCase()));
            if(term&&!matches.length)return null;
            return <details key={group.label+Boolean(term)} open={!!term||undefined} className="rounded-xl border border-current/10 p-3">
              <summary className="cursor-pointer font-medium">{group.label} · {group.unavailable?'Indisponível':group.rows.length+(group.partial?' · Parcial':'')}{matches.some(m=>m.change)&&<span className="ml-2 text-primary-400">Alterações</span>}</summary>
              {matches.map(item=><div key={item.id} className="mt-2 break-words border-t border-current/10 pt-2">
                <strong>{item.name}</strong><p className="text-text-muted">{[item.state,item.detail].filter(Boolean).join(' · ')}</p>
                {item.change&&<p className="text-primary-400">{item.change}</p>}
              </div>)}
            </details>;
          })}
        </div>
      </>}
    <details><summary className="cursor-pointer">Missões deste navegador · {local.length} eventos</summary>
      {local.map((event,i)=><p key={i} className="py-2">{clock(event.at)} · {event.title} · {event.text}</p>)}
    </details>
    <Link className="text-primary-400" to="/personal-finance?section=investments#wealth">Consultar patrimônio no Financeiro Pessoal →</Link>
  </section>;
}

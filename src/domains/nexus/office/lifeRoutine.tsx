import { nextStamp, disposeCredits, restorePocket, stampCount, outings } from './world12/pocket17';
import { clubSchedule,circles,lifeProfile,lifeSeed } from './lifeProfile';
import { wardrobeOptions } from '../officeArt/wardrobe';
import {outdoorKey} from './outside45';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import {visitLabels,connectPair,noteVisit,readMemories,weekend,favorites,gather,mood,destination,duty,resumeRoutine,free,projectTeam,titles,type Lives,type Routine} from './lifeCycle';
import {planOfficeLife} from './useOfficeLife';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';

export function useLifeRoutine(scope:string,agents:OfficeAgent[],floors:OfficeFloor[],live:boolean,active:boolean,storm=false) {
  const input=useRef({agents,floors,live,storm});
  useEffect(()=>{input.current={agents,floors,live,storm};},[agents,floors,live,storm]);
  const [state,setState]=useState<{scope:string;lives:Lives}>({scope:'',lives:{}});
  useEffect(()=>{
    if(!active||!scope) return;
    const key='office.life.v1:'+scope;
    let lives:Lives={};
    try {
      const previous=JSON.parse(localStorage.getItem(key)||'{}');
      for(const agent of input.current.agents){
        const record=previous?.[agent.id];
        if(record && typeof record.contacts==='object' && record.contacts && Object.hasOwn(titles,record.stop)
          && [record.energy,record.fun,record.hunger,record.hygiene,record.round].every(Number.isFinite)){
          const habits=Array.isArray(record.habits)?record.habits.filter((d:NonNullable<Routine['habits']>[number])=>
            Number.isInteger(d?.day)&&Array.isArray(d.choices)&&d.choices.every(k=>Object.hasOwn(titles,k))).slice(-28):[];
          const value=(v:number)=>Number.isFinite(v)?Math.min(100,Math.max(0,v)):65;
          lives[agent.id]={...record,pocket:restorePocket(record.pocket,Date.now()),hydration:value(record.hydration),social:value(record.social),
            memories:readMemories(record.memories,Date.now()),habits,recent:Array.isArray(record.recent)?record.recent.slice(0,3):[]};
        }
      }
    } catch { /* New local session */ }
    let ticks=0;
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(lives));}catch{/* Session only */}};
    function advance(){
      if(document.hidden)return;
      const {agents,floors,live,storm}=input.current;
      const now=Date.now();
      const next:Lives={};
      for(const a of agents){
        const home=floors.find(f=>f.id===a.floorId);
        const sites=floors.filter(f=>f.operationId===home?.operationId);
        const options=new Set(sites.filter(f=>!storm||!outdoorKey(f.areas)).map(destination));
        if(storm&&free(a)&&lives[a.id]&&!options.has(lives[a.id].stop)){
          const shelter=options.has('cafe')?'cafe':options.has('library')?'library':'base';
          lives[a.id]={...lives[a.id],stop:shelter,since:now};
        }
        next[a.id]=resumeRoutine(a,lives[a.id],now,options);
      }
      gather(agents,lives,next,floors,now);
      for(const a of agents){
        const r=next[a.id];
        // Preserve personal collections through reassignments and long absences.
        r.pocket=lives[a.id]?.pocket;
        if(free(a)){
          r.pocket=disposeCredits(r.pocket,now,r.since,r.stop);
          next[a.id]=noteVisit(r,now);
        }
      }
      if(++ticks%6===0){
        const visitors=projectTeam(agents,next,floors,live);
        for(const f of floors){
          const team=visitors.filter(a=>a.floorId===f.id && free(a));
          if(team.length<2)continue;
          const poses=planOfficeLife(team,f.areas,f.props??[],true,now);
          const seen=new Set<string>();
          for(const [id,pose] of poses){
            const friend=pose.partner??team.find(a=>{
              const other=poses.get(a.id);
              if(!other||a.id===id||other.moving||pose.moving)return false;
              return (pose.propId && pose.propId===other.propId)||
                (next[id].stop!=='base' && Math.hypot((pose.x-other.x)*10,(pose.y-other.y)*6.4)<165);
            })?.id;
            if(!friend || !poses.has(friend) || !team.some(member=>member.id===friend))continue;
            const pair=JSON.stringify([id,friend].sort());
            if(seen.has(pair))continue;
            seen.add(pair);
            connectPair(next,id,friend,now);
          }
        }
      }
      lives=next;
      setState({scope,lives});
      if(ticks%6===0)save();
    }
    const visibility=()=>{if(document.hidden)save();else advance();};
    document.addEventListener('visibilitychange',visibility);
    advance();
    const timer=window.setInterval(advance,5000);
    window.addEventListener('pagehide',save);
    return ()=>{document.removeEventListener('visibilitychange',visibility);window.clearInterval(timer);window.removeEventListener('pagehide',save);save();};
  },[scope,active]);
  const lives=state.scope===scope && active ? state.lives : {};
  const display = useMemo(()=>active ? projectTeam(agents,lives,floors,live):agents,[agents,lives,floors,live,active]);
  return {agents:display,lives};
}

export function LifeStats({agent,agents,life}:{agent:OfficeAgent;agents:OfficeAgent[];life:Routine}){
  const masked=useHubPrivacy();
  const profile=lifeProfile(agent);
  const moments=(life.memories??[]).slice(0,5);
  const friends=Object.entries(life.contacts).filter(([,count])=>count>=2).sort((a,b)=>b[1]-a[1]).map(([id])=>agents.find(a=>a.id===id)?.name).filter(Boolean).slice(0,3);
  return <details className="office-task-card">
    <summary>Modo Vida · {free(agent)?titles[life.stop]:'Rotina em pausa'}</summary>
    <p>{weekend(Date.now())?'Rotina de fim de semana':duty(agent,Date.now())?'No expediente':'Fora do expediente'} · Simulação local</p>
    {masked?'****':<>
      {Object.entries({'Energia':life.energy,'Saciedade':100-life.hunger,'Diversão':life.fun,'Higiene':life.hygiene,'Hidratação':life.hydration,'Convívio':life.social}).map(([label,n])=>
        <label key={label} className="flex items-center justify-between gap-2 text-xs">{label}<progress className="h-2 w-24 accent-primary-400" max={100} value={n}/></label>)}
      <p>Humor · {mood(life)}</p>
      {life.pocket&&<details className="mt-2">
        <summary>Passaporte · {life.pocket.balance} créditos virtuais</summary>
        <p>Próximo carimbo · {nextStamp(lifeSeed(agent.id),life.pocket)?.[2]??'Passaporte completo'}</p>
        <p>{stampCount(life.pocket.stamps)} de {outings.length} carimbos · +5 créditos a cada quatro lugares diferentes.</p>
        <progress className="w-full accent-primary-400" max={outings.length} value={stampCount(life.pocket.stamps)}/>
        <p>Simulação local · +14 créditos a cada 15 minutos ao voltar ao lazer, até 99. Sem valor financeiro.</p>
        {life.pocket.log.length>0&&<ol>{life.pocket.log.map((id,i)=><li className="flex justify-between text-xs" key={i}><span>{outings[id][2]}</span><span>−{outings[id][1]}</span></li>)}</ol>}
      </details>}
      <details className="mt-2">
        <summary>Preferências e estilo</summary>
        <p>{profile.food} · {titles[profile.sport]} · Leitura de {profile.reading.toLowerCase()}</p>
        <p>Local favorito · {titles[profile.favorite]}</p>
        <p>Interesses em comum · {circles[profile.circle]} · {['','Seg','Ter','Qua','Qui','Sex'][clubSchedule[profile.circle]]} 18h30–19h30</p>
        <p>Passo {({slow:'lento',normal:'regular',fast:'rápido'})[profile.pace]} · Gestos {wardrobeOptions.gesture[profile.gesture].toLowerCase()} · {wardrobeOptions.topStyle[profile.topStyle]}</p>
      </details>
      <p>Hábitos das últimas quatro semanas · {favorites(life).slice(0,3).map(k=>titles[k]).join(', ')||'Conhecendo os ambientes'}</p>
      <p>Amizades · {friends.join(', ')||'Conhecendo a equipe'}</p>
      {moments.length>0 && <details className="mt-2">
        <summary>Memórias recentes</summary>
        <ol className="space-y-1 py-2 text-xs">
          {moments.map((moment,index)=>{
            const friend=agents.find(a=>a.id===moment.withId);
            const stamp=new Date(moment.at).toLocaleString('pt-BR',{weekday:'short',hour:'2-digit',minute:'2-digit'});
            return <li key={index}><time dateTime={new Date(moment.at).toISOString()}>{stamp}</time> · {moment.shop?visitLabels[moment.shop]:titles[moment.stop]}{friend?' com '+friend.name:''}</li>;
          })}
        </ol>
        <p>Últimos encontros e passeios simulados neste dispositivo.</p>
      </details>}
    </>}
  </details>;
}

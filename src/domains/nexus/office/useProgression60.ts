import {building70,stageMap70,mergeDays70,eventPulses70,type Event70} from './simulation70';
import {useCityStream70} from './useCityStream70';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useOrgQueryScope} from '@/hooks/queries/useOrgQueryScope';
import {useHubPrivacy} from '@/shared/hooks/useHubPrivacy';
import {useCityData60} from './useCityData60';
import {saveDay60,loadHistory60,level60,storefronts60,facade60,type Snapshot60} from './progression60';
import type {CityVisual60} from './cityTypes60';

export function useProgression60(org:string|null|undefined,localDay:string,saleUntil:number,goals:number,loaded:boolean){
  const {isOwner,orgId,uid}=useOrgQueryScope();
  const privacy=useHubPrivacy();
  const enabled=!!(loaded&&org&&org===orgId&&uid&&isOwner&&!privacy);
  const key=enabled?'office.progress.60.'+JSON.stringify([orgId,uid]):'';
  const response=useCityData60(enabled);
  const data=enabled?response:undefined;
  const day=data?.period??localDay;
  const products=useMemo(()=>data?.products?.filter(p=>p.active)??[],[data]);
  const [stored,write]=useState<{key:string;history:Snapshot60[]}>({key:'',history:[]});
  const history=useMemo(()=>key===stored.key?stored.history:key?loadHistory60(key):[],[key,stored]);
  const last=useRef<{key:string;day:string;ids:Set<string>;goals:number;shipped?:number;received?:number;sales?:number}|undefined>(undefined);
  const [pulse,setPulse]=useState<{key:string;events:CityVisual60['events']}>({key:'',events:{}});
  useEffect(()=>{
    if(!data||!key){last.current=undefined;return;}
    const prev=last.current;
    const ids=new Set(products.map(p=>p.id));
    const now=Date.now();
    const events:CityVisual60['events']={};
    if(prev?.key===key){
      if(products.some(p=>!prev.ids.has(p.id)))events.launch=now;
      if(goals>prev.goals)events.goal=now;
      if(prev.day===day){
        for(const field of ['received','shipped'] as const){
          if((data[field]??0)>(prev[field]??Infinity))events[field]=now;
        }
        if((data.sales??0)>(prev.sales??Infinity)){
          events.sale=now;
          const earlier=history.filter(r=>r.day<day && r.sales!==undefined);
          if(earlier.length&&earlier.every(r=>r.sales!<data.sales!))events.record=now;
        }
      }
    }
    last.current={key,day,ids,goals,received:data.received,shipped:data.shipped,sales:data.sales};
    if(Object.keys(events).length)setPulse(old=>({key,events:{...(old.key===key?old.events:{}),...events}}));
    const next=saveDay60(history,{day,products:ids.size,sales:data.sales,goals});
    if(next!==history){
      write({key,history:next});
      try{localStorage.setItem(key,JSON.stringify(next));}catch{/* keep this session */}
    }
  },[key,data,products,history,day,goals]);
  const events={...(pulse.key===key?pulse.events:{})};
  if(enabled&&saleUntil>0)events.sale=Math.max(events.sale??0,saleUntil-2600);
  const observed:Event70[]=Object.entries(events).map(([kind,at])=>({kind:kind as Event70['kind'],at,id:kind+'-'+at}));
  const localLevel=Math.max(history.at(-1)?.level??0,level60(products.length));
  const stream=useCityStream70(key,orgId,!!data?.connected,observed,localLevel,!!data);
  const combined=useMemo(()=>mergeDays70(history,stream.log.days),[history,stream.log.days]);
  const level=Math.max(localLevel,combined.at(-1)?.level??0);
  const stages=useMemo(()=>stageMap70(stream.log.events),[stream.log.events]);
  const rows=useMemo(()=>{
    const construction=data?.products.filter(p=>!p.active&&(stages.get(p.id)??6)<5).map(p=>({...p,active:true}))??[];
    return storefronts60([...products,...construction],level);
  },[products,data,stages,level]);
  const [page,setPage]=useState(0);
  const [inspecting,inspect]=useState<string|null>(null);
  useEffect(()=>{
    if(!enabled)setPage(0);
    if(!enabled||inspecting!==null||rows.every(group=>group.length<=3))return;
    const timer=setInterval(()=>{if(!document.hidden)setPage(n=>n+1);},12000);
    return ()=>clearInterval(timer);
  },[enabled,rows,inspecting]);
  const slots=rows.map(group=>facade60(group,page));
  useEffect(()=>{inspect(null);},[key]);
  const now=Date.now()+stream.offset;
  const plots=slots.map((row,i)=>row.map(p=>({
    stage:p&&stages.has(p.id)?stages.get(p.id)!:building70(stream.log.starts[i],now),
    name:p?.name,visits:p?.visits,checkouts:p?.checkouts,sales:p?.sales
  })));
  const remote=eventPulses70(stream.log.events,stream.offset);
  for(const kind of Object.keys(remote) as (keyof typeof events)[])events[kind]=Math.max(events[kind]??0,remote[kind]??0);
  const visual:CityVisual60={offset:stream.offset,integrationFailed:!!data?.connected&&stream.failed,level,events,plots,signs:slots.map(row=>row.map(p=>p?.name??'')),
    campaign:products.find(p=>p.campaign)?.name??(data?.campaigns?'Campanha ativa':undefined),
    crowd:Math.min(3,Math.ceil(Math.log10(1+(data?.traffic??0))))};
  return {enabled,data,products,visual,history:combined,stream,slots,inspecting:enabled?inspecting:null,inspect};
}
export type Progress60=ReturnType<typeof useProgression60>;

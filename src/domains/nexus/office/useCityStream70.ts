import {useEffect,useState} from 'react';
import {growthRequest} from '@/shared/growth/growthApi';
import {initial70,mergeDays70,mergeEvents70,parseJournal70,type Journal70,type Event70} from './simulation70';

type Ticket={enabled:boolean;url?:string;ticket?:string};
type State={scope:string;online:boolean;failed:boolean;offset:number;log:Journal70};
const empty=():State=>({scope:'',online:false,failed:false,offset:0,log:initial70()});
export function useCityStream70(scope:string,org:string|undefined,enabled:boolean,observations:Event70[],level:number,ready:boolean){
  const [state,setState]=useState<State>(empty);
  useEffect(()=>{
    if(!scope){setState(empty());return;}
    let log=initial70();
    const storageKey=scope+'.journal';
    try{log=parseJournal70(JSON.parse(localStorage.getItem(storageKey)??'{}'));}catch{/* offline session */}
    setState({...empty(),scope,log});
    if(!org||!enabled)return;
    let stopped=false,socket:WebSocket|undefined,cursor=0,timer=0,retries=0;
    const controller=new AbortController();
    function retry(){
      if(stopped)return;
      setState(prev=>prev.scope===scope?{...prev,online:false,failed:true}:prev);
      clearTimeout(timer);
      timer=window.setTimeout(connect,Math.min(60000,2000*2**Math.min(retries++,5)));
    }
    async function connect(){
      if(stopped||!org)return;
      try{
        const auth=await growthRequest<Ticket>(org,'city-ticket',{}, {},controller.signal);
        if(stopped||!auth.enabled)return;
        if(!auth.url?.startsWith('wss://')||!auth.ticket)return retry();
        const url=new URL(auth.url);
        url.searchParams.set('orgId',org);url.searchParams.set('after',String(cursor));
        const current=new WebSocket(url,['city.v1','ticket.'+auth.ticket]);
        socket=current;
        current.onclose=retry;
        current.onerror=()=>current.close();
        current.onmessage=event=>{
          if(stopped||current!==socket)return;
          try{
            const payload=JSON.parse(event.data);
            if(payload.orgId!==org||!Number.isSafeInteger(payload.cursor)||payload.cursor<0||!Number.isSafeInteger(payload.serverTime))return current.close();
            cursor=payload.cursor;retries=0;
            const batch=parseJournal70(payload);
            const offset=payload.serverTime-Date.now();
            setState(prev=>prev.scope!==scope?prev:{...prev,online:true,failed:false,offset,log:{...prev.log,
              events:mergeEvents70(prev.log.events,batch.events),days:mergeDays70(batch.days,prev.log.days)}});
          }catch{current.close();}
        };
      }catch{retry();}
    }
    void connect();
    return ()=>{stopped=true;controller.abort();clearTimeout(timer);socket?.close();};
  },[scope,org,enabled]);
  useEffect(()=>{
    if(!scope||!ready)return;
    setState(prev=>{
      if(prev.scope!==scope)return prev;
      const events=mergeEvents70(prev.log.events,observations);
      const starts=prev.log.starts.slice();
      while(starts.length<level)starts.push(prev.log.starts.length||observations.some(e=>e.kind==='launch')?Date.now()+prev.offset:0);
      if(starts.length===prev.log.starts.length&&events.length===prev.log.events.length&&events.every((e,i)=>e.id===prev.log.events[i].id))return prev;
      return {...prev,log:{...prev.log,events,starts}};
    });
  },[scope,ready,level,observations,state.scope,enabled]);
  useEffect(()=>{
    if(!scope||state.scope!==scope)return;
    try{localStorage.setItem(scope+'.journal',JSON.stringify(state.log));}catch{/* session only */}
  },[state.log,state.scope,scope]);
  return scope&&state.scope===scope?state:empty();
}

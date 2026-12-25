import {localMoment} from './moments19';
import {direct70} from './director70';
import { useEffect, useRef, useState } from 'react';
import type { OfficeAgent, OfficeFloor, OfficeViewMode } from './officeModel';

export type RotationOrder = 'life'|'operation'|'cinematic'|'random' | 'sequence' | 'smart' | 'documentary' | 'executive' | 'relax';
type Tour = {
  signals?:import('./cityTypes60').CityVisual60['events'];rain?:boolean;
  agents:OfficeAgent[];
  events?:{agentId?:string;occurredAt:number}[];
  live:boolean;
  saleUntil:number;
  blocked:boolean;
};

export function chooseShot(order:RotationOrder,floors:OfficeFloor[],index:number,tour:Tour,turn:number,lastId:string):{floor:string;agent?:string}{
  const next = floors[(index+1)%floors.length];
  const current = floors[index].id;
  if(order==='random') return {floor:floors[(index+1+Math.floor(Math.random()*(floors.length-1)))%floors.length].id};
  if(order==='sequence'||order==='relax')return {floor:next.id};
  const team=tour.agents.filter(a=>a.status!=='offline' && floors.some(f=>f.id===a.floorId));
  if(order==='life'||order==='operation'||order==='cinematic'){
    const busy=(a:OfficeAgent)=>tour.live && ['working','blocked','review'].includes(a.status);
    const shots=team.filter(a=>order==='operation'?busy(a):order==='life'?a.status==='idle'||a.status==='break':true);
    if(order==='cinematic'&&turn%2===0)return {floor:next.id};
    if(!shots.length)return {floor:next.id};
    const ordered=shots.sort((a,b)=>Number(busy(b))-Number(busy(a))||a.id.localeCompare(b.id));
    const selected=ordered[(ordered.findIndex(a=>a.id===lastId)+1)%ordered.length];
    return {agent:selected.id,floor:selected.floorId};
  }
  if(order==='documentary'&&team.length){
    const cast=team.slice().sort((a,b)=>a.id.localeCompare(b.id));
    const actor=cast[(cast.findIndex(a=>a.id===lastId)+1)%cast.length];
    return {floor:actor.floorId,agent:actor.id};
  }
  const now=Date.now();
  const sale=tour.saleUntil>0 && now<tour.saleUntil+30000;
  if(sale && turn%2===0){
    const finance=floors.find(f=>f.id!==current && f.areas.some(a=>a.id==='finance'||a.decor==='finance'));
    if(finance)return {floor:finance.id};
  }
  const recent=(tour.events??[]).filter(e=>e.occurredAt<=now && e.occurredAt>=now-300000);
  const candidates=team.filter(a=>a.floorId!==current).map(a=>{
    const latest=recent.reduce((at,event)=>event.agentId===a.id?Math.max(at,event.occurredAt):at,0);
    const work=tour.live && ['working','review','blocked'].includes(a.status);
    const group=team.filter(b=>b.floorId===a.floorId).length;
    const score=(work?10:0)+(latest?5+(latest-now)/300000:0)+(order==='smart'?Math.min(4,group):0);
    return {floor:a.floorId,agent:a.id,score};
  }).filter(s=>s.score>0).sort((a,b)=>b.score-a.score);
  if(!candidates.length || (order==='smart' && turn%5===4))return {floor:next.id};
  const best=candidates.filter(s=>s.score>=candidates[0].score-1);
  return best[turn%best.length];
}

export function useOfficeFullscreen(floors: OfficeFloor[], activeFloorId?: string, tour?:Tour) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [mode, setMode] = useState<OfficeViewMode>('floor');
  const [rotationSeconds, setRotationSeconds] = useState(17);
  const [rotationOrder, setRotationOrder] = useState<RotationOrder>('cinematic');
  const [paused, setPaused] = useState(false);
  const [focusedFloorId, setFocusedFloorId] = useState('');
  const fullscreen = nativeFullscreen || fallbackFullscreen;
  const [tourAgentId, setTourAgentId]=useState('');
  const turn=useRef(0);
  const latest=useRef({floors,tour,tourAgentId});
  useEffect(()=>{latest.current={floors,tour,tourAgentId};},[floors,tour,tourAgentId]);
  useEffect(()=>{
    turn.current=0;
    const {floors:deck,tour:feed}=latest.current;
    if(fullscreen && mode==='rotate-floors' && feed && deck.length && ['life','operation'].includes(rotationOrder)){
      const shot=chooseShot(rotationOrder,deck,0,feed,0,'');
      if(shot.agent){
        setTourAgentId(shot.agent);
        setFocusedFloorId(shot.floor);
        return;
      }
    }
    setTourAgentId('');
  },[fullscreen,mode,rotationOrder,floors[0]?.operationId,floors[0]?.id]);


  useEffect(() => {
    const page = pageRef.current;
    if (!page || !fullscreen || controlsOpen || mode === 'all-floors') return;
    let timer: number;
    function wake() {
      page?.removeAttribute('data-immersive');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => page?.setAttribute('data-immersive', ''), 2600);
    }
    wake();
    const events = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel'];
    events.forEach(name => page.addEventListener(name, wake));
    return () => {
      window.clearTimeout(timer);
      page.removeAttribute('data-immersive');
      events.forEach(name => page.removeEventListener(name, wake));
    };
  }, [fullscreen, controlsOpen, mode]);

  useEffect(() => {
    function handleFullscreenChange() {
      setNativeFullscreen(document.fullscreenElement === pageRef.current);
      setControlsOpen(false);
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!fallbackFullscreen) return;
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      setFallbackFullscreen(false);
      setControlsOpen(false);
    }
    document.addEventListener('keydown', closeWithEscape);
    return () => document.removeEventListener('keydown', closeWithEscape);
  }, [fallbackFullscreen]);

  // Live updates can replace floor objects without changing their order.
  const floorIds = JSON.stringify(floors.map(floor => floor.id));
  const currentIndex = Math.max(0, floors.findIndex(floor => floor.id === focusedFloorId));
  // Follow a documentary subject between floors without restarting their allotted time.
  useEffect(()=>{
    if(!['life','operation','documentary'].includes(rotationOrder)||!tourAgentId||paused||!fullscreen||mode!=='rotate-floors')return;
    const location=tour?.agents.find(a=>a.id===tourAgentId && a.status!=='offline')?.floorId;
    if(location && floors.some(f=>f.id===location))setFocusedFloorId(location);
  },[tour?.agents,rotationOrder,tourAgentId,paused,fullscreen,mode,floors]);
  function stepFloor(step: number) {
    setTourAgentId('');
    if (floors.length) setFocusedFloorId(floors[(currentIndex + step + floors.length) % floors.length].id);
  }
  const occupied=tour?.agents.some(a=>a.floorId===floors[currentIndex]?.id&&a.status!=='offline');
  const seconds=occupied?24:rotationSeconds;
  const blocked=tour?.blocked;
  const directed=useRef(0);
  const lastCut=useRef(0);
  const raining=useRef(tour?.rain);
  const rainStart=useRef(0);
  useEffect(()=>{
    const now=Date.now();
    if(!fullscreen||paused||blocked||!tour||mode!=='rotate-floors'){
      directed.current=now;raining.current=tour?.rain;return;
    }
    if(tour.rain&&!raining.current)rainStart.current=now;
    raining.current=tour.rain;
    if(document.hidden||now-lastCut.current<12000)return;
    const shot=direct70(floors,{...tour,signals:{...tour.signals,goal:Math.max(rainStart.current,tour.signals?.goal??0)}},directed.current,now);
    if(!shot)return;
    directed.current=shot.at;lastCut.current=now;
    setTourAgentId(shot.agent??'');setFocusedFloorId(shot.floor);
  },[fullscreen,paused,blocked,tour,floors,mode]);
  useEffect(() => {
    if (!fullscreen || mode !== 'rotate-floors' || paused || blocked || floors.length < 2) return;
    let currentId=focusedFloorId;
    const timer = window.setInterval(() => {
      if(document.hidden)return;
      const {floors:deck,tour:feed}=latest.current;
      if(deck.length<2)return;
      const i=Math.max(0,deck.findIndex(f=>f.id===currentId));
      // Cover the full circuit. Longer stops and close-ups favour occupied venues.
      const next=deck[(i+1)%deck.length];
      const cast=feed?.agents.filter(a=>a.floorId===next.id&&a.status!=='offline')??[];
      const busy=cast.filter(a=>feed?.live&&['working','review','blocked'].includes(a.status));
      const pool=busy.length?busy:cast;
      const moment=!busy.length && ['life','cinematic','smart'].includes(rotationOrder) ? localMoment(cast) : undefined;
      const shot={floor:next.id,agent:moment?.follow ?? (pool.length?pool[turn.current++%pool.length].id:undefined)};
      currentId=shot.floor;
      setTourAgentId(shot.agent??'');
      setFocusedFloorId(shot.floor);
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [fullscreen, mode, floorIds, floors.length, focusedFloorId, paused, blocked, rotationOrder, seconds]);

  async function toggleFullscreen() {
    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      setControlsOpen(false);
      return;
    }
    const page = pageRef.current;
    if (!page) return;
    if (document.fullscreenElement === page) {
      await document.exitFullscreen();
      return;
    }
    if (activeFloorId && floors.some(f=>f.id===activeFloorId)) setFocusedFloorId(activeFloorId);
    if (!page.requestFullscreen || document.fullscreenElement) {
      setFallbackFullscreen(true);
      return;
    }
    try {
      await page.requestFullscreen();
    } catch {
      setFallbackFullscreen(true);
    }
  }

  function changeMode(next: OfficeViewMode) {
    if (next === 'rotate-floors' && mode !== next) {
      setPaused(false);
      setFocusedFloorId(floors.find(f=>f.id===activeFloorId)?.id ?? floors[0]?.id ?? '');
    }
    setMode(next);
  }

  return {
    pageRef, fullscreen, controlsOpen, setControlsOpen, mode, changeMode, toggleFullscreen,
    tourAgentId, paused, setPaused, stepFloor, rotationSeconds:seconds, setRotationSeconds, rotationOrder, setRotationOrder, focusedFloorId, setFocusedFloorId,
  };
}

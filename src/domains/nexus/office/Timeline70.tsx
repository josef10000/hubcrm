import type {Chronicle} from './cityChronicle';
import {chapters} from './replay30';
import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {History,Pause,Play,Volume2} from 'lucide-react';
import type {Progress60} from './useProgression60';
import {kinds70} from './simulation70';
import {animateDistrict60,paintDistrict60} from './phaser/districts60';
import {drawBlock} from './phaser/avenueArt';
import {results60} from './phaser/results60';
import './Timeline70.css';

const Atlas30=lazy(()=>import('./Atlas30'));
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'});
const nice=(day:string)=>day.split('-').reverse().join('/');
export function Timeline70({p,record}:{p:Progress60;record:Chronicle}){
  const [atlas,map]=useState(true);
  const frames=useMemo(()=>chapters(p.history,record),[p.history,record]);
  const [open,setOpen]=useState(false);
  const [index,select]=useState(-1);
  const [running,play]=useState(false);
  const [summary,daily]=useState(true);
  const [voice,narrate]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const [frame,step]=useState(0);
  const i=index<0?p.history.length-1:Math.min(index,p.history.length-1);
  const nextFrame=atlas?(frames.find(n=>n>i)??i+1):i+1;
  const day=p.history[i];
  const entries=useMemo(()=>p.stream.log.events.filter(e=>date.format(e.at)===day?.day),[day,p.stream.log.events]);
  const selection=entries.slice(-10);
  const event=!atlas&&summary?selection[frame]:undefined;
  const caption=event?kinds70[event.kind]:day?nice(day.day)+' · '+day.products+' ativos · '+(day.sales??'—')+' vendas':'';
  const level=day?.level??0;
  useEffect(()=>{
    if(!open||!day?.day||!running)return;
    const timer=setTimeout(()=>{
      if(summary){
        if(frame+1>=selection.length)play(false);
        else step(frame+1);
      }else if(i+1>=p.history.length)play(false);
      else select(nextFrame);
    },atlas?1500:summary?Math.min(6000,36000/Math.max(1,selection.length)):Math.max(60,Math.min(2500,45000/p.history.length)));
    return ()=>clearTimeout(timer);
  },[atlas,nextFrame,open,running,i,day?.day,summary,selection.length,frame,p.history.length]);
  useEffect(()=>{
    if(!voice||!open||!running||!caption||!summary||!window.speechSynthesis)return;
    const speaker=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('pt'));
    if(!speaker){narrate(false);return;}
    const phrase=new SpeechSynthesisUtterance(caption);
    phrase.voice=speaker;
    phrase.lang='pt-BR';
    window.speechSynthesis.speak(phrase);
    return ()=>window.speechSynthesis.cancel();
  },[caption,voice,running,summary,open,frame]);
  useEffect(()=>{
    const c=canvas.current?.getContext('2d');
    if(!c||!open)return;
    const start=Date.now();
    function paint(ctx:CanvasRenderingContext2D){
      const elapsed=running?(Date.now()-start)/1000:1;
      ctx.fillStyle='#96cfdf';ctx.fillRect(0,0,500,320);
      ctx.fillStyle='#decaab';ctx.fillRect(0,200,500,120);
      ctx.fillStyle='#4e5964';ctx.fillRect(0,252,500,62);
      if(level){
        paintDistrict60(ctx,level-1,false,level);
        animateDistrict60(ctx,level-1,elapsed,false,[],event?.kind==='launch');
      }else drawBlock(ctx,'plaza',false,()=>true,1);
      if(event)results60(ctx,event.kind==='shipped'||event.kind==='received'?3:1,elapsed,false,{level,signs:[],crowd:0,events:{[event.kind]:running?start:Date.now()-1000}});
    }
    paint(c);
    if(!running||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=setInterval(()=>paint(c),90);
    return ()=>clearInterval(timer);
  },[atlas,open,running,level,event]);
  if(!day)return null;
  return <details className="timeline70" onToggle={e=>{setOpen(e.currentTarget.open);if(!e.currentTarget.open)play(false);}}>
    <summary><History size={16}/> Histórico de expansão</summary>
    <small>{p.stream.online?'VPS conectada':'Histórico local'} · Dias observados em Brasília</small>
    {open&&<>
      <div className="timeline70-controls">
        <button aria-pressed={atlas} onClick={()=>{map(true);daily(false);play(false);}}>Cidade inteira</button>
        <button aria-pressed={!atlas} onClick={()=>{map(false);daily(true);play(false);step(0);}}>Distrito</button>
      </div>
      {atlas?<Suspense fallback={<small>Desenhando a cidade…</small>}><Atlas30 record={record} first={p.history[0]} day={day}/></Suspense>:<canvas ref={canvas} width={500} height={300} aria-label="Ilustração do nível observado"/>}
      {event&&<strong>{caption}</strong>}
      <small>{nice(day.day)} · {day.products} ativos · {day.sales??'—'} vendas · {day.goals} metas · {16+level} locais</small>
      {p.history.length>1&&<input type="range" aria-label="Dia observado" min="0" max={p.history.length-1} value={i} aria-valuetext={nice(day.day)}
        onChange={e=>{play(false);daily(!atlas);step(0);select(e.target.valueAsNumber);}}/>}
      <div className="timeline70-controls">
        {!running&&i>0&&i<p.history.length-1&&<button onClick={()=>{daily(false);play(true);}}>Continuar</button>}
        {running?<button onClick={()=>play(false)}><Pause size={15}/>Pausar reprodução</button>:<>
          {selection.length>0&&<button onClick={()=>{map(false);daily(true);step(0);play(true);}}><Play size={15}/>Resumo do dia</button>}
          {p.history.length>1&&<button onClick={()=>{daily(false);select(0);play(true);}}><Play size={15}/>Ver crescimento</button>}
        </>}
        {selection.length>0&&window.speechSynthesis&&<button aria-label="Narração local em português" aria-pressed={voice} onClick={()=>narrate(!voice)}><Volume2 size={16}/>Voz local</button>}
      </div>
      <small>Reconstituição ilustrativa. O resumo usa até dez acontecimentos. O áudio depende de uma voz local em português.</small>
      <div className="ledger60-days">{entries.slice(-30).reverse().map(e=><p key={e.id}>{new Date(e.at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'})} · {kinds70[e.kind]}</p>)}</div>
    </>}
  </details>;
}

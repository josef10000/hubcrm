import {useEffect,useRef,useState} from 'react';
import {createScene} from './panorama90/scene';
import {activeLandmarks,landmarks,type Chronicle} from './cityChronicle';
import {replayScene} from './replay30';
import {districts60,type Snapshot60} from './progression60';

export default function Atlas30({record,day,first}:{record:Chronicle;day:Snapshot60;first:Snapshot60}){
 const ref=useRef<HTMLCanvasElement>(null)
 const painter=useRef<ReturnType<typeof createScene>|null>(null)
 const [night,change]=useState(false)
 useEffect(()=>{
   const ctx=ref.current?.getContext('2d')
   if(!ctx)return
   const render=painter.current??=createScene()
   const scene=replayScene(day,record)
   const at=Date.parse(day.day+(night?'T21:00:00':'T12:00:00')+'-03:00')
   if(!Number.isFinite(at))return
   // A single still frame per observed date. No parallel animation loop.
   const frame=requestAnimationFrame(()=>{
     ctx.save()
     ctx.setTransform(.5,0,0,.5,480,279)
     ctx.imageSmoothingEnabled=false
     render(ctx,scene,at,day.products%43,true)
     ctx.restore()
   })
   return ()=>cancelAnimationFrame(frame)
 },[record,day,night])
 const count=day.products-first.products
 return <>
   <canvas width="960" height="540" aria-label={'Mapa histórico ilustrado de '+day.day} ref={ref}/>
   <div className="timeline70-controls">
     <button onClick={()=>change(!night)}>{night?'Ver de dia':'Ver à noite'}</button>
     <small>{districts60[day.level-1]||'Centro local'} · {count>0?'+':''}{count} ativos desde {first.day.split('-').reverse().join('/')}</small>
   </div>
   <small>{activeLandmarks(record,day.day).map(k=>landmarks[k].split(' · ')[1]).join(' · ')}</small>
   <small>Reconstrução pelos níveis e marcos registrados. Movimento e luz ilustrativos. Reprodução longa resume datas e preserva expansões.</small>
 </>
}

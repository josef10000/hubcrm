import {useContext,useEffect,useRef} from 'react';
import {Crosshair,Minus,Plus,Minimize2,Building2} from 'lucide-react';
import {OfficeWeather,useOfficeWeather,defaultCity} from '../officeWeather';
import {createScene,type Scene} from './scene';
import {containsTower} from './layout';
import './city.css';

type Props=Omit<Scene,'weather'>&{onExit:()=>void;onOffice:()=>void};
export default function HubCity(props:Props){
  const office=useContext(OfficeWeather);
  const same=office?.city.latitude===defaultCity.latitude&&office.city.longitude===defaultCity.longitude;
  const local=useOfficeWeather(true,!same);
  const climate=same?office:local;
  const canvas=useRef<HTMLCanvasElement>(null);
  const state=useRef({...props,weather:climate.conditions});
  useEffect(()=>{state.current={...props,weather:climate.conditions};},[props,climate.conditions]);
  const view=useRef({zoom:1,x:0,y:0});
  function zoom(factor:number){
    const v=view.current;
    const next=Math.max(1,Math.min(4,v.zoom*factor));
    view.current={zoom:next,x:v.x*next/v.zoom,y:v.y*next/v.zoom};
  }
  useEffect(()=>{
    const el=canvas.current!;
    const c=el.getContext('2d',{alpha:false})!;
    const draw=createScene();
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let raf=0,last=-Infinity,dirty=true;
    function resize(){
      const ratio=Math.min(devicePixelRatio||1,2560/el.clientWidth,1600/el.clientHeight);
      el.width=Math.round(el.clientWidth*ratio);el.height=Math.round(el.clientHeight*ratio);dirty=true;
    }
    const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(el);resize();
    function frame(t:number){
      raf=requestAnimationFrame(frame);
      if(document.hidden||!el.width||!el.height||(!dirty&&t-last<(motion.matches?1000:40)))return;
      dirty=false;last=t;
      const v=view.current,w=el.width,h=el.height;
      const scale=Math.min(w/1920,h/1080)*v.zoom;
      const mx=Math.max(0,960*scale-w/2),my=Math.max(0,540*scale-h/2);
      v.x=Math.max(-mx,Math.min(mx,v.x));v.y=Math.max(-my,Math.min(my,v.y));
      c.setTransform(1,0,0,1,0,0);c.fillStyle='#091d32';c.fillRect(0,0,w,h);
      c.setTransform(scale,0,0,scale,w/2+v.x,h/2+v.y+18*scale);
      c.imageSmoothingEnabled=false;
      draw(c,state.current,Date.now()+(state.current.visual.offset??0),motion.matches?0:t/1000,motion.matches);
    }
    const wheel=(event:WheelEvent)=>{event.preventDefault();zoom(event.deltaY>0?.9:1.1);dirty=true;};
    let drag:{x:number;y:number;moved:boolean}|undefined;
    el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:false};};
    el.onpointermove=e=>{
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<4)return;
      view.current.x+=dx*el.width/el.clientWidth;view.current.y+=dy*el.height/el.clientHeight;
      drag={x:e.clientX,y:e.clientY,moved:true};dirty=true;
    };
    el.onpointercancel=()=>{drag=undefined;};
    el.onpointerup=e=>{
      if(drag&&!drag.moved){
        const p=new DOMPoint(e.offsetX*el.width/el.clientWidth,e.offsetY*el.height/el.clientHeight).matrixTransform(c.getTransform().inverse());
        if(containsTower(p.x,p.y,state.current.visual.level))state.current.onOffice();
      }
      drag=undefined;
    };
    el.addEventListener('wheel',wheel,{passive:false});raf=requestAnimationFrame(frame);
    return ()=>{cancelAnimationFrame(raf);resizeObserver.disconnect();el.removeEventListener('wheel',wheel);el.onpointerup=el.onpointermove=el.onpointerdown=el.onpointercancel=null;};
  },[]);
  return <div className="hub-city90">
    <canvas ref={canvas} aria-label="Hub City · Panorama fixo de Carapicuíba" data-weather={climate.failed?'offline':climate.conditions?.rain?'rain':climate.conditions?'current':'loading'}/>
    <nav aria-label="Controles da Hub City" className="office-tour-dock">
      <button type="button" aria-label="Afastar" onClick={()=>zoom(.8)}><Minus size={18}/></button>
      <button type="button" aria-label="Aproximar" onClick={()=>zoom(1.25)}><Plus size={18}/></button>
      <button type="button" aria-label="Centralizar cidade" onClick={()=>{view.current={zoom:1,x:0,y:0};}}><Crosshair size={18}/></button>
      <button type="button" aria-label="Entrar no Office" onClick={props.onOffice}><Building2 size={18}/></button>
      <button type="button" aria-label="Sair da Hub City" onClick={props.onExit}><Minimize2 size={18}/></button>
    </nav>
  </div>;
}

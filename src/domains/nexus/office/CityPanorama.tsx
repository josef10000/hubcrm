import {useEffect,useRef,useState,useContext} from 'react';
import {OfficeWeather} from './officeWeather';
import type {OfficeAgent,OfficeFloor} from './officeModel';
import type {Lives} from './lifeCycle';
import {blockOf} from './cityJourney';
import {isShopOpen,shops,type Shop} from './urbanHours';
import type {StreetState} from './phaser/avenue';
import {useHubPrivacy} from '@/shared/hooks/useHubPrivacy';
import './CityPanorama.css';

type Props={
  floors:OfficeFloor[]; agents:OfficeAgent[]; lives:Lives; floor:OfficeFloor;
  animated:boolean; lighting:string; seconds:number; paused:boolean; subject?:string;
  enter:()=>void; fallback:()=>void; hold:(value:boolean)=>void;
};

export function CityPanorama(props:Props){
  const host=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [selected,show]=useState<Shop|'tower'|null>(null);
  const climate=useContext(OfficeWeather);
  const privacy=useHubPrivacy();
  const latest=useRef<StreetState|null>(null);
  const fallback=useRef(props.fallback);
  fallback.current=props.fallback;
  const areas=new Map(props.floors.map(f=>[f.id,blockOf(f.areas[0]?.id??'')]));
  latest.current={
    block:areas.get(props.floor.id)??'plaza',lighting:props.lighting,weather:climate?.conditions,
    levels:props.floors.filter(f=>!areas.get(f.id)).length,subject:props.subject,
    seconds:props.seconds,animated:props.animated,paused:props.paused||!!selected,show,
    travelers:props.agents.flatMap(agent=>{
      const block=areas.get(agent.floorId);
      const since=props.lives[agent.id]?.since;
      return block&&since?[{agent,block,since}]:[];
    }),
  };
  useEffect(()=>{
    if(!selected)return;
    props.hold(true);
    const el=dialog.current;
    el?.showModal();
    return ()=>{el?.close();props.hold(false);};
  },[selected,props.hold]);
  useEffect(()=>{
    let stopped=false;
    let destroy:(()=>void)|undefined;
    void Promise.all([import('phaser'),import('./phaser/avenue')]).then(([{default:Phaser},{Avenue}])=>{
      const node=host.current;
      if(!node||stopped)return;
      const width=()=>Math.max(220,Math.min(2000,Math.round(360*node.clientWidth/Math.max(1,node.clientHeight))));
      const scene=new Avenue(()=>latest.current!);
      const game=new Phaser.Game({type:Phaser.CANVAS,parent:node,pixelArt:true,antialias:false,
        width:width(),height:360,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
        audio:{noAudio:true},fps:{target:30},scene});
      const observer=new ResizeObserver(()=>{
        if(!stopped&&game.isBooted&&node.clientHeight&&node.clientWidth){
          game.scale.setGameSize(width(),360);game.scale.refresh();
        }
      });
      observer.observe(node);
      destroy=()=>{observer.disconnect();game.destroy(true);};
    }).catch(()=>{if(!stopped)fallback.current();});
    return ()=>{stopped=true;destroy?.();};
  },[]);
  const shop=selected&&selected!=='tower'?shops[selected]:null;
  return <div className="city-panorama" aria-label="Avenida da Cidade Hub" ref={host}>
    {selected&&<dialog ref={dialog} className="hub-panel city-business" aria-labelledby="city-place" data-hub-popup
      onClick={event=>{if(event.target===event.currentTarget)show(null);}} onCancel={event=>{event.preventDefault();show(null);}}>
      <section>
        <h2 id="city-place">{shop?.name??'Hub Office'}</h2>
        {shop&&selected!=='tower'?<>
          <p>{isShopOpen(selected,Date.now())?'Aberto':'Fechado'} · {privacy?'**h às **h':shop.start+'h às '+shop.end+'h'}</p>
          <p>{shop.item} · Visita do Modo Vida, sem cobrança real.</p>
        </>:<button onClick={props.enter}>Visitar interiores</button>}
        <button onClick={()=>show(null)}>Voltar à avenida</button>
      </section>
    </dialog>}
  </div>;
}

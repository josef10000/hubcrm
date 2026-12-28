import { media as symplesSites } from "@/shared/mediaOrigins";
import { pauseHiddenGame, RenderQuality } from './renderQuality';
import { TourAudio } from './tourSound';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useOrgQueryScope} from '@/hooks/queries/useOrgQueryScope';
import {growthRequest} from '@/shared/growth/growthApi';
import {cityTitles,confirmedCitySale} from './phaser/evolution45';
import type {OfficeOperation} from './officeModel';
import {outdoorKey} from './outside45';
import {useEffect,useRef,useState,useContext,useMemo} from 'react';
import {OfficeWeather} from './officeWeather';
import type {OfficeAgent,OfficeFloor} from './officeModel';
import type {Lives} from './lifeCycle';
import {outside} from './city';
import {blockOf} from './cityJourney';
import {isShopOpen,shops,type Shop} from './urbanHours';
import type {StreetState} from './phaser/avenue';
import {useHubPrivacy} from '@/shared/hooks/useHubPrivacy';
import './CityPanorama.css';

type Catalog = {products?:{id:string;name:string}[]; contents?:{name:string;archived:boolean}[]; sites?:{name:string;archived:boolean}[]};
type Props={
  progress:import('./useProgression60').Progress60;
  operations?:OfficeOperation[]; hasSale?:boolean; milestones?:number; saleUntil?:number;
  celebration?:string; season?:string; onMuseum?:()=>void; cinematic?:boolean;
  floors:OfficeFloor[]; agents:OfficeAgent[]; lives:Lives; floor:OfficeFloor;
  animated:boolean; lighting:string; seconds:number; paused:boolean; subject?:string;
  enter:()=>void; fallback:()=>void; hold:(value:boolean)=>void;
};

export function CityPanorama(props:Props){
  const {fps}=useContext(RenderQuality);
  const audio=useContext(TourAudio);
  const host=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [selected,show]=useState<Shop|'tower'|null>(null);
  const climate=useContext(OfficeWeather);
  const privacy=useHubPrivacy();
  const {orgId,uid,isOwner}=useOrgQueryScope();
  const allowed=Boolean(isOwner&&uid&&orgId&&!privacy);
  const queryClient=useQueryClient();
  const catalog=useQuery({
    queryKey:['museum-products',orgId,uid], enabled:allowed&&!props.progress.data,
    queryFn:({signal})=>growthRequest<Catalog>(orgId!,'distribution-list',undefined,{},signal),
    staleTime:1800000,gcTime:1800000,retry:false,refetchOnWindowFocus:false,refetchOnReconnect:false,
  });
  const titles=useMemo(()=>({
    products:cityTitles(props.progress.data?props.progress.products:catalog.data?.products),
    projects:cityTitles([...(props.operations??[]).filter(op=>op.kind!=='general').reverse(),
      ...(catalog.data?.contents??[]),...(catalog.data?.sites??[])]),
  }),[catalog.data,props.operations,props.progress.data,props.progress.products]);
  const won=useMemo(()=>{
    if(!allowed)return false;
    const key='office.city.sale.v1:'+JSON.stringify([orgId,uid]);
    // Reuse already authorized reports. Do not issue a new sales history scan for a decoration.
    const observed=props.hasSale||queryClient.getQueriesData<Parameters<typeof confirmedCitySale>[0]>({
      queryKey:['business',orgId,uid],
    }).some(([,report])=>confirmedCitySale(report));
    if(observed)return true;
    try{return localStorage.getItem(key)==='1';}catch{return false;}
  },[allowed,props.hasSale,orgId,uid,queryClient,props.floor.id]);
  useEffect(()=>{
    if(won)try{localStorage.setItem('office.city.sale.v1:'+JSON.stringify([orgId,uid]),'1');}catch{ /* private browsing */ }
  },[won,orgId,uid]);
  const latest=useRef<StreetState|null>(null);
  const fallback=useRef(props.fallback);
  fallback.current=props.fallback;
  const areas=new Map(props.floors.map(f=>[f.id,blockOf(f.areas[0]?.id??'')]));
  latest.current={
    audio:audio?.mixer.current ?? undefined,
    visual:props.progress.visual,
    openFacade:(index,slot)=>props.progress.inspect(props.progress.slots[index]?.[slot]?.id??''),
    cinematic:props.cinematic,
    evolution:{
      firstSale:won,goals:allowed?props.milestones??0:0,
      projects:allowed?titles.projects:[],products:allowed?titles.products:[],
      season:props.season,celebrate:allowed&&Boolean(props.celebration),saleUntil:allowed?props.saleUntil??0:0,
    },
    block:props.floor.id.startsWith('district60-')?props.floor.id:outdoorKey(props.floor.areas)??'plaza',
    venues:props.floors.filter(outside).map(f=>({floor:f,key:outdoorKey(f.areas)!,agents:props.agents.filter(a=>a.floorId===f.id&&a.status!=='offline')})),
    lighting:props.lighting,weather:climate?.conditions,
    levels:props.floors.filter(f=>!outside(f)).length,subject:props.subject,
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
        audio:{noAudio:true},fps:{target:fps,limit:fps},scene});
      const observer=new ResizeObserver(()=>{
        if(!stopped&&game.isBooted&&node.clientHeight&&node.clientWidth){
          game.scale.setGameSize(width(),360);game.scale.refresh();
        }
      });
      observer.observe(node);
      const release = pauseHiddenGame(game);
      destroy=()=>{release();observer.disconnect();game.destroy(true);};
    }).catch(()=>{if(!stopped)fallback.current();});
    return ()=>{stopped=true;destroy?.();};
  },[fps]);
  const shop=selected&&selected!=='tower'?shops[selected]:null;
  return <div className="city-panorama" aria-label="Avenida da Cidade Hub" ref={host}>
    {selected&&<dialog ref={dialog} className="hub-panel city-business" aria-labelledby="city-place" data-hub-popup
      onClick={event=>{if(event.target===event.currentTarget)show(null);}} onCancel={event=>{event.preventDefault();show(null);}}>
      <section>
        <h2 id="city-place">{shop?.name??'Escritório'}</h2>
        {shop&&selected!=='tower'?<>
          <p>{isShopOpen(selected,Date.now())?'Aberto':'Fechado'} · {privacy?'**h às **h':shop.start+'h às '+shop.end+'h'}</p>
          <p>{shop.item} · Visita do Modo Vida, sem cobrança real.</p>
          {selected==='books'&&<button onClick={()=>window.open(symplesSites.music+'/#records=1','_blank','noopener,noreferrer')}>Explorar discos no Symples Music ↗</button>}
          {selected==='store'&&allowed&&titles.products.length>0&&<p>Vitrine · {titles.products.slice(0,3).join(' · ')}</p>}
        </>:<>
          {allowed&&won&&<p>Troféu da primeira venda confirmada</p>}
          {allowed&&!!props.milestones&&<p>Metas alcançadas · {props.milestones}</p>}
          <button onClick={props.enter}>Visitar interiores</button>
          {allowed&&props.onMuseum&&<button onClick={()=>{show(null);props.onMuseum?.();}}>Abrir acervo do museu</button>}
        </>}
        {props.progress.enabled&&<button onClick={()=>{show(null);props.progress.inspect('');}}>Produtos e evolução</button>}
        <button onClick={()=>show(null)}>Voltar à avenida</button>
      </section>
    </dialog>}
  </div>;
}

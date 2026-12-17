import { useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, Building2, Layers3, X, UsersRound } from 'lucide-react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import { OfficeWeather } from './officeWeather';
import { sunlight } from './phaser/sky';
import { TowerArt } from './TowerArt';
import './BuildingView.css';

type Props = {
  floors: OfficeFloor[];
  agents: OfficeAgent[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  lighting: string;
};

export function BuildingView({floors,agents,activeId,onSelect,onClose,lighting}:Props) {
  const [exploded,setExploded]=useState(false);
  const [preview,setPreview]=useState(activeId);
  const [time,setTime]=useState(Date.now);
  const dialog=useRef<HTMLDialogElement>(null);
  const scene=useRef<HTMLDivElement>(null);
  const current=useRef<HTMLButtonElement>(null);
  const masked=useHubPrivacy();
  const weather=useContext(OfficeWeather);
  const light=sunlight(time,lighting,weather?.conditions);
  const floor=floors.find(f=>f.id===preview)??floors[0];
  const visitors=agents.filter(a=>a.floorId===floor?.id && a.status!=='offline');
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    el.showModal();
    const timer=window.setInterval(()=>setTime(Date.now()),60000);
    return ()=>{window.clearInterval(timer);el.close();};
  },[]);
  useEffect(()=>{
    current.current?.scrollIntoView({block:'nearest',inline:'nearest'});
    const art=scene.current;
    const selected=art?.querySelector('[data-current="true"]');
    if(!art||!selected)return;
    const rect=selected.getBoundingClientRect();
    const viewport=art.getBoundingClientRect();
    if(rect.top<viewport.top||rect.bottom>viewport.bottom)
      art.scrollTop+=rect.top-viewport.top+(rect.height-viewport.height)/2;
  },[floor?.id,exploded,floors.length]);
  const modes=[{label:'Fachada',Icon:Building2},{label:'Maquete',Icon:Layers3}];
  return <dialog className="tower-view" ref={dialog} aria-labelledby="office-building-title" data-hub-popup
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="tower-pane">
      <header>
        <h2 id="office-building-title">Meu prédio</h2>
        <div className="tower-modes" role="group" aria-label="Vista do prédio">
          {modes.map(({label,Icon},i)=><button key={label} type="button" aria-pressed={exploded===!!i} onClick={()=>setExploded(!!i)}>
            <Icon size={15}/>{label}
          </button>)}
        </div>
        <button className="tower-close" type="button" aria-label="Fechar prédio" onClick={onClose}><X size={18}/></button>
      </header>
      {floor ? <div className="tower-content">
        <div className="tower-scene" ref={scene}>
          <TowerArt floors={floors} agents={agents} current={floor.id} exploded={exploded} light={light} rain={!!weather?.conditions?.rain} pick={setPreview}/>
        </div>
        <div className="tower-controls">
          <div className="tower-levels" role="group" aria-label="Escolher andar">
            {floors.map((item,i)=>{
              const active=floor.id===item.id;
              return <button key={item.id} ref={active?current:null} type="button" aria-pressed={active}
                onClick={()=>setPreview(item.id)} onDoubleClick={()=>onSelect(item.id)}>
                <span className="tower-level">{masked?'••':String(i+1).padStart(2,'0')}</span>
                <span>{item.name}</span>
                {activeId===item.id&&<i aria-label="Andar aberto"/>}
              </button>;
            }).reverse()}
          </div>
          <div className="tower-info" aria-live="polite">
            <strong>{floor.name}</strong>
            <p><UsersRound size={14}/>{visitors.length?visitors.map(a=>a.name).join(', '):'Nenhum agente neste andar'}</p>
            <button type="button" onClick={()=>onSelect(floor.id)}>Entrar no andar <ArrowRight size={16}/></button>
          </div>
        </div>
      </div>:<p>Este prédio ainda não tem andares.</p>}
    </div>
  </dialog>;
}

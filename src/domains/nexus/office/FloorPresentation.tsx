import { Building2, Map, ChevronLeft, ChevronRight, LayoutGrid, Pause, Play } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';

type IntervalProps = { seconds: number; onChange: (value: number) => void };

export function FloorInterval({ seconds, onChange }: IntervalProps) {
  return <label className="office-rotation-control">
    <span>Troca</span>
    <HubSelect aria-label="Tempo por andar" value={seconds} onChange={event => onChange(Number(event.target.value))}>
      {[5, 8, 12, 20, 30, 60].map(value => <option key={value} value={value}>{value} s</option>)}
    </HubSelect>
  </label>;
}

export function FloorPresentation({ city, switchRoute, name, index, count, paused, onPause, onStep, onGrid }: {
  city:boolean; switchRoute?:()=>void;
  name: string; index: number; count: number; paused: boolean;
  onPause: () => void; onStep: (step: number) => void; onGrid: () => void;
}) {
  const action = paused ? 'Retomar apresentação' : 'Pausar apresentação';
  return <div className="office-tour" role="group" aria-label="Apresentação dos andares">
    {switchRoute && <button type="button" className="office-route-toggle" title={city?'Ir para Interiores':'Ir para Cidade Hub'}
      aria-label={city?'Ir para Interiores':'Ir para Cidade Hub'} onClick={switchRoute}>
      {city?<Map size={16}/>:<Building2 size={16}/>}<b>{city?'Cidade Hub':'Interiores'}</b>
    </button>}
    <span key={index} role="status">{index + 1}/{count} · {name}</span>
    <button type="button" title="Andar anterior" onClick={() => onStep(-1)}><ChevronLeft size={17}/></button>
    <button type="button" title={action} aria-label={action} onClick={onPause}>
      {paused ? <Play size={16}/> : <Pause size={16}/>}
    </button>
    <button type="button" title="Próximo andar" onClick={() => onStep(1)}><ChevronRight size={17}/></button>
    <button type="button" title="Voltar à grade" onClick={onGrid}><LayoutGrid size={16}/></button>
  </div>;
}

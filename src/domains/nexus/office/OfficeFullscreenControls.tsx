import type {RotationOrder} from './useOfficeFullscreen';
import { FloorInterval } from './FloorPresentation';
import { useRef } from 'react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { Building2, Eye, Layers, LayoutGrid, Minimize2, Pause, Play, RotateCw } from 'lucide-react';
import type { OfficeOperation, OfficeViewMode } from './officeModel';
import { HubSelect } from '@/shared/components/HubSelect';

import type {Route} from './city';

interface Props {
  route:Route;
  cityAvailable:boolean;
  insideAvailable:boolean;
  onRoute:(route:Route)=>void;
  onBuilding:()=>void;
  canRotate: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  simulation: boolean;
  live?: string;
  operations: OfficeOperation[];
  operationId: string;
  onSelectOperation: (id: string) => void;
  mode: OfficeViewMode;
  onModeChange: (mode: OfficeViewMode) => void;
  rotationOrder: RotationOrder;
  onRotationOrderChange: (value: RotationOrder) => void;
  rotationSeconds: number;
  onRotationSecondsChange: (seconds: number) => void;
  onToggleSimulation: () => void;
  onExit: () => void;
}

export function OfficeFullscreenControls({
  route,cityAvailable,insideAvailable,onRoute,onBuilding, canRotate, open, onOpenChange, simulation, live, operations, operationId, onSelectOperation, mode, onModeChange,
  rotationOrder, onRotationOrderChange, rotationSeconds, onRotationSecondsChange, onToggleSimulation, onExit,
}: Props) {
  const controlsRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(open, () => onOpenChange(false), controlsRef);
  return (
    <div ref={controlsRef} className={`office-fullscreen-controls ${open ? 'is-open' : ''}`}
      onMouseEnter={() => onOpenChange(true)} onMouseLeave={event => {
        if (event.relatedTarget instanceof Element && event.relatedTarget.closest('[data-hub-popup]')) return;
        onOpenChange(false);
      }}>
      <div className="office-fullscreen-edge">
        <button type="button" onClick={() => onOpenChange(!open)}
          aria-label={open ? 'Ocultar opções do escritório' : 'Mostrar opções do escritório'} aria-expanded={open} aria-controls="office-fullscreen-toolbar">
          <Eye size={13}/><span>Opções</span>
        </button>
      </div>
      <nav id="office-fullscreen-toolbar" className="office-fullscreen-toolbar" aria-label="Visualizações em tela cheia">
        <div>
          <span className="office-live-badge"><i/> {live ?? (simulation ? 'Prévia temporária' : 'Prévia pausada')}</span>
          <label className="office-fullscreen-operation">
            <Layers size={14}/>
            <HubSelect value={operationId} onChange={event => onSelectOperation(event.target.value)} aria-label="Selecionar operação">
              {operations.map(operation => <option key={operation.id} value={operation.id}>{operation.name}</option>)}
            </HubSelect>
          </label>
          <button type="button" onClick={onBuilding}><Building2 size={15}/> Prédio</button>
          <button type="button" aria-pressed={mode === 'floor'} className={mode === 'floor' ? 'is-active' : ''} onClick={() => onModeChange('floor')}>
            <Eye size={15}/> Um andar
          </button>
          <button type="button" aria-pressed={mode === 'all-floors'} className={mode === 'all-floors' ? 'is-active' : ''} onClick={() => onModeChange('all-floors')}>
            <LayoutGrid size={15}/> Todos os andares
          </button>
          <button type="button" disabled={!canRotate} title={canRotate ? "Apresentação automática" : "Cadastre pelo menos dois andares"} aria-pressed={mode === 'rotate-floors'} className={mode === 'rotate-floors' ? 'is-active' : ''} onClick={() => onModeChange('rotate-floors')}>
            <RotateCw size={15}/> Passeio automático
          </button>
          {mode === 'rotate-floors' && <>
            <label className="office-rotation-control">
              <span>Percurso</span>
              <HubSelect aria-label="Percurso automático" value={route} onChange={event=>onRoute(event.target.value as Route)}>
                <option value="inside" disabled={!insideAvailable}>Interiores</option>
                <option value="city" disabled={!cityAvailable}>Cidade Hub</option>
              </HubSelect>
            </label>
            <label className="office-rotation-control">
              <span>Câmera</span>
              <HubSelect aria-label="Estilo da apresentação" value={rotationOrder} onChange={event => onRotationOrderChange(event.target.value as RotationOrder)}>
                <option value="sequence">Sequencial</option>
                <option value="life">Vida</option>
                <option value="operation">Operação</option>
                <option value="cinematic">Cinematográfico</option>
                <option value="smart">Inteligente</option>
                <option value="documentary">Documentário</option>
                <option value="executive">Executiva</option>
                <option value="relax">Relaxante</option>
                <option value="random">Aleatória</option>
              </HubSelect>
            </label>
            <FloorInterval seconds={rotationSeconds} onChange={onRotationSecondsChange}/>
          </>}
          {!live && <button type="button" onClick={onToggleSimulation}>
            {simulation ? <Pause size={15}/> : <Play size={15}/>} {simulation ? 'Pausar prévia' : 'Iniciar prévia'}
          </button>}
        </div>
        <button type="button" className="office-fullscreen-exit" onClick={onExit}><Minimize2 size={16}/> Sair</button>
      </nav>
    </div>
  );
}

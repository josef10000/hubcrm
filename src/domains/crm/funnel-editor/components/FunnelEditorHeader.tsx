import { ArrowLeft, BoxSelect, Focus, History, MousePointer, Move, Redo2, Save, Search, Settings2, Undo2, Wand2 } from 'lucide-react';
import type { FunnelBlueprint } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useCallback, useRef, useState } from 'react';

interface FunnelEditorHeaderProps {
  funnel: FunnelBlueprint;
  canvasTool: 'pan' | 'select';
  routingStyle: NonNullable<FunnelBlueprint['routingStyle']>;
  focusMode: boolean;
  isFullscreen?: boolean;
  fullscreenPanelsVisible?: boolean;
  hasSelectedConnection: boolean;
  saving: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?(): void;
  onRedo?(): void;
  onSearch?(): void;
  onOrganizePhases?(): void;
  onBack(): void;
  onTitleChange(title: string): void;
  onCanvasToolChange(tool: 'pan' | 'select'): void;
  onRoutingStyleChange(style: NonNullable<FunnelBlueprint['routingStyle']>): void;
  onToggleFocus(): void;
  onAutoLayout(): void;
  onAddFrame(): void;
  onDeleteConnection(): void;
  onOpenVersions(): void;
  onSave(): void;
  onToggleFullscreenPanels?(): void;
}
const buttonClass = 'inline-flex items-center gap-2 rounded-xl p-2 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent';
const menuClass = 'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs text-slate-300 hover:bg-white/5 hover:text-white';

export function FunnelEditorHeader(props: FunnelEditorHeaderProps) {
  const {funnel,canvasTool,routingStyle,focusMode,hasSelectedConnection,saving,onBack,onTitleChange,onCanvasToolChange,onRoutingStyleChange,onToggleFocus,onAutoLayout,onAddFrame,onDeleteConnection,onOpenVersions,onSave}=props;
  const toolsRef = useRef<HTMLDetailsElement>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const closeTools = useCallback(() => { if (toolsRef.current) toolsRef.current.open = false; setToolsOpen(false); }, []);
  useOutsideDismiss(toolsOpen, closeTools, toolsRef);
  return <header className="relative z-40 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0b1120]/95 px-3 py-3 backdrop-blur-xl">
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <button type="button" title="Voltar para a lista de funis" aria-label="Voltar para a lista de funis" onClick={onBack} className={buttonClass}><ArrowLeft size={18}/></button>
      <div className="min-w-0 flex-1">
        <input aria-label="Nome do funil" value={funnel.title} onChange={event=>onTitleChange(event.target.value)} className="block w-full min-w-24 max-w-sm truncate rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-white outline-none hover:bg-white/5 focus:bg-white/5 focus:ring-1 focus:ring-indigo-400/40"/>
        <p className="truncate px-2 text-[10px] text-slate-500">{funnel.nodes.length} etapas · {funnel.connections.length} conexões</p>
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" aria-label="Desfazer" title="Desfazer (Ctrl/Cmd+Z)" onClick={props.onUndo} disabled={!props.canUndo} className={buttonClass}><Undo2 size={16}/></button>
      <button type="button" aria-label="Refazer" title="Refazer (Ctrl/Cmd+Shift+Z)" onClick={props.onRedo} disabled={!props.canRedo} className={buttonClass}><Redo2 size={16}/></button>
      <button type="button" aria-label="Buscar no funil" title="Buscar no funil" onClick={props.onSearch} className={buttonClass}><Search size={16}/></button>
      <details ref={toolsRef} open={toolsOpen} className="relative" data-hub-popover="true" onToggle={event=>setToolsOpen(event.currentTarget.open)} onClick={event=>{if((event.target as HTMLElement).closest('summary'))setToolsOpen(value=>!value);}} onKeyDown={event=>{if(event.key === 'Escape'){event.currentTarget.open=false;setToolsOpen(false);event.stopPropagation();}}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node | null))closeTools();}}>
        <summary className={buttonClass+' cursor-pointer list-none'} title="Ferramentas do funil"><Settings2 size={16}/><span className="hidden xl:inline">Ferramentas</span></summary>
        <div className="absolute right-0 top-full mt-2 max-h-[min(65vh,30rem)] w-64 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-white/10 bg-[#0c1424] p-2 shadow-2xl" data-hub-popup="true" data-dock-suppress="true" onClick={event => { if ((event.target as HTMLElement).closest('button')) closeTools(); }}>
          <button type="button" className={menuClass} onClick={()=>onCanvasToolChange('pan')} aria-pressed={canvasTool==='pan'}><Move size={14}/>Navegar</button>
          <button type="button" className={menuClass} onClick={()=>onCanvasToolChange('select')} aria-pressed={canvasTool==='select'}><MousePointer size={14}/>Selecionar área</button>
          <label className="block px-3 py-2 text-xs text-slate-400">Conexões<HubSelect className="mt-2 w-full rounded-lg border border-white/10 bg-slate-950 p-2 text-slate-100" value={routingStyle} onChange={event=>onRoutingStyleChange(event.target.value as typeof routingStyle)}><option value="bezier">Curvas suaves</option><option value="orthogonal">Linhas ortogonais</option></HubSelect></label>
          <button type="button" className={menuClass} aria-pressed={focusMode} onClick={onToggleFocus}><Focus size={14}/>{focusMode?'Desativar foco':'Destacar caminho'}</button>
          <button type="button" className={menuClass} onClick={onAutoLayout}><Wand2 size={14}/>Auto-Organizar</button>
          <button type="button" className={menuClass} onClick={props.onOrganizePhases}><BoxSelect size={14}/>Organizar por etapas</button>
          <button type="button" className={menuClass} onClick={onAddFrame}><BoxSelect size={14}/>Nova moldura</button>
          {hasSelectedConnection&&<button type="button" className={menuClass} onClick={onDeleteConnection}>Excluir conexão selecionada</button>}
        </div>
      </details>
      <button type="button" aria-label="Histórico" title="Ver e restaurar versões salvas" onClick={onOpenVersions} className={buttonClass}><History size={16}/></button>
      <button type="button" onClick={onSave} disabled={saving} className="ml-1 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-40"><Save size={15}/><span>{saving?'Salvando...':'Salvar Funil'}</span></button>
    </div>
  </header>;
}

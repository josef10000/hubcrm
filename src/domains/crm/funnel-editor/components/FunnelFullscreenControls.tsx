import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useEffect, useRef, useState } from 'react';
import { EyeOff, Maximize2, Settings2, X } from 'lucide-react';

interface FullscreenOption {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onSelect(): void;
}

interface FunnelFullscreenControlsProps {
  options: FullscreenOption[];
  onHideAll(): void;
  onExit(): void;
}

export function FunnelFullscreenControls({ options, onHideAll, onExit }: FunnelFullscreenControlsProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(open, () => setOpen(false), menuRef);
  const [idle,setIdle]=useState(false);
  useEffect(()=>{
    if(open){setIdle(false);return;}
    let timer:number;
    const reveal=()=>{
      clearTimeout(timer);
      setIdle(false);
      timer=window.setTimeout(()=>setIdle(true),3600);
    };
    reveal();
    window.addEventListener('pointermove',reveal);
    window.addEventListener('pointerdown',reveal,true);
    window.addEventListener('keydown',reveal);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('pointermove',reveal);
      window.removeEventListener('pointerdown',reveal,true);
      window.removeEventListener('keydown',reveal);
    };
  },[open]);
  const hideAll = () => { setOpen(false); onHideAll(); };
  return (
    <div ref={menuRef} data-dock-suppress="true" className={`absolute right-3 top-3 z-[1000002] flex max-w-[calc(100%-1.5rem)] flex-col items-end gap-2 motion-safe:transition-opacity ${idle?"opacity-0 pointer-events-none focus-within:opacity-100 focus-within:pointer-events-auto":""}`} onMouseDown={event => event.stopPropagation()}>
      <div className="flex flex-wrap justify-end gap-1 rounded-xl border border-white/15 bg-[#090e1c]/95 p-1 shadow-xl backdrop-blur-xl">
        <button type="button" aria-expanded={open} aria-controls="funnel-fullscreen-options" onClick={() => setOpen(value => !value)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs hover:bg-white/10"><Settings2 size={15}/>Configurar</button>
        <button type="button" onClick={hideAll} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-indigo-200 hover:bg-white/10"><EyeOff size={15}/>Esconder tudo</button>
        <button type="button" onClick={onExit} aria-label="Sair da tela cheia" title="Sair da tela cheia" className="rounded-lg p-2 hover:bg-white/10"><Maximize2 size={15}/></button>
      </div>
      {open && <section id="funnel-fullscreen-options" aria-label="Configurações de tela cheia" className="w-64 max-w-full overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-[#090e1c]/95 p-2 shadow-2xl backdrop-blur-xl" style={{ maxHeight: 'calc(100dvh - 80px)' }}>
        <div className="mb-1 flex items-center justify-between px-2 text-xs text-slate-400">Configurar<button type="button" aria-label="Fechar opções" onClick={() => setOpen(false)} className="rounded p-1 hover:bg-white/10"><X size={14}/></button></div>
        {options.map(option => <button key={option.label} type="button" disabled={option.disabled} aria-pressed={option.active} onClick={() => { option.onSelect(); setOpen(false); }} className={`block w-full rounded-lg px-3 py-2 text-left text-xs transition-colors disabled:opacity-40 ${option.active ? 'bg-indigo-500/20 text-indigo-200' : 'text-slate-200 hover:bg-white/10'}`}>{option.label}</button>)}
      </section>}
    </div>
  );
}

import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { FunnelNode } from '@/types';

export function FunnelSearchPanel({ nodes, onSelect, onClose }: { nodes: FunnelNode[]; onSelect(node: FunnelNode): void; onClose(): void }) {
  const [search, setSearch] = useState('');
  const panelRef = useRef<HTMLElement>(null);
  useOutsideDismiss(true, onClose, panelRef);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const matches = nodes.filter(node => [node.label,node.subtitle,node.type,node.subType].join(' ').toLocaleLowerCase('pt-BR').includes(term));
  return <section ref={panelRef} aria-label="Buscar no funil" className="absolute left-3 top-16 z-40 flex max-h-[calc(100%-5rem)] w-80 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b1220]/95 shadow-2xl backdrop-blur-xl" onMouseDown={event => event.stopPropagation()}>
    <header className="flex items-center gap-2 border-b border-white/10 p-3"><Search size={15} className="shrink-0 text-indigo-300"/><input ref={input} aria-label="Buscar etapa, produto ou canal" value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => { if(event.key === 'Enter' && matches[0]) onSelect(matches[0]); if(event.key === 'Escape'){event.stopPropagation();onClose();} }} className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none" placeholder="Etapa, produto ou canal…"/><button type="button" aria-label="Fechar busca" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-white/10"><X size={14}/></button></header>
    <div className="overflow-y-auto overscroll-contain p-2">{matches.length ? matches.map(node => <button type="button" key={node.id} onClick={() => onSelect(node)} className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-white/5"><span className="block truncate text-xs font-semibold text-slate-100">{node.label}</span><span className="block truncate text-[10px] text-slate-500">{node.subtitle || node.type}</span></button>) : <p className="p-3 text-xs text-slate-400">Nenhuma etapa encontrada.</p>}</div>
  </section>;
}

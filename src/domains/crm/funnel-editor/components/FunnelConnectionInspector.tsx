import { useRef } from 'react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { X } from 'lucide-react';
import type { FunnelConnection } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';

export function FunnelConnectionInspector({ connection, onChange, onClose, onDelete }: { connection: FunnelConnection; onChange(changes: Partial<FunnelConnection>): void; onClose(): void; onDelete(): void }) {
  const panelRef = useRef<HTMLElement>(null);
  useOutsideDismiss(true, onClose, panelRef);
  return <section ref={panelRef} aria-label="Configurar conexão" onMouseDown={event => event.stopPropagation()} className="absolute right-3 top-16 z-40 w-72 max-w-[calc(100%-1.5rem)] space-y-3 rounded-2xl border border-white/15 bg-[#0b1220]/95 p-4 shadow-2xl backdrop-blur-xl">
    <header className="flex items-center justify-between"><h3 className="text-xs font-semibold">Conexão selecionada</h3><button type="button" onClick={onClose} aria-label="Fechar conexão" className="rounded p-1 hover:bg-white/10"><X size={14}/></button></header>
    <label className="block space-y-1 text-xs text-slate-400">Rótulo<input maxLength={80} value={connection.label || ''} onChange={event => onChange({label:event.target.value})} placeholder="Ex.: Comprou" className="w-full rounded-xl border border-white/10 bg-black/30 p-2 text-white outline-none focus:border-indigo-300/40"/></label>
    <div className="flex flex-wrap gap-1">{['Comprou','Abandonou','Precisa de atendimento'].map(label => <button key={label} type="button" onClick={() => onChange({label})} className="rounded-lg bg-white/5 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10">{label}</button>)}</div>
    <label className="block space-y-1 text-xs text-slate-400">Intenção<HubSelect value={connection.intent || 'neutral'} onChange={event => onChange({intent:event.target.value as FunnelConnection['intent']})} className="w-full rounded-xl border border-white/10 bg-slate-950 p-2 text-white"><option value="neutral">Fluxo normal</option><option value="conversion">Conversão</option><option value="recovery">Recuperação</option><option value="loop">Retorno</option><option value="upsell">Oferta adicional</option></HubSelect></label>
    <button type="button" onClick={onDelete} className="text-xs text-rose-300">Excluir conexão</button>
  </section>;
}

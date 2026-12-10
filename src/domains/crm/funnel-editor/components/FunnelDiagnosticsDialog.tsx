import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { FunnelDiagnostic } from '../diagnostics';

const appearance = {
  error: { icon: AlertTriangle, label: 'Precisa corrigir', classes: 'border-rose-400/20 bg-rose-400/[0.06] text-rose-200' },
  warning: { icon: AlertTriangle, label: 'Revisar', classes: 'border-amber-400/20 bg-amber-400/[0.06] text-amber-100' },
  info: { icon: Info, label: 'Sugestão', classes: 'border-sky-400/20 bg-sky-400/[0.05] text-sky-100' },
} as const;

export function FunnelDiagnosticsDialog({ open, findings, onClose, onSelectNode }: {
  open: boolean; findings: FunnelDiagnostic[]; onClose(): void; onSelectNode(nodeId: string): void;
}) {
  if (!open) return null;
  const errors = findings.filter(item => item.severity === 'error').length;
  const warnings = findings.filter(item => item.severity === 'warning').length;
  return <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="funnel-diagnostics-title">
    <section className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b1222] shadow-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5"><div><h2 id="funnel-diagnostics-title" className="font-bold text-white">Revisão do funil</h2><p className="mt-1 text-xs text-slate-400">Checagem estrutural e de configuração. Não representa análise de desempenho.</p></div><button type="button" onClick={onClose} aria-label="Fechar revisão" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18}/></button></header>
      <div className="flex gap-2 border-b border-white/10 px-6 py-3 text-xs"><span className="rounded-full bg-rose-400/10 px-3 py-1 text-rose-200">{errors} erros</span><span className="rounded-full bg-amber-400/10 px-3 py-1 text-amber-100">{warnings} pontos para revisar</span><span className="rounded-full bg-sky-400/10 px-3 py-1 text-sky-100">{findings.length - errors - warnings} sugestões</span></div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">{findings.length === 0 ? <div className="flex flex-col items-center py-12 text-center"><CheckCircle2 className="mb-3 text-emerald-300" size={34}/><strong className="text-white">O fluxo passou pela revisão estrutural</strong><p className="mt-1 text-xs text-slate-400">Confira também os dados e integrações nas fontes conectadas.</p></div> : findings.map(item => { const style = appearance[item.severity]; const Icon = style.icon; return <button type="button" key={item.id} disabled={!item.nodeId} onClick={() => item.nodeId && onSelectNode(item.nodeId)} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left disabled:cursor-default ${style.classes}`}><Icon size={17} className="mt-0.5 shrink-0"/><span className="min-w-0 flex-1"><strong className="block text-xs">{item.title}</strong><span className="mt-1 block text-[11px] opacity-75">{item.detail}</span></span>{item.nodeId && <span className="shrink-0 text-[10px] font-semibold opacity-70">Abrir bloco</span>}</button>; })}</div>
      <footer className="border-t border-white/10 px-6 py-3 text-[10px] text-slate-500">As sugestões ajudam a revisar o desenho; um caminho com múltiplas entradas ou finais pode ser intencional.</footer>
    </section>
  </div>;
}

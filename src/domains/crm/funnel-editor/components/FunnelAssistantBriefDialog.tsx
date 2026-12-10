import { useMemo, useState } from 'react';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import type { FunnelBlueprint } from '@/types';

export function FunnelAssistantBriefDialog({ funnel, onClose }: { funnel: FunnelBlueprint; onClose(): void }) {
  const [request, setRequest] = useState('');
  const [copied, setCopied] = useState(false);
  const brief = useMemo(() => [
    `Tarefa para DaVinci: ${request.trim() || '[descreva a alteração desejada]'}`,
    `Funil: ${funnel.title}`,
    `Objetivo: ${funnel.primaryGoal || 'não definido'} · Nicho: ${funnel.businessNiche || 'não definido'}`,
    `Produto vinculado: ${funnel.linkedOfferTitle || funnel.linkedProductId || 'nenhum'}`,
    `Canais: ${(funnel.acquisitionChannels || []).join(', ') || 'não definidos'}`,
    `Blocos atuais: ${(funnel.nodes || []).map(node => `${node.label} [${node.type}/${node.subType}]`).join(' → ') || 'nenhum'}`,
    'Regras: proponha alterações no canvas, preserve conteúdo não relacionado, explique as mudanças e aguarde aprovação antes de publicar ou executar integrações.',
  ].join('\n'), [funnel, request]);

  const copyBrief = async () => {
    await navigator.clipboard.writeText(brief);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return <div onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="funnel-assistant-title">
    <section className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#0b1222] shadow-2xl">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-5"><div className="flex items-center gap-3"><span className="rounded-xl bg-violet-400/15 p-2 text-violet-200"><Sparkles size={19}/></span><div><h2 id="funnel-assistant-title" className="font-bold text-white">Preparar pedido para DaVinci</h2><p className="text-xs text-slate-400">Resumo do funil e instrução em formato pronto para integração futura.</p></div></div><button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={18}/></button></header>
      <div className="space-y-4 p-6"><label className="block text-xs font-semibold text-slate-300">O que você quer mudar ou criar?<textarea value={request} onChange={event => setRequest(event.target.value)} rows={3} placeholder="Ex.: adicione um caminho de recuperação para quem iniciou o checkout e não comprou." className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white placeholder:text-slate-600 focus:border-violet-300/50 focus:outline-none"/></label><div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.04] p-3 text-[11px] text-amber-100/80">A conexão com a IA ainda não está ativa. Este recurso prepara o contexto e a regra de aprovação; ele não altera o funil nem executa ações.</div><div><div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Prévia do pedido</div><pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] leading-5 text-slate-300">{brief}</pre></div></div>
      <footer className="flex justify-end gap-2 border-t border-white/10 bg-black/20 px-6 py-4"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white">Fechar</button><button type="button" onClick={() => void copyBrief()} className="inline-flex items-center gap-2 rounded-xl bg-violet-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-violet-300">{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'Copiado' : 'Copiar pedido'}</button></footer>
    </section>
  </div>;
}

import { ArrowLeftRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { useFunnelDocument } from '../hooks/useFunnelDocument';
import { HubSelect } from '@/shared/components/HubSelect';

type Version = ReturnType<typeof useFunnelDocument>['versions'][number];
interface FunnelVersionsDialogProps {
  open: boolean;
  versions: Version[];
  loading: boolean;
  saving: boolean;
  onClose: () => void;
  onRestore: (version: Version) => void;
}

export function FunnelVersionsDialog({ open, versions, loading, saving, onClose, onRestore }: FunnelVersionsDialogProps) {
  const [compareVersionId, setCompareVersionId] = useState('');
  const [targetId,setTargetId] = useState('');
  const comparison = useMemo(() => {
    const selected = versions.find(version => version.id === compareVersionId);
    const latest = versions.find(v=>v.id===targetId) || versions[0];
    if (!selected || !latest || selected.id === latest.id) return null;
    return {
      selected,
      latest,
      nodeDelta: (latest.snapshot.nodes?.length || 0) - (selected.snapshot.nodes?.length || 0),
      connectionDelta: (latest.snapshot.connections?.length || 0) - (selected.snapshot.connections?.length || 0),
      titleChanged: latest.snapshot.title !== selected.snapshot.title,
    };
  }, [compareVersionId, targetId, versions]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="funnel-version-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-400/30 bg-[#090e1c] text-white shadow-2xl" onClick={event => event.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-white/10 p-5">
          <div><h2 id="funnel-version-title" className="text-lg font-bold">Histórico de versões</h2><p className="mt-1 text-xs text-gray-400">Até 20 salvamentos manuais recentes</p></div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Fechar histórico"><X size={18} /></button>
        </header>
        <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
          {versions.length > 1 && <div className="rounded-xl border border-indigo-300/15 bg-indigo-300/[0.04] p-3"><label className="flex items-center gap-2 text-xs font-semibold text-slate-300"><ArrowLeftRight size={15} className="text-indigo-200"/>Versão inicial<HubSelect value={compareVersionId} onChange={event => setCompareVersionId(event.target.value)} className="ml-auto max-w-[60%] rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-xs text-white"><option value="">Escolha uma versão</option>{versions.map(version => <option key={version.id} value={version.id}>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(version.createdAt)} · {version.snapshot.title || 'Sem título'}</option>)}</HubSelect></label><label className="mt-2 flex items-center gap-2 text-xs">Versão final<HubSelect className="ml-auto max-w-[60%]" value={targetId} onChange={event=>setTargetId(event.target.value)}><option value="">Mais recente</option>{versions.slice(1).map(v=><option key={v.id} value={v.id}>{new Date(v.createdAt).toLocaleString('pt-BR')} · {v.snapshot.title}</option>)}</HubSelect></label>{comparison && <p className="mt-2 text-[11px] text-slate-400">Variação entre versões · {comparison.nodeDelta >= 0 ? '+' : ''}{comparison.nodeDelta} blocos · {comparison.connectionDelta >= 0 ? '+' : ''}{comparison.connectionDelta} conexões{comparison.titleChanged ? ' · título alterado' : ''}. Métricas e conteúdo dos blocos permanecem no snapshot para consulta.</p>}</div>}
          {loading ? <p className="py-8 text-center text-sm text-gray-400">Carregando versões…</p>
            : versions.length === 0 ? <p className="py-8 text-center text-sm text-gray-400">Ainda não há versões salvas manualmente.</p>
              : versions.map(version => (
                <div key={version.id} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div><p className="text-sm font-semibold">{version.snapshot.title || 'Funil sem título'}</p><time className="mt-1 block text-xs text-gray-400">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(version.createdAt)}</time><p className="mt-1 text-xs text-gray-500">{version.snapshot.nodes?.length || 0} blocos · {version.snapshot.connections?.length || 0} conexões</p></div>
                  <button type="button" disabled={saving} onClick={() => onRestore(version)} className="shrink-0 rounded-lg bg-indigo-500/20 px-3 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/30 disabled:opacity-50">{saving ? 'Restaurando…' : 'Restaurar'}</button>
                </div>
              ))}
        </div>
      </section>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import type { Editor } from 'tldraw';
import { canvasService, type CanvasCheckpoint } from '@/services/canvasService';

interface Props {
  orgId: string;
  canvasId: string;
  userId: string;
  title: string;
  editor: Editor;
  standalone: boolean;
  disabled: boolean;
}

export default function CanvasVersions({orgId, canvasId, userId, title, editor, standalone, disabled}: Props) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [versions, setVersions] = useState<CanvasCheckpoint[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [label, setLabel] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function refresh() {
    setBusy(true);
    setFailed(false);
    try {
      setVersions(await canvasService.listCheckpoints(orgId, canvasId, userId));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy || disabled) return;
    setBusy(true);
    try {
      await canvasService.saveCheckpoint(orgId, canvasId, userId, label.trim() || title, editor.store.getStoreSnapshot('document'));
      setLabel('');
      toast.success('Versão guardada.');
      await refresh();
    } catch {
      toast.error('Não foi possível guardar a versão. Confira sua conexão e o tamanho do quadro.');
    } finally {
      setBusy(false);
    }
  }

  async function restore(version: CanvasCheckpoint) {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const id = await canvasService.restoreCheckpoint(orgId, canvasId, userId, version.id, title);
      toast.success('Cópia criada. O quadro original foi preservado.');
      if (mounted.current && dialog.current?.open) navigate(standalone ? '/ideas-studio/canvas/' + id : '/canvas/' + id);
    } catch {
      toast.error('Não foi possível criar uma cópia dessa versão.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" aria-label="Histórico de versões" title="Histórico de versões" disabled={disabled || busy}
      className="flex items-center gap-2 rounded-lg p-2 text-sm text-text-main hover:bg-surface-glass disabled:opacity-50"
      onClick={() => { dialog.current?.showModal(); void refresh(); }}>
      <History size={17}/><span className="hidden md:inline">Versões</span>
    </button>
    <dialog ref={dialog} aria-label="Histórico de versões" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      className="m-auto w-[min(94vw,30rem)] rounded-2xl bg-transparent text-text-main backdrop:bg-black/60">
      <section className="hub-panel p-5">
        <header className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Minhas versões</h2>
          <button type="button" aria-label="Fechar histórico" className="p-2" onClick={() => dialog.current?.close()}><X size={16}/></button>
        </header>
        <p className="text-sm text-text-muted">Guarde uma versão antes de editar. Restaurar cria outra prancheta com o conteúdo salvo.</p>
        <form className="my-4 flex gap-2" onSubmit={event => {event.preventDefault(); void save();}}>
          <input aria-label="Nome da versão" maxLength={80} value={label} onChange={event => setLabel(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-text-muted/25 px-3 text-sm" placeholder="Nome opcional"/>
          <button disabled={busy || disabled} className="rounded-lg bg-primary-500/20 px-3 py-2 text-sm text-text-main disabled:opacity-50">Guardar versão</button>
        </form>
        {busy ? <p role="status">Aguarde…</p> : failed ?
          <button type="button" onClick={() => void refresh()}>Falha ao consultar. Tentar novamente</button> :
          versions.length === 0 ? <p className="text-sm text-text-muted">Nenhuma versão guardada.</p> :
          <ul className="max-h-[42dvh] divide-y divide-text-muted/15 overflow-y-auto">
            {versions.map(v => <li key={v.id} className="flex items-center gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1"><p className="truncate">{v.label}</p><time className="text-xs text-text-muted">{v.date.toLocaleString('pt-BR')}</time></div>
              <button type="button" disabled={disabled} onClick={() => void restore(v)} className="flex items-center gap-2 rounded-lg p-2 text-primary-400">
                <RotateCcw size={14}/>Restaurar cópia
              </button>
            </li>)}
          </ul>}
      </section>
    </dialog>
  </>;
}

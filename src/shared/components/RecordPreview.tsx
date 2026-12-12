import { useEffect, useRef } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

export interface RecordPreviewData {
  title: string;
  kind: string;
  fields: { label: string; value: string }[];
  open: () => void;
  discuss?: () => void;
}

/** Shared read-only preview. Callers supply records already authorized by their data source. */
export function RecordPreview({ data, onClose }: { data: RecordPreviewData; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const buttons = panel.current?.querySelectorAll<HTMLButtonElement>('button');
      if (!buttons?.length) return;
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); if (previous?.isConnected) previous.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[9999] flex justify-end bg-black/25 backdrop-blur-sm" onClick={onClose}>
      <aside ref={panel} role="dialog" aria-modal="true" aria-labelledby="record-preview-title" className="hub-panel m-2 flex w-full max-w-md flex-col overflow-y-auto rounded-2xl p-6" onClick={event => event.stopPropagation()}>
        <header className="flex items-start justify-between gap-4">
          <div><p className="text-xs text-text-muted">{data.kind}</p><h2 id="record-preview-title" className="mt-2 break-words text-xl font-semibold">{data.title}</h2></div>
          <button type="button" onClick={onClose} aria-label="Fechar prévia" className="rounded-lg p-2 hover:bg-white/10"><X size={18}/></button>
        </header>
        <dl className="my-6 space-y-4">{data.fields.map(field => <div key={field.label}><dt className="text-xs text-text-muted">{field.label}</dt><dd className="mt-1 break-words text-sm">{field.value}</dd></div>)}</dl>
        <p className="mb-6 text-xs text-text-muted">Abra o cadastro para consultar o histórico e as informações completas.</p>
        {data.discuss && <button type="button" className="mb-3 rounded-xl border border-current/15 px-4 py-3 text-sm" onClick={() => { onClose(); data.discuss?.(); }}>Conversar com Davinci sobre este registro</button>}
        <button type="button" className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-primary-500/15 px-4 py-3 font-semibold text-primary-400" onClick={() => { onClose(); data.open(); }}>Abrir cadastro <ArrowUpRight size={16}/></button>
      </aside>
    </div>
  );
}

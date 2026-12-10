import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, RotateCcw, X } from 'lucide-react';
import { Button } from '@shared/design-system';
import {
  defaultLayout, moveWidget, widgetLabels, widgetSizes,
  type WidgetId, type WidgetLayout,
} from './dashboardModel';

const sizeNames = { compact: 'Compacto', regular: 'Médio', large: 'Grande', wide: 'Amplo' };

export function WidgetCustomizer({ layout, close, save }: {
  layout: WidgetLayout;
  close: () => void;
  save: (layout: WidgetLayout) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [draft, setDraft] = useState(layout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragged, setDragged] = useState<WidgetId | null>(null);

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await save(draft);
      close();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível salvar o layout.');
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClick={event => dismissDialogBackdrop(event, close, busy)} aria-labelledby={titleId} data-dock-suppress="true"
      onCancel={event => { event.preventDefault(); if (!busy) close(); }}
      className="finance-widget-editor personal-finance-panel m-auto w-[calc(100%-1.5rem)] max-w-xl text-text-main backdrop:bg-black/65 backdrop:backdrop-blur-sm">
      <header className="flex items-start justify-between gap-3 border-b border-text-muted/15 p-4 sm:px-6">
        <div>
          <h2 id={titleId} className="text-lg font-semibold">Personalizar widgets</h2>
          <p className="mt-1 text-xs text-text-muted">Arraste ou use as setas para ordenar. No celular, os widgets ocupam a largura da tela.</p>
        </div>
        <Button size="sm" variant="ghost" onClick={close} disabled={busy} aria-label="Fechar personalização"><X size={18} /></Button>
      </header>
      <div className="finance-widget-editor-list grid gap-2 p-4 sm:px-6">
        {draft.order.map((id, index) => {
          const label = widgetLabels[id];
          const hidden = draft.hidden.includes(id);
          return (
            <section key={id} className="finance-widget-setting"
              onDragOver={event => { if (dragged && !busy) event.preventDefault(); }}
              onDrop={event => {
                if (!dragged || busy) return;
                event.preventDefault();
                setDraft(current => moveWidget(current, dragged, index));
                setDragged(null);
              }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="finance-widget-grip" aria-hidden="true" draggable={!busy}
                    onDragStart={event => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', id);
                      setDragged(id);
                    }} onDragEnd={() => setDragged(null)}><GripVertical size={17} /></span>
                  <h3 className="text-sm font-semibold">{label}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" aria-label={`Subir ${label}`} disabled={busy || index === 0}
                    onClick={() => setDraft(current => moveWidget(current, id, index - 1))}><ArrowUp size={15} /></Button>
                  <Button size="sm" variant="ghost" aria-label={`Descer ${label}`} disabled={busy || index === draft.order.length - 1}
                    onClick={() => setDraft(current => moveWidget(current, id, index + 1))}><ArrowDown size={15} /></Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-text-muted">
                  <input type="checkbox" checked={!hidden} disabled={busy} aria-label={`Mostrar ${label}`}
                    onChange={() => setDraft(current => ({
                      ...current, hidden: hidden ? current.hidden.filter(item => item !== id) : [...current.hidden, id],
                    }))} />
                  Visível
                </label>
                <div className="finance-widget-size-options" role="group" aria-label={`Tamanho de ${label}`}>
                  {widgetSizes.map(size => (
                    <button key={size} type="button" disabled={hidden || busy} aria-pressed={draft.sizes[id] === size}
                      onClick={() => setDraft(current => ({ ...current, sizes: { ...current.sizes, [id]: size } }))}>{sizeNames[size]}</button>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-text-muted/15 p-4 sm:px-6">
        {error && <p className="w-full text-sm text-accent-error" role="alert">{error}</p>}
        <Button size="sm" variant="ghost" disabled={busy} className="gap-1.5"
          onClick={() => setDraft(defaultLayout)}><RotateCcw size={14} /> Restaurar padrão</Button>
        <Button size="sm" isLoading={busy} onClick={() => void submit()}>Salvar layout</Button>
      </footer>
    </dialog>
  );
}

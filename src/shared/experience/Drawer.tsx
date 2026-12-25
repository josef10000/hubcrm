import { useRef, useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';

export function Drawer({
  title,
  children,
  onClose,
  dirty = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  dirty?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const close = () => {
    if (!dirty || window.confirm('Descartar alterações não salvas?')) onClose();
  };
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className="x19-drawer"
      onClick={(e) => dismissDialogBackdrop(e, close)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header className="flex items-center justify-between gap-3 pb-4">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <button type="button" aria-label="Fechar detalhes" onClick={close} className="p-2">
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

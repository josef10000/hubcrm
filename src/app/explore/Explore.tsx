import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronRight, Compass, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions } from '@auth';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import { directory } from './directory';
import './explore.css';

export default function Explore({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const trigger = useRef<string>('');
  const { isOwner } = useOrgQueryScope();
  const { hasPermission } = usePermissions();
  const areas = directory(isOwner, hasPermission);
  const [name, open] = useState('');
  const area = areas.find((a) => a.name === name);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useLayoutEffect(() => {
    pane.current?.scrollTo(0, 0);
    if (area) back.current?.focus();
    else if (trigger.current)
      Array.from(pane.current?.querySelectorAll('button') || [])
        .find((b) => b.ariaLabel === trigger.current)
        ?.focus();
  }, [area?.name]);
  return (
    <dialog
      className="hub-explore"
      ref={ref}
      aria-labelledby="hub-explore-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => dismissDialogBackdrop(e, close)}
    >
      <header className="flex items-center gap-3 border-b border-current/10 p-4 sm:px-6">
        {area ? (
          <button
            className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-primary-400 hover:bg-primary-500/10"
            ref={back}
            onClick={() => open('')}
          >
            <ArrowLeft size={16} />
            Áreas
          </button>
        ) : (
          <Compass size={24} className="text-primary-400" />
        )}
        <h2 id="hub-explore-title" className="flex-1 text-lg font-semibold tracking-tight">
          {area?.name || 'Explorar o Hub'}
        </h2>
        <button
          aria-label="Fechar diretório"
          className="rounded-xl p-2 hover:bg-primary-500/10"
          onClick={close}
        >
          <X size={19} />
        </button>
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6" ref={pane}>
        {!area ? (
          <div className="explore-grid">
            {areas.map(({ icon: Icon, name, summary }) => (
              <button
                aria-label={name}
                key={name}
                onClick={() => {
                  trigger.current = name;
                  open(name);
                }}
              >
                <span className="explore-mark">
                  <Icon size={20} />
                </span>
                <span className="flex-1">
                  <strong>{name}</strong>
                  <small>{summary}</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        ) : (
          <nav aria-label={'Destinos de ' + area.name} className="space-y-5">
            {Array.from(new Set(area.items.map((i) => i.group))).map((g) => (
              <section key={g || 'main'}>
                {g && <h3 className="mb-2 text-sm font-semibold text-primary-400">{g}</h3>}
                <div className="explore-grid">
                  {area.items
                    .filter((i) => i.group === g)
                    .map(({ href, label, description, icon: Icon, newTab }) => (
                      <Link
                        to={href}
                        key={href}
                        target={newTab ? '_blank' : undefined}
                        rel={newTab ? 'noopener noreferrer' : undefined}
                        aria-label={newTab ? label + ' (nova guia)' : label}
                        onClick={(e) => {
                          if (!newTab && !e.ctrlKey && !e.metaKey && !e.shiftKey) close();
                        }}
                      >
                        <Icon size={18} className="text-primary-400" />
                        <span className="flex-1">
                          <strong>{label}</strong>
                          {description && <small>{description}</small>}
                        </span>
                        {newTab ? <ArrowUpRight size={16} /> : <ChevronRight size={14} />}
                      </Link>
                    ))}
                </div>
              </section>
            ))}
          </nav>
        )}
      </div>
    </dialog>
  );
}

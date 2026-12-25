import { useState, useRef, useEffect, useLayoutEffect, type ReactNode } from 'react';
import { ChevronDown, Search, Star, History, Layers, Check, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '@auth';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import './experience.css';
type Item = { id: string; label: string; group: string; icon?: LucideIcon; badge?: ReactNode };
type Props = { name: string; value: string; items: readonly Item[]; onChange: (id: string) => void };
export function usePreference<T>(key: string, initial: T) {
  const [data, set] = useState<{ key: string; value: T }>(() => ({ key, value: read() }));
  function read() {
    try {
      const v = localStorage.getItem(key);
      return v === null ? initial : (JSON.parse(v) as T);
    } catch {
      return initial;
    }
  }
  if (data.key !== key) set({ key, value: read() });
  const change = (value: T) => {
    set({ key, value });
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* session only */
    }
  };
  return [data.value, change] as const;
}
export function useScope19(name: string) {
  const { user, userProfile } = useAuth();
  return JSON.stringify(['hub19', user?.uid, userProfile?.orgId, name]);
}
export function SectionNav(props: Props) {
  const scope = useScope19(props.name);
  return <Sections key={scope} {...props} scope={scope} />;
}
function Sections({ items, name, value, onChange, scope }: Props & { scope: string }) {
  const active = items.find((i) => i.id === value);
  const groups = [...new Set(items.map((i) => i.group))];
  const [menu, show] = useState<{ anchor: HTMLElement; group?: string; shortcuts?: boolean }>();
  const [query, search] = useState('');
  const [pins, pin] = usePreference<string[]>(scope + '.pins', []);
  const [recent, remember] = usePreference<string[]>(scope + '.recent', []);
  const dialog = useRef<HTMLDialogElement>(null);
  const norm = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
  useEffect(() => {
    if (active && recent[0] !== value) remember([value, ...recent.filter((v) => v !== value)].slice(0, 5));
  }, [active, value, recent, remember]);
  useLayoutEffect(() => {
    if (!menu) return;
    const d = dialog.current!;
    d.showModal();
    const position = () => {
      const r = menu.anchor.getBoundingClientRect();
      d.style.left = Math.max(10, Math.min(r.left, window.innerWidth - d.offsetWidth - 10)) + 'px';
      d.style.top = Math.max(10, Math.min(r.bottom + 6, window.innerHeight - d.offsetHeight - 10)) + 'px';
    };
    position();
    const ob = new ResizeObserver(position);
    ob.observe(d);
    window.addEventListener('resize', position);
    return () => {
      ob.disconnect();
      window.removeEventListener('resize', position);
      d.close();
    };
  }, [menu]);
  function close() {
    show(undefined);
    search('');
  }
  function row(i: Item) {
    const Icon = i.icon || Layers,
      saved = pins.includes(i.id);
    return (
      <div className="x19-row" key={i.id}>
        <button
          type="button"
          aria-current={i.id === value ? 'page' : undefined}
          onClick={() => {
            close();
            onChange(i.id);
          }}
        >
          <Icon size={17} />
          {i.label}
          {i.badge}
          {i.id === value && <Check size={15} />}
        </button>
        <button
          type="button"
          disabled={!saved && pins.length >= 4}
          title={saved ? 'Desafixar' : 'Até quatro favoritos'}
          aria-label={(saved ? 'Desafixar ' : 'Fixar ') + i.label}
          aria-pressed={saved}
          onClick={() => pin(saved ? pins.filter((v) => v !== i.id) : [...pins, i.id])}
        >
          <Star size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    );
  }
  const matches = items.filter((i) => norm(i.label + ' ' + i.group).includes(norm(query)));
  const entries = (ids: string[]) => ids.flatMap((id) => items.filter((i) => i.id === id)).map(row);
  return (
    <nav aria-label={name} className="x19-nav">
      <div className="x19-bar">
        {groups.map((g) => (
          <button
            key={g}
            type="button"
            className="x19-group"
            aria-expanded={menu?.group === g}
            aria-haspopup="dialog"
            data-selected={active?.group === g}
            onClick={(e) => show({ anchor: e.currentTarget, group: g })}
          >
            {g}
            <ChevronDown size={14} />
          </button>
        ))}
        <button
          type="button"
          aria-label={'Navegar em ' + name}
          aria-haspopup="dialog"
          className="x19-page"
          onClick={(e) => show({ anchor: e.currentTarget })}
        >
          <Layers size={16} />
          {active?.label || name}
          <ChevronDown size={14} />
        </button>
        <button
          type="button"
          title="Buscar nesta área"
          aria-label={'Buscar em ' + name}
          onClick={(e) => show({ anchor: e.currentTarget })}
        >
          <Search size={17} />
        </button>
        <button
          type="button"
          title="Favoritos e recentes"
          aria-label="Favoritos e recentes"
          onClick={(e) => show({ anchor: e.currentTarget, shortcuts: true })}
        >
          <History size={17} />
        </button>
      </div>
      {menu && (
        <dialog
          data-hub-popup=""
          ref={dialog}
          aria-label={menu.group || name}
          className="x19-menu"
          onCancel={close}
          onClick={(e) => dismissDialogBackdrop(e, close)}
        >
          <div className="x19-head">
            <b>{menu.group || (menu.shortcuts ? 'Atalhos' : name)}</b>
            <button type="button" aria-label="Fechar" onClick={close}>
              <X size={17} />
            </button>
          </div>
          {menu.group ? (
            items.filter((i) => i.group === menu.group).map(row)
          ) : menu.shortcuts ? (
            <>
              <small>Favoritos · {pins.length}/4</small>
              {pins.length ? entries(pins) : <p>Use a estrela ao lado de uma tela para fixá-la.</p>}
              <small>Recentes</small>
              {entries(recent.filter((id) => !pins.includes(id)))}
            </>
          ) : (
            <>
              <input
                type="search"
                aria-label="Buscar tela"
                placeholder="Buscar tela…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {groups.map((g) => {
                const list = matches.filter((i) => i.group === g);
                return list.length ? (
                  <div key={g}>
                    <small>{g}</small>
                    {list.map(row)}
                  </div>
                ) : null;
              })}
              {!matches.length && <p>Nenhuma tela encontrada.</p>}
            </>
          )}
        </dialog>
      )}
    </nav>
  );
}

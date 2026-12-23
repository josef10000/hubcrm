import { useState, useLayoutEffect, useRef, useEffect, type ReactNode } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Ellipsis,
  History,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Star,
  X,
  Bot,
} from 'lucide-react';
import { Button } from '@shared/design-system';
import { useUI } from '@/contexts/UIContext';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { Modal } from '../components/OperationsElements';
import { providerMeta } from '../operationsMeta';
import type { OperationsController } from '../useOperationsCenter';
import { groups, lookup, normalize, recall, tabs, type Section, type Tab } from './sections182';
import './navigation182.css';

function Popup({
  anchor,
  title,
  children,
  close,
  wide,
}: {
  anchor: HTMLElement;
  title: string;
  children: ReactNode;
  close: () => void;
  wide: boolean;
}) {
  const node = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = node.current!;
    const place = () => {
      const box = anchor.getBoundingClientRect();
      const top = wide || window.innerWidth < 720 ? Math.min(window.innerHeight * 0.12, 90) : box.bottom + 6;
      d.style.top = top + 'px';
      d.style.maxHeight = Math.max(100, window.innerHeight - top - 12) + 'px';
      d.style.left =
        (wide || window.innerWidth < 720
          ? (window.innerWidth - d.offsetWidth) / 2
          : Math.max(10, Math.min(box.left, window.innerWidth - d.offsetWidth - 12))) + 'px';
    };
    d.showModal();
    place();
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      d.close();
    };
  }, [anchor, wide]);
  return (
    <dialog
      ref={node}
      aria-label={title}
      className={'ops-pop182' + (wide ? ' is-wide' : '')}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <div className="on182-caption">
          {title}
          <button aria-label="Fechar menu" onClick={close}>
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
type Props = {
  tab: Tab;
  scope: string;
  controller: OperationsController;
  go: (next: Tab, id?: string) => void;
  newOrder: () => void;
};
export function Navigation182({ tab, scope, controller, go, newOrder }: Props) {
  const { data, busy, loading } = controller;
  const { focusMode, setFocusMode } = useUI();
  const privateMode = useHubPrivacy();
  const [menu, setMenu] = useState<{ key: string; anchor: HTMLElement }>();
  const [query, search] = useState('');
  const [confirm, ask] = useState<boolean>();
  const [pinned, pin] = useState(() => recall(scope + '.pins', 4));
  const [recent, remember] = useState(() => recall(scope + '.recent', 5));
  const active = groups.find((g) => g.items.some((i) => i.id === tab))!;
  const group = groups.find((g) => g.name === menu?.key);
  const selected = lookup(tab)!;
  const reviews = data?.executions.filter((x) => x.status === 'awaiting_review').length || 0;
  const searchRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    remember((prev) => [tab, ...prev.filter((x) => x !== tab)].slice(0, 5));
    setMenu(undefined);
  }, [tab]);
  useEffect(() => {
    try {
      localStorage.setItem(scope + '.pins', JSON.stringify(pinned));
      localStorage.setItem(scope + '.recent', JSON.stringify(recent));
    } catch {
      /* Preferences stay in this tab. */
    }
  }, [scope, pinned, recent]);
  function open(key: string, anchor: HTMLElement) {
    search('');
    setMenu({ key, anchor });
  }
  function close() {
    setMenu(undefined);
    search('');
  }
  function visit(next: Tab, id?: string) {
    close();
    go(next, id);
  }
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey)
        return;
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable=true]'))
        return;
      if (e.key === '/' && searchRef.current) {
        e.preventDefault();
        open('Buscar na central', searchRef.current);
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, []);
  const isSearch = menu?.key === 'Buscar na central';
  const term = normalize(query);
  const matches = (s: string) => normalize(s).includes(term);
  const pages = tabs.filter((x) => matches(x.label + ' ' + x.description));
  const agents = privateMode ? [] : data?.agents.filter((a) => matches(a.name + ' ' + a.role)) || [];
  const services =
    data?.connections.filter((c) =>
      matches(providerMeta[c.id].name + ' ' + c.id + (privateMode ? '' : ' ' + c.label)),
    ) || [];
  function item(x: Section) {
    const saved = pinned.includes(x.id);
    return (
      <div key={x.id} className="on182-item">
        <button
          aria-label={x.label}
          aria-current={tab === x.id ? 'page' : undefined}
          onClick={() => visit(x.id)}
        >
          <x.icon size={18} />
          <span>
            {x.label}
            <small>{x.description}</small>
          </span>
          {x.id === 'executions' && reviews > 0 && <b>{reviews}</b>}
        </button>
        <button
          className="on182-pin"
          disabled={!saved && pinned.length >= 4}
          aria-label={(saved ? 'Desafixar ' : 'Fixar ') + x.label}
          aria-pressed={saved}
          title={
            saved
              ? 'Desafixar'
              : pinned.length === 4
                ? 'Desafixe um dos quatro atalhos para incluir outro'
                : 'Fixar nos atalhos'
          }
          onClick={() => pin(saved ? pinned.filter((id) => id !== x.id) : [...pinned, x.id])}
        >
          <Star size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    );
  }
  function shortcuts(ids: Tab[], title: string) {
    if (!ids.length) return null;
    return (
      <>
        <h4>{title}</h4>
        <div className="on182-shortcuts">
          {ids.map((id) => (
            <button key={id} onClick={() => visit(id)}>
              {lookup(id)?.label}
            </button>
          ))}
        </div>
      </>
    );
  }
  const actions = menu?.key === 'Ações';
  const mobile = menu?.key === 'Navegar';
  const more = (
    <button
      className="on182-icon"
      aria-label="Mais ações"
      aria-haspopup="dialog"
      onClick={(e) => open('Ações', e.currentTarget)}
    >
      <Ellipsis size={19} />
    </button>
  );
  return (
    <>
      {focusMode ? (
        <div className="on182-focus">
          <strong>{selected.label}</strong>
          <button onClick={() => setFocusMode(false)}>
            <Minimize2 size={16} /> Sair do foco
          </button>
        </div>
      ) : (
        <>
          <header className="ops-header on182-head">
            <h1>Integrações e agentes</h1>
            <div className="on182-tools">
              <button
                className="on182-search"
                ref={searchRef}
                aria-label="Buscar na central"
                title="Buscar na central (/)"
                onClick={(e) => open('Buscar na central', e.currentTarget)}
              >
                <Search size={17} />
                <span>Buscar</span>
                <kbd>/</kbd>
              </button>
              {more}
              <Button size="sm" disabled={!data} aria-label="Novo pedido" onClick={newOrder}>
                <Plus size={17} />
                <span>Novo pedido</span>
              </Button>
            </div>
          </header>
          <nav className="on182-nav" aria-label="Central de integrações">
            {groups.map((g) => (
              <button
                key={g.name}
                className="on182-group"
                data-active={g === active}
                aria-haspopup="dialog"
                aria-expanded={menu?.key === g.name}
                onClick={(e) => open(g.name, e.currentTarget)}
              >
                <g.icon size={17} />
                {g.name}
                {g === groups[0] && reviews > 0 && <b>{reviews}</b>}
                <ChevronDown size={14} />
              </button>
            ))}
            <button
              className="on182-mobile"
              aria-label="Navegar pelas áreas"
              aria-haspopup="dialog"
              onClick={(e) => open('Navegar', e.currentTarget)}
            >
              <active.icon size={16} />
              {active.name}
              <ChevronRight size={13} />
              <strong>{selected.label}</strong>
              <ChevronDown size={16} />
            </button>
            <span className="on182-current">
              <selected.icon size={15} />
              {selected.label}
            </span>
            <button
              className="on182-icon"
              onClick={(e) => open('Atalhos', e.currentTarget)}
              aria-label="Favoritos e recentes"
              title="Favoritos e recentes"
            >
              <History size={17} />
            </button>
          </nav>
        </>
      )}
      {menu && (
        <Popup anchor={menu.anchor} close={close} title={menu.key} wide={isSearch}>
          {group?.items.map(item)}
          {mobile &&
            groups.map((g) => (
              <details key={g.name} open={g === active}>
                <summary>
                  <g.icon size={17} />
                  {g.name}
                  <ChevronDown size={15} />
                </summary>
                {g.items.map(item)}
              </details>
            ))}
          {actions && (
            <div className="on182-options">
              <button
                disabled={loading || !!busy}
                onClick={() => {
                  close();
                  void controller.refresh(true);
                }}
              >
                <RefreshCw size={16} />
                Atualizar central
              </button>
              <button
                onClick={() => {
                  close();
                  setFocusMode(true);
                }}
              >
                <Maximize2 size={16} />
                Modo foco
              </button>
              {data && (
                <button
                  disabled={!!busy}
                  onClick={() => {
                    close();
                    ask(!data.policy.paused);
                  }}
                >
                  {data.policy.paused ? <Play size={16} /> : <Pause size={16} />}
                  {data.policy.paused ? 'Retomar agentes' : 'Pausar todos os agentes'}
                </button>
              )}
            </div>
          )}
          {isSearch && (
            <input
              autoFocus
              type="search"
              aria-label="Buscar telas, agentes ou serviços"
              placeholder="Tela, agente ou serviço…"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && term) {
                  if (pages[0]) visit(pages[0].id);
                  else if (agents[0]) visit('agents', agents[0].id);
                  else if (services[0]) visit('connections', services[0].id);
                }
              }}
            />
          )}
          {(menu.key === 'Atalhos' || (isSearch && !term)) && (
            <>
              {pinned.length ? (
                shortcuts(pinned, 'Favoritos')
              ) : (
                <p>Use a estrela no menu de cada área para fixar até quatro telas.</p>
              )}
              {shortcuts(
                recent.filter((id) => id !== tab && !pinned.includes(id)),
                'Recentes',
              )}
            </>
          )}
          {isSearch && term && (
            <>
              {pages.length > 0 && <h4>Telas</h4>}
              {pages.map(item)}
              {!!agents.length && <h4>Agentes</h4>}
              {agents.map((a) => (
                <button key={a.id} onClick={() => visit('agents', a.id)}>
                  <Bot size={17} />
                  {a.name}
                </button>
              ))}
              {!!services.length && <h4>Conexões</h4>}
              {services.map((c) => {
                const meta = providerMeta[c.id];
                return (
                  <button key={c.id} onClick={() => visit('connections', c.id)}>
                    <meta.icon size={17} />
                    {meta.name}
                  </button>
                );
              })}
              {!pages.length && !agents.length && !services.length && <p>Nenhum resultado para essa busca.</p>}
            </>
          )}
        </Popup>
      )}
      {confirm !== undefined && (
        <Modal
          title={confirm ? 'Pausar todos os agentes?' : 'Retomar os agentes?'}
          onClose={() => ask(undefined)}
        >
          <p>
            {confirm
              ? 'Novas tarefas ficarão bloqueadas. A VPS interromperá as ativas na próxima verificação.'
              : 'Os agentes poderão executar tarefas conforme suas políticas.'}
          </p>
          <div className="ops-actions">
            <Button variant="outline" onClick={() => ask(undefined)}>
              Cancelar
            </Button>
            <Button
              variant={confirm ? 'danger' : 'primary'}
              disabled={!!busy || data?.policy.paused === confirm}
              onClick={() => {
                ask(undefined);
                void controller.mutate(confirm ? 'pause-operations' : 'resume-operations');
              }}
            >
              {confirm ? 'Confirmar pausa' : 'Confirmar retomada'}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

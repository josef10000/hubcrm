import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  Activity,
  Archive,
  BarChart3,
  Boxes,
  Building2,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  FlaskConical,
  FolderKanban,
  GitFork,
  HeartPulse,
  History,
  Home,
  LayoutDashboard,
  Link2,
  Network,
  PackageSearch,
  PieChart,
  Radio,
  Rocket,
  Search,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Star,
  Workflow,
} from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';

import { businessAreas, businessTools, businessTabs, savedBusinessTools } from './businessCatalog';
const areaIcons = [Home, BarChart3, Sparkles, Boxes, HeartPulse];
const toolIcons: Record<(typeof businessTabs)[number], typeof Home> = {
  vendas: CircleDollarSign,
  lancamentos: Rocket,
  saude: HeartPulse,
  decisoes: CheckCheck,
  simulador: SlidersHorizontal,
  inteligencia: PieChart,
  historico: History,
  pulse: Radio,
  automacoes: Workflow,
  biblioteca: Archive,
  experimentos: FlaskConical,
  distribuicao: Network,
  links: Link2,
  ativos: Building2,
  dependencias: GitFork,
  inicio: LayoutDashboard,
  arvore: Network,
  riscos: ShieldAlert,
  portfolio: FolderKanban,
  dna: PackageSearch,
  qualidade: Activity,
  testes: Settings2,
  dia: CalendarDays,
  studio: BarChart3,
};
function readTools(key: string, limit: number) {
  try {
    return savedBusinessTools(localStorage.getItem(key), limit);
  } catch {
    return [];
  }
}
function remember(key: string, values: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    /* Optional preferences. */
  }
}
export function BusinessNavigation({
  active,
  onChange,
  scope,
}: {
  active: number;
  onChange: (index: number) => void;
  scope: string;
}) {
  const key = `hub-business-favorites:${scope}`;
  const recentKey = 'hub-business-recent:' + scope;
  const [recent, setRecent] = useState<number[]>(() => readTools(recentKey, 3));
  const [favorites, setFavorites] = useState<number[]>(() => readTools(key, 4));
  const [expanded, expand] = useState<number | null>(null);
  const [notice, tell] = useState('');
  const groupRef = useRef<HTMLDivElement>(null);
  const area = businessAreas.findIndex((group) => group.items.some((item) => item.index === active));
  const tool = businessTools[active];
  const [open, setOpen] = useState(false);
  useOutsideDismiss(expanded !== null, () => expand(null), groupRef);
  useEffect(() => {
    setOpen(false);
    expand(null);
    tell('');
    if (businessTabs[active] === 'inicio') return;
    const next = [active, ...readTools(recentKey, 3).filter((item) => item !== active)].slice(0, 3);
    setRecent(next);
    remember(recentKey, next);
  }, [active, recentKey]);
  const [search, setSearch] = useState('');

  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDialogElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useOutsideDismiss(open, close, popup, { additionalRefs: [trigger] });
  function move(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.nativeEvent.isComposing) return;
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-area]'));
    if (!options.length) return;
    const at = options.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Enter' && event.target === input.current) {
      event.preventDefault();
      options[0].click();
      return;
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? at + 1 : at === -1 ? options.length - 1 : at - 1;
    (options[next] ?? input.current)?.focus();
  }
  useEffect(() => {
    const menu = popup.current;
    if (!open || !menu) {
      setSearch('');
      return;
    }
    const media = window.matchMedia('(max-width: 639px)');
    function show() {
      if (!menu) return;
      if (menu.open) menu.close();
      if (media.matches) menu.showModal();
      else menu.show();
      input.current?.focus({ preventScroll: true });
    }
    show();
    media.addEventListener('change', show);
    return () => media.removeEventListener('change', show);
  }, [open]);
  function select(index: number) {
    setOpen(false);
    expand(null);
    tell('');
    onChange(index);
    groupRef.current
      ?.querySelector<HTMLButtonElement>(
        '[data-group="' +
          businessAreas.findIndex((group) => group.items.some((item) => item.index === index)) +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }
  function toggle(index: number) {
    if (!favorites.includes(index) && favorites.length >= 4) {
      tell('Você já tem quatro favoritos. Desmarque uma estrela para fixar outra ferramenta.');
      return;
    }
    const next = favorites.includes(index) ? favorites.filter((item) => item !== index) : [...favorites, index];
    tell('');
    setFavorites(next);
    remember(key, next);
  }
  function itemRow(index: number, compact = false) {
    const item = businessTools[index];
    const Icon = toolIcons[item.id];
    const pinned = favorites.includes(index);
    return (
      <div key={item.id} className="flex min-w-0 items-center gap-1 rounded-xl hover:bg-primary-500/5">
        <button
          type="button"
          data-area
          aria-label={item.label}
          aria-current={active === index ? 'page' : undefined}
          onClick={() => select(index)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-3 text-left text-sm aria-[current=page]:bg-primary-500/10 aria-[current=page]:text-primary-400"
        >
          <Icon size={17} aria-hidden className="shrink-0 text-primary-400" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="block font-medium">{item.label}</span>
            {!compact && <span className="mt-0.5 block text-xs text-text-muted">{item.description}</span>}
          </span>
        </button>
        <button
          type="button"
          aria-pressed={pinned}
          onClick={() => toggle(index)}
          aria-label={`${pinned ? 'Remover' : 'Adicionar'} favorito ${item.label}`}
          className="rounded-lg p-3 text-text-muted hover:bg-primary-500/10 aria-pressed:text-primary-400"
        >
          <Star size={16} fill={pinned ? 'currentColor' : 'none'} />
        </button>
      </div>
    );
  }
  const normalize = (name: string) =>
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const query = normalize(search.trim());
  return (
    <div className="relative mt-4">
      <div ref={groupRef}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Áreas da Central"
            className="grid w-full min-w-0 grid-cols-3 gap-1 sm:flex sm:w-auto sm:flex-wrap"
          >
            {businessAreas.map(({ label }, i) => {
              const Icon = areaIcons[i];
              return (
                <button
                  key={label}
                  type="button"
                  data-group={i}
                  aria-expanded={expanded === i}
                  aria-current={area === i ? 'location' : undefined}
                  onClick={() => {
                    tell('');
                    expand(expanded === i ? null : i);
                  }}
                  className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold text-text-muted transition hover:bg-primary-500/10 aria-[current=location]:text-primary-400 aria-[current=location]:bg-primary-500/10 aria-expanded:ring-1 aria-expanded:ring-primary-400/50 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm"
                >
                  <Icon size={17} aria-hidden />
                  {label}
                  <ChevronDown
                    size={13}
                    aria-hidden
                    className={'hidden sm:block ' + (expanded === i ? 'rotate-180' : '')}
                  />
                </button>
              );
            })}
            <button
              ref={trigger}
              type="button"
              aria-label="Escolher área da Central · Todas"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="business-areas-menu"
              onClick={() => {
                expand(null);
                tell('');
                setOpen(!open);
              }}
              className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border border-current/10 p-2 text-xs text-text-muted hover:text-primary-400 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm"
            >
              <Search size={16} aria-hidden />
              Todas
            </button>
          </nav>
        </div>
        {expanded !== null && (
          <nav aria-label={'Ferramentas de ' + businessAreas[expanded].label} className="hub-panel mt-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2">
              <strong className="text-sm">{businessAreas[expanded].label}</strong>
              <small className="text-text-muted">★ Fixar atalho · {favorites.length}/4</small>
            </div>
            {notice && (
              <p role="status" className="p-2 text-xs text-accent-warning">
                {notice}
              </p>
            )}
            <div className="mt-1 grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
              {businessAreas[expanded].items.map((item) => itemRow(item.index))}
            </div>
          </nav>
        )}
      </div>
      {expanded === null && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div
            aria-label="Caminho da Central"
            className="flex flex-wrap items-center gap-1 text-xs text-text-muted"
          >
            <button
              type="button"
              aria-label={'Mostrar ferramentas de ' + businessAreas[area].label}
              onClick={() => expand(area)}
              className="py-2 hover:text-primary-400"
            >
              {businessAreas[area].label}
            </button>
            <ChevronRight size={13} aria-hidden />
            <strong aria-current="page" className="text-text-main">
              {tool.label}
            </strong>
          </div>
          {favorites.length > 0 && (
            <nav aria-label="Áreas favoritas da Central" className="flex flex-wrap items-center gap-1 text-xs">
              <Star size={13} className="text-primary-400" aria-hidden />
              {favorites.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => select(i)}
                  className="rounded-xl px-2 py-2 text-text-muted hover:text-primary-400"
                >
                  {businessTools[i].label}
                </button>
              ))}
            </nav>
          )}
        </div>
      )}
      {expanded === null && tool.id === 'inicio' && recent.length > 0 && (
        <nav aria-label="Ferramentas recentes" className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <Clock3 size={14} className="text-text-muted" />
          Continuar
          {recent.map((i) => (
            <button
              type="button"
              key={i}
              className="rounded-xl px-2 py-2 text-primary-400 hover:bg-primary-500/10"
              onClick={() => select(i)}
            >
              {businessTools[i].label}
            </button>
          ))}
        </nav>
      )}
      {open && (
        <dialog
          aria-label="Todas as ferramentas"
          ref={popup}
          onKeyDown={move}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) {
              const r = event.currentTarget.getBoundingClientRect();
              if (
                event.clientY < r.top ||
                event.clientY > r.bottom ||
                event.clientX < r.left ||
                event.clientX > r.right
              )
                close();
            }
          }}
          id="business-areas-menu"
          data-hub-popup
          className="hub-panel business-areas-menu absolute left-0 top-full z-40 mx-0 mt-2 max-h-[min(70dvh,38rem)] w-[min(100%,44rem)] text-text-main overflow-hidden rounded-2xl border border-current/10 p-4 shadow-xl"
        >
          <div className="flex shrink-0 gap-2">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-current/10 px-3">
              <Search size={16} />
              <input
                ref={input}
                type="search"
                aria-label="Buscar área"
                placeholder="Buscar uma área…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full bg-transparent py-3 outline-none"
              />
            </label>
            <button type="button" onClick={close} className="px-2 text-sm text-primary-400">
              Fechar
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {businessAreas.map(({ label, items }) => {
                const matches = items.filter((item) => normalize(item.label).includes(query));
                return matches.length ? (
                  <section key={label} className="min-w-0">
                    <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-text-muted">
                      {label}
                    </h2>
                    {matches.map((item) => itemRow(item.index, true))}
                  </section>
                ) : null;
              })}
            </div>
            {!businessTools.some((item) => normalize(item.label).includes(query)) && (
              <p className="py-5 text-sm text-text-muted">Nenhuma ferramenta encontrada.</p>
            )}
            <p className="mt-3 text-xs text-text-muted">
              Escolha até quatro favoritos. A seleção fica neste dispositivo.
            </p>
          </div>
          {notice && (
            <p role="status" className="p-2 text-xs text-accent-warning">
              {notice}
            </p>
          )}
        </dialog>
      )}
    </div>
  );
}

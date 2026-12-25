import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Search, Star } from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';

export const businessSections = [
  'Vendas',
  'Lançamentos',
  'Saúde dos dados',
  'Decisões',
  'Simulador',
  'Inteligência',
  'Linha do tempo',
  'Pulse',
  'Automações',
  'Biblioteca',
  'Experimentos',
  'Canais e sites',
  'Links',
  'Ativos digitais',
  'Dependências',
  'Visão geral',
  'Árvore de negócios', 'Central de riscos', 'Portfólio',
  'DNA do produto', 'Qualidade dos dados', 'Ambiente de testes', 'Meu dia', 'Estratégia 17',
] as const;
export const businessTabs = [
  'vendas',
  'lancamentos',
  'saude',
  'decisoes',
  'simulador',
  'inteligencia',
  'historico',
  'pulse',
  'automacoes',
  'biblioteca',
  'experimentos',
  'distribuicao',
  'links',
  'ativos',
  'dependencias',
  'inicio',
  'arvore', 'riscos', 'portfolio',
  'dna', 'qualidade', 'testes', 'dia', 'studio',
] as const;
const groups = [
  ['Hoje',15,22,0],
  ['Crescimento',5,7,1,11],
  ['Estratégia',23,18,4,10,3,19,21],
  ['Estrutura',16,12,13,14,8,9],
  ['Monitoramento',2,20,17,6],
] as const;
const defaults = [15, 0, 3, 2, 11];
function readFavorites(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(saved))
      return [
        ...new Set(
          saved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < businessTabs.length),
        ),
      ].slice(0, 5);
  } catch {
    /* Local preference may be unavailable. */
  }
  return defaults;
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
  const [favorites, setFavorites] = useState<number[]>(() => readFavorites(key));
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDialogElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useOutsideDismiss(open, close, ref);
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
  useEffect(() => setFavorites(readFavorites(key)), [key]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(favorites));
    } catch {
      /* Optional local preference. */
    }
  }, [key, favorites]);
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
    onChange(index);
    close();
  }
  function toggle(index: number) {
    setFavorites((current) =>
      current.includes(index)
        ? current.filter((n) => n !== index)
        : current.length < 5
          ? [...current, index]
          : [...current.slice(1), index],
    );
  }
  const normalize = (name: string) =>
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const query = normalize(search.trim());
  return (
    <div className="relative mt-5" ref={ref}>
      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={trigger}
          type="button"
          aria-label="Escolher área da Central"
          aria-expanded={open}
          aria-controls="business-areas-menu"
          onClick={() => setOpen((value) => !value)}
          className="hub-panel flex min-w-[12rem] items-center justify-between gap-5 rounded-2xl px-4 py-3 text-left font-semibold transition hover:border-primary-400/40"
        >
          <span className="min-w-0">
            <small className="block text-[10px] font-semibold uppercase tracking-widest text-text-muted">
              Área atual
            </small>
            <span>{businessSections[active]}</span>
          </span>
          <ChevronDown size={17} className={open ? 'rotate-180 transition' : 'transition'} />
        </button>
        <nav
          aria-label="Áreas favoritas da Central"
          className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
        >
          {favorites.map((index) => (
            <button
              key={index}
              type="button"
              aria-current={active === index ? 'page' : undefined}
              onClick={() => select(index)}
              className="rounded-xl px-3 py-2 text-sm text-text-muted transition hover:bg-white/5 hover:text-text-main aria-[current=page]:bg-primary-500/15 aria-[current=page]:text-primary-400"
            >
              {businessSections[index]}
            </button>
          ))}
          {favorites.length === 0 && (
            <span className="text-sm text-text-muted">Marque até cinco áreas favoritas no menu.</span>
          )}
        </nav>
      </div>
      {open && (
        <dialog
          aria-label="Áreas da Central"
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
              {groups.map(([label, ...ids]) => {
                const matches = ids.filter((index) => normalize(businessSections[index]).includes(query));
                return matches.length ? (
                  <section key={label} className="min-w-0">
                    <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                      {label}
                    </h2>
                    <div className="space-y-1">
                      {matches.map((index) => (
                        <div
                          key={index}
                          className="flex min-w-0 items-center gap-1 rounded-xl hover:bg-white/5"
                        >
                          <button
                            data-area
                            type="button"
                            onClick={() => select(index)}
                            aria-current={active === index ? 'page' : undefined}
                            className="min-w-0 flex-1 truncate rounded-xl px-2 py-2.5 text-left text-sm aria-[current=page]:text-primary-400"
                          >
                            {businessSections[index]}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggle(index)}
                            aria-label={`${favorites.includes(index) ? 'Remover' : 'Adicionar'} favorito ${businessSections[index]}`}
                            aria-pressed={favorites.includes(index)}
                            className="rounded-lg p-2 text-primary-400 hover:bg-primary-500/10"
                          >
                            <Star size={15} fill={favorites.includes(index) ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null;
              })}
            </div>
            {!groups.some(([, ...ids]) =>
              ids.some((index) => normalize(businessSections[index]).includes(query)),
            ) && <p className="py-5 text-sm text-text-muted">Nenhuma área encontrada.</p>}
            <p className="mt-3 text-xs text-text-muted">
              Escolha até cinco favoritos. A seleção fica neste dispositivo.
            </p>
          </div>
        </dialog>
      )}
    </div>
  );
}

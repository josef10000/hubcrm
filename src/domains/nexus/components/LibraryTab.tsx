import { WorkspaceBookDetails } from './workspace/WorkspaceBookDetails';
import { lazy, Suspense, useState } from 'react';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  History,
  Library,
  List,
  Plus,
  Star,
  Highlighter,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useNexusStore } from '@store/useNexusStore';
import { HubSelect } from '@/shared/components/HubSelect';
import type { LibraryTabProps } from './library/LibraryTabProps';
import { useLibraryTabController } from '../hooks/useLibraryTabController';
import { button22 as btn, Cover22, Progress22, input22 } from './library/Book22';
import { byBook, statuses, yearCount } from './library/reading22';
import { captureSpace } from '../space22/captureSpace';
const Stats = lazy(() => import('./NexusStats').then((m) => ({ default: m.NexusStats })));
const tabs = [
  ['shelf', 'Minha estante', Library],
  ['collections', 'Coleções', BookMarked],
  ['highlights', 'Destaques', Highlighter],
  ['history', 'Histórico', History],
  ['shared', 'Compartilhados', Users],
] as const;
export function LibraryTab(
  props: LibraryTabProps & { viewing: string | null; read: (id: string, page?: number) => void },
) {
  const c = useLibraryTabController(props);
  const [panel, open] = useState<string>(c.librarySubTab === 'my' ? 'shelf' : 'shared');
  const [filters, toggleFilters] = useState(false);
  const [order, sort] = useState('recent');
  const [stats, showStats] = useState(false);
  const logs = useNexusStore((s) => s.activityLogs);
  const notes = useNexusStore((s) => s.notes);
  const year = new Date().getFullYear();
  const key = 'space.books.goal.' + props.userUid + '.' + year;
  const [goal, setGoal] = useState(() => {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  });
  const reading = logs.filter((l) => l.type === 'reading').sort((a, b) => b.timestamp - a.timestamp);
  const latest =
    reading.map((l) => c.safeBooks.find((b) => b.id === l.bookId && b.status === 'reading')).find(Boolean) ??
    c.safeBooks.find((b) => b.status === 'reading');
  const highlights = notes
    .filter((n) => !n.trashedAt)
    .flatMap((n) => {
      const book = c.safeBooks.find((b) => b.id === (n.bookId || logs.find((l) => l.noteId === n.id)?.bookId));
      return book ? [{ book, n }] : [];
    });
  const reset = () => {
    c.setCategoryFilter('all');
    c.setFavoriteFilter(false);
    c.setStatusFilter('all');
    c.setLibrarySearchQuery('');
    c.setLibraryPage(1);
  };
  const filtered = c.filteredBooks.slice().sort(byBook(order));
  const page = Math.min(c.libraryPage, c.totalPagesCount || 1);
  const community = c.librarySubTab === 'community';
  const details = (community ? c.communityBooks : c.safeBooks).find((b) => b.id === props.viewing);
  const rows = c.viewLayout === 'list';
  const collections = [...new Set([...c.bookCategories, ...c.safeBooks.map((b) => b.category || 'Outros')])];
  return (
    <section aria-label="Biblioteca" className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2" aria-label="Áreas da biblioteca">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              className={btn}
              aria-pressed={panel === id}
              onClick={() => {
                open(id);
                c.setLibrarySubTab(id === 'shared' ? 'shared' : 'my');
                reset();
              }}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>
        <button
          className={btn + ' bg-primary-500/15 text-primary-400'}
          onClick={() => c.setIsAddBookLinkOpen(true)}
        >
          <Plus size={16} />
          Adicionar livro
        </button>
      </header>
      {panel === 'collections' ? (
        <div className="space-y-4">
          <button className={btn} onClick={c.onAddCategory}>
            <Plus size={15} />
            Nova coleção
          </button>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {collections.map((cat) => {
              const items = c.safeBooks.filter(
                (b) => !b.sharedBy && !b.isCommunity && (b.category || 'Outros') === cat,
              );
              return (
                <div key={cat} className="hub-panel min-w-0 space-y-3 p-4">
                  <button
                    className="flex w-full items-center justify-between gap-3 text-left"
                    onClick={() => {
                      reset();
                      c.setCategoryFilter(cat);
                      open('shelf');
                    }}
                  >
                    <span className="min-w-0 break-words font-semibold">
                      {cat} · {items.length}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  <div className="flex gap-2">
                    {items.slice(0, 3).map((b) => (
                      <button
                        key={b.id}
                        className="w-20"
                        aria-label={b.title}
                        onClick={() => c.setViewingBookDetailsId(b.id)}
                      >
                        <Cover22 book={b} />
                      </button>
                    ))}
                  </div>
                  {c.bookCategories.includes(cat) && (
                    <div className="flex flex-wrap gap-2">
                      <button className={btn} onClick={() => c.onEditCategory(cat)}>
                        Renomear
                      </button>
                      <button className={btn} onClick={() => c.onDeleteCategory(cat)}>
                        Remover coleção
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : panel === 'highlights' ? (
        <div className="space-y-3">
          {!highlights.length && (
            <p>Abra um livro e escolha “Anotar” para guardar trechos com a página de origem.</p>
          )}
          {highlights.map(({ book, n }) => (
            <article className="hub-panel space-y-3 p-4" key={n.id}>
              <p className="text-sm text-text-muted">
                {book.title}
                {n.page ? ' · pág. ' + n.page : ''}
              </p>
              <h3 className="break-words font-semibold">{n.title}</h3>
              <blockquote className="whitespace-pre-wrap break-words border-l-2 border-primary-400 pl-3 text-sm">
                {n.content}
              </blockquote>
              <div className="flex flex-wrap gap-2">
                <button className={btn} onClick={() => props.read(book.id, n.page)}>
                  Ver no livro
                </button>
                <Link className={btn} to={'/workspace?tab=notes&item=' + encodeURIComponent(n.id)}>
                  Abrir nota
                </Link>
                <button
                  className={btn}
                  onClick={async () => {
                    try {
                      await captureSpace(c.userUid, {
                        kind: 'task',
                        title: n.title,
                        noteId: n.id,
                        bookId: book.id,
                        page: n.page,
                        content: n.content,
                      });
                      toast.success('Tarefa criada');
                    } catch {
                      toast.error('Não foi possível criar a tarefa');
                    }
                  }}
                >
                  Criar tarefa
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : panel === 'history' ? (
        <div className="space-y-3">
          <div className="hub-panel flex flex-wrap items-center gap-4 p-4">
            <label>
              Meta de livros em {year}
              <input
                aria-label="Meta anual de leitura"
                className={input22 + ' mt-2'}
                type="number"
                min={1}
                max={999}
                value={goal}
                placeholder="Definir meta"
                onChange={(e) => {
                  if (e.target.value && !e.target.validity.valid) return;
                  setGoal(e.target.value);
                  try {
                    localStorage.setItem(key, e.target.value);
                  } catch {
                    toast.error('Não foi possível guardar a meta neste dispositivo');
                  }
                }}
              />
            </label>
            <p className="text-sm">
              {yearCount(c.safeBooks, year)}
              {goal ? ' de ' + goal : ''} concluídos com data registrada
              <br />
              <span className="text-text-muted">Meta pessoal salva neste dispositivo</span>
            </p>
            <button className={btn} aria-expanded={stats} onClick={() => showStats(!stats)}>
              {stats ? 'Ocultar estatísticas' : 'Ver estatísticas'}
            </button>
          </div>
          {stats && (
            <Suspense fallback="Carregando…">
              <Stats />
            </Suspense>
          )}
          <h3 className="font-semibold">Atividade de leitura</h3>
          {!reading.length && <p>Ainda não há páginas lidas registradas.</p>}
          {reading.map((log) => {
            const book = c.safeBooks.find((b) => b.id === log.bookId);
            return (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-current/10 py-3 text-sm"
              >
                <time>{new Date(log.timestamp).toLocaleString('pt-BR')}</time>
                <button
                  disabled={!book}
                  className="min-w-0 break-words text-left text-primary-400"
                  onClick={() => book && props.read(book.id)}
                >
                  {book?.title || 'Livro removido'}
                </button>
                <span>{log.pagesRead} pág.</span>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {panel === 'shared' ? (
            <div className="flex flex-wrap gap-2">
              <button
                className={btn}
                aria-pressed={!community}
                onClick={() => {
                  reset();
                  c.setLibrarySubTab('shared');
                }}
              >
                Recomendações
              </button>
              <button
                className={btn}
                aria-pressed={community}
                onClick={() => {
                  reset();
                  c.setLibrarySubTab('community');
                }}
              >
                Comunidade
              </button>
            </div>
          ) : (
            latest && (
              <div className="hub-panel flex flex-wrap items-center gap-4 p-4">
                <div className="w-20">
                  <Cover22 book={latest} />
                </div>
                <div className="min-w-0 flex-1 basis-40 space-y-2">
                  <p className="text-sm text-primary-400">Continue de onde parou</p>
                  <h3 className="break-words text-lg font-semibold">{latest.title}</h3>
                  <Progress22 book={latest} />
                </div>
                <button className={btn} onClick={() => props.read(latest.id)}>
                  Continuar leitura <ChevronRight size={16} />
                </button>
              </div>
            )
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="Buscar na biblioteca"
              placeholder="Título ou autor"
              className={input22 + ' flex-1 basis-44'}
              value={c.librarySearchQuery}
              onChange={(e) => {
                c.setLibrarySearchQuery(e.target.value);
                c.setLibraryPage(1);
              }}
            />
            <button
              type="button"
              aria-expanded={filters}
              aria-controls="shelf-filters"
              className={btn + ' md:hidden'}
              onClick={() => toggleFilters(!filters)}
            >
              <SlidersHorizontal size={15} /> Filtros
              {c.categoryFilter !== 'all' || (!community && c.statusFilter !== 'all') || order !== 'recent'
                ? ' ativos'
                : ''}
            </button>
            <div id="shelf-filters" className={filters ? 'contents' : 'hidden md:contents'}>
              <HubSelect
                aria-label="Coleção"
                className={input22 + ' max-w-48'}
                value={c.categoryFilter}
                onChange={(e) => {
                  c.setCategoryFilter(e.target.value);
                  c.setLibraryPage(1);
                }}
              >
                <option value="all">Todas as coleções</option>
                {collections.map((cat) => (
                  <option value={cat} key={cat}>
                    {cat}
                  </option>
                ))}
              </HubSelect>
              {!community && (
                <HubSelect
                  aria-label="Situação da leitura"
                  className={input22 + ' max-w-48'}
                  value={c.statusFilter}
                  onChange={(e) => {
                    c.setStatusFilter(e.target.value as typeof c.statusFilter);
                    c.setLibraryPage(1);
                  }}
                >
                  <option value="all">Todas as leituras</option>
                  {Object.entries(statuses).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value}
                    </option>
                  ))}
                </HubSelect>
              )}
              <HubSelect
                aria-label="Ordenar livros"
                className={input22 + ' max-w-44'}
                value={order}
                onChange={(e) => {
                  sort(e.target.value);
                  c.setLibraryPage(1);
                }}
              >
                <option value="recent">Recentes</option>
                <option value="title">Título</option>
                <option value="author">Autor</option>
                <option value="rating">Avaliação</option>
              </HubSelect>
            </div>
            {!community && (
              <button
                className={btn}
                aria-pressed={c.favoriteFilter}
                onClick={() => {
                  c.setFavoriteFilter(!c.favoriteFilter);
                  c.setLibraryPage(1);
                }}
              >
                <Star size={14} />
                Favoritos
              </button>
            )}
            <button className={btn} onClick={() => c.setViewLayout(rows ? 'grid' : 'list')}>
              {rows ? <Grid2X2 size={15} /> : <List size={15} />}
              {rows ? 'Grade' : 'Lista'}
            </button>
          </div>
          {!filtered.length && (
            <div className="hub-panel space-y-2 p-6 text-center">
              <p>Nenhum livro nesta seleção.</p>
              <button className={btn} onClick={reset}>
                Limpar filtros
              </button>
            </div>
          )}
          <div
            className={
              rows
                ? 'divide-y divide-current/10'
                : 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,154px),1fr))] gap-x-6 gap-y-8 px-2'
            }
          >
            {filtered.slice((page - 1) * c.itemsPerPage, page * c.itemsPerPage).map((b) => (
              <article
                key={b.id}
                className={rows ? 'flex flex-wrap items-center gap-4 py-3' : 'min-w-0 space-y-3'}
              >
                <button
                  className={'group block ' + (rows ? 'w-16' : 'w-full')}
                  aria-label={'Detalhes de ' + b.title}
                  onClick={() => c.setViewingBookDetailsId(b.id)}
                >
                  <Cover22 book={b} />
                </button>
                <div className="min-w-0 flex-1 basis-40 space-y-2">
                  <button
                    onClick={() => c.setViewingBookDetailsId(b.id)}
                    className="line-clamp-2 break-words text-left font-semibold"
                  >
                    {b.title}
                  </button>
                  <p className="truncate text-xs text-text-muted">{b.author || b.category || 'Sem autor'}</p>
                  {!community && (
                    <>
                      <Progress22 book={b} />
                      <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <span>{statuses[b.status || 'want_to_read']}</span>
                        {!!b.rating && <span className="text-amber-400">★ {b.rating}</span>}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {community ? (
                    <button className={btn} onClick={() => c.addToMyLibrary(b)}>
                      Adicionar à estante
                    </button>
                  ) : (
                    <>
                      <button className={btn} onClick={() => props.read(b.id)}>
                        Ler
                      </button>
                      <button
                        className={btn}
                        aria-label={'Favoritar ' + b.title}
                        aria-pressed={!!b.isFavorite}
                        onClick={() =>
                          c
                            .toggleFavorite(b.id)
                            .catch(() => toast.error('Não foi possível atualizar os favoritos'))
                        }
                      >
                        <Star size={15} fill={b.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                    </>
                  )}
                  <button className="text-sm text-primary-400" onClick={() => c.setViewingBookDetailsId(b.id)}>
                    Detalhes
                  </button>
                </div>
              </article>
            ))}
          </div>
          {c.totalPagesCount > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                className={btn}
                aria-label="Página anterior"
                disabled={page <= 1}
                onClick={() => c.setLibraryPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              {page} / {c.totalPagesCount}
              <button
                aria-label="Próxima página"
                className={btn}
                disabled={page >= c.totalPagesCount}
                onClick={() => c.setLibraryPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
      {details && <WorkspaceBookDetails c={c} book={details} read={props.read} />}
    </section>
  );
}

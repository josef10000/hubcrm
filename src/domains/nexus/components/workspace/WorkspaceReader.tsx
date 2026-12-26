import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { useNexusStore, type NexusBook } from '@store/useNexusStore';
import { ReadingCompanion } from '../ReadingCompanion';
import { button22 as btn, input22, Cover22, Progress22 } from '../library/Book22';
import { materialURL } from '../library/reading22';
import { HubSelect } from '@/shared/components/HubSelect';
import { ArrowLeft, Maximize2, Minimize2, PenLine } from 'lucide-react';
interface Props {
  books: NexusBook[];
  selectedBookId: string;
  setSelectedBookId: (id: string | null) => void;
  isCompanionOpen: boolean;
  setIsCompanionOpen: (open: boolean) => void;
  updateReadingProgress: (id: string, page: number) => Promise<void>;
  initialPage?: number;
}
type Result = { text: string; page: number };
export function WorkspaceReader(p: Props) {
  const book = p.books.find((b) => b.id === p.selectedBookId);
  if (!book)
    return (
      <button className={btn} onClick={() => p.setSelectedBookId(null)}>
        Voltar à biblioteca
      </button>
    );
  return <Reader {...p} book={book} />;
}
function Reader({
  book,
  initialPage,
  isCompanionOpen,
  setIsCompanionOpen,
  setSelectedBookId,
  updateReadingProgress,
}: Props & { book: NexusBook }) {
  const uid = useNexusStore((s) => s.uid);
  const resumeKey = JSON.stringify(['library22', uid, book.id]);
  const [page, setPage] = useState(() => {
    if (initialPage) return initialPage;
    try {
      const position = JSON.parse(localStorage.getItem(resumeKey) || 'null');
      if (
        position?.bookmark === (book.currentPage || 0) &&
        Number.isSafeInteger(position.page) &&
        position.page > 0 &&
        position.page <= (book.totalPages || 999999)
      )
        return Number(position.page);
    } catch {
      /* Device storage may be disabled */
    }
    return book.currentPage || 1;
  });
  const [start, setStart] = useState(page);
  const [focus, setFocus] = useState(false);
  const [theme, chooseTheme] = useState('original');
  const [native, fallback] = useState(false);
  const [excerpt, select] = useState('');
  const [ready, setReady] = useState(false);
  const [saving, pending] = useState(false);
  const [results, found] = useState<Result[]>();
  const [busy, searching] = useState(false);
  const [term, search] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const url = materialURL(book.pdfUrl);
  const digital = !!url && book.format !== 'physical' && book.format !== 'kindle';
  const custom = digital && !native && new URL(url).hostname !== 'drive.google.com';
  const src = custom
    ? '/pdf-viewer.html?file=' + encodeURIComponent(url) + '&page=' + start
    : url.split('#')[0] + '#toolbar=1&page=' + start;
  const post = (data: unknown) => frame.current?.contentWindow?.postMessage(data, location.origin);
  const go = (n: number) => {
    if (!Number.isSafeInteger(n) || n < 1 || n > (book.totalPages || 999999)) return;
    setPage(n);
    if (custom) post({ type: 'SET_PAGE', page: n });
    else setStart(n);
  };
  useEffect(() => {
    if (!custom || !ready || !uid) return;
    try {
      localStorage.setItem(resumeKey, JSON.stringify({ page, bookmark: book.currentPage || 0 }));
    } catch {
      /* Manual registration still works. */
    }
  }, [resumeKey, uid, custom, ready, page, book.currentPage]);
  const save = async (value: number) => {
    if (saving) return;
    pending(true);
    try {
      await updateReadingProgress(book.id, value);
      toast.success('Leitura registrada na página ' + value);
    } catch {
      toast.error('Não foi possível registrar a página');
    } finally {
      pending(false);
    }
  };
  useEffect(() => {
    if (!custom) return;
    const receive = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== location.origin || !e.data) return;
      const { type, totalPages, page: reported } = e.data;
      if (type === 'PDF_LOAD_ERROR') fallback(true);
      if (type === 'PDF_LOAD_SUCCESS' && Number.isSafeInteger(totalPages) && totalPages > 0) {
        setReady(true);
        setPage((p) => Math.min(p, totalPages));
        if (totalPages !== book.totalPages)
          void useNexusStore
            .getState()
            .updateBookDetails(book.id, { totalPages })
            .catch(() => toast.error('Falha ao registrar total de páginas'));
      }
      if (type === 'PAGE_CHANGE' && Number.isSafeInteger(reported) && reported > 0) setPage(reported);
      if (type === 'TEXT_RESULT') {
        searching(false);
        found(e.data.results || []);
        if (e.data.failed) toast.error('Falha ao pesquisar o documento');
      }
    };
    window.addEventListener('message', receive);
    const timer = ready ? undefined : window.setTimeout(() => fallback(true), 16000);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
    };
  }, [custom, book.id, book.totalPages, ready]);
  useEffect(() => {
    if (!focus) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        setStart(page);
        setFocus(false);
      }
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [focus, page]);
  const content = (
    <article
      data-dock-suppress={focus ? 'true' : undefined}
      className={
        focus
          ? 'fixed inset-0 z-[120] overflow-y-auto bg-black/85 p-3 text-white backdrop-blur-xl'
          : 'hub-panel space-y-3 p-3'
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => setSelectedBookId(null)}>
          <ArrowLeft size={16} />
          Voltar à biblioteca
        </button>
        <b className="min-w-0 flex-1 basis-32 truncate">{book.title}</b>
        {digital && (
          <HubSelect
            aria-label="Tema de leitura"
            className={input22 + ' max-w-36'}
            value={theme}
            onChange={(e) => chooseTheme(e.target.value)}
          >
            <option value="original">Original</option>
            <option value="sepia">Sépia</option>
            <option value="night">Noturno</option>
          </HubSelect>
        )}
        <button
          className={btn}
          aria-pressed={isCompanionOpen}
          onClick={() => setIsCompanionOpen(!isCompanionOpen)}
        >
          <PenLine size={15} />
          Anotar
        </button>
        <button
          className={btn}
          onClick={() => {
            setStart(page);
            setFocus(!focus);
          }}
        >
          {focus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          {focus ? 'Sair do foco' : 'Foco'}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 py-2">
        <form
          key={page}
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const target = Number(new FormData(e.currentTarget).get('page'));
            go(target);
            if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute('name') === 'bookmark')
              void save(target);
          }}
        >
          <label className="text-sm">
            Página{' '}
            <input
              required
              name="page"
              type="number"
              min={1}
              max={book.totalPages || 999999}
              defaultValue={page}
              className="w-20 rounded-lg border border-current/20 bg-transparent p-2"
            />
            {book.totalPages ? ' / ' + book.totalPages : ''}
          </label>
          <button className={btn}>Ir</button>
          <button className={btn + ' text-primary-400'} disabled={saving} name="bookmark">
            Marcar página
          </button>
        </form>
        {digital && (
          <a className={btn} target="_blank" rel="noreferrer noopener" href={url}>
            Abrir original
          </a>
        )}
        {custom && ready && (
          <form
            className="flex min-w-0 flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (busy || !term.trim()) return;
              searching(true);
              found(undefined);
              post({ type: 'SEARCH_TEXT', term });
            }}
          >
            <input
              aria-label="Pesquisar no PDF"
              value={term}
              maxLength={160}
              onChange={(e) => search(e.target.value)}
              placeholder="Pesquisar no PDF"
              className={input22 + ' max-w-48'}
            />
            <button className={btn} disabled={busy}>
              {busy ? 'Pesquisando…' : 'Pesquisar'}
            </button>
          </form>
        )}
      </div>
      {results && (
        <div className="max-h-48 space-y-2 overflow-y-auto py-2 text-sm">
          <button className={btn} onClick={() => found(undefined)}>
            Fechar resultados
          </button>{' '}
          {results.length
            ? results.length + ' páginas encontradas (até 40)'
            : 'Nenhum trecho encontrado. PDFs digitalizados podem não conter texto.'}
          {results.map((r) => (
            <div className="flex flex-wrap items-center gap-2" key={r.page}>
              <button className="min-w-0 flex-1 basis-52 break-words text-left" onClick={() => go(r.page)}>
                Pág. {r.page} · {r.text}
              </button>
              <button
                className={btn}
                onClick={() => {
                  go(r.page);
                  select(r.text);
                  setIsCompanionOpen(true);
                  found(undefined);
                }}
              >
                Destacar trecho
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="mb-2 text-xs text-text-muted">
        {custom
          ? 'Retomada automática neste dispositivo. Marque a página para sincronizar com o Meu Espaço.'
          : 'Atualize a página e marque o ponto de leitura manualmente.'}{' '}
        {book.currentPage ? 'Última marcação na pág. ' + book.currentPage + '.' : ''}
      </p>
      <div className={'grid min-w-0 gap-3 ' + (isCompanionOpen ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : '')}>
        <div className="min-w-0">
          {digital ? (
            <iframe
              ref={frame}
              title={book.title}
              referrerPolicy="no-referrer"
              className="w-full rounded-xl"
              style={{
                height: focus ? 'calc(100dvh - 160px)' : '64dvh',
                minHeight: 300,
                filter:
                  theme === 'night'
                    ? 'invert(90%) hue-rotate(180deg)'
                    : theme === 'sepia'
                      ? 'sepia(.48)'
                      : 'none',
              }}
              src={src}
            />
          ) : (
            <div className="mx-auto max-w-xs space-y-4 py-6">
              <div className="mx-auto w-40">
                <Cover22 book={book} />
              </div>
              <Progress22 book={book} />
            </div>
          )}
        </div>
        {isCompanionOpen && (
          <div className="max-h-[68dvh] overflow-y-auto">
            <ReadingCompanion
              key={excerpt}
              excerpt={excerpt}
              go={go}
              book={book}
              currentPage={page}
              onClose={() => {
                select('');
                setIsCompanionOpen(false);
              }}
            />
          </div>
        )}
      </div>
    </article>
  );
  return focus ? createPortal(content, document.body) : content;
}

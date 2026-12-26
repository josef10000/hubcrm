import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { toast } from 'sonner';
import type { NexusBook } from '@store/useNexusStore';
import { BookDialog, button22 as btn, Cover22, Progress22, Rating22, input22 } from '../library/Book22';
import { statuses } from '../library/reading22';
import { HubSelect } from '@/shared/components/HubSelect';
import type { useLibraryTabController } from '../../hooks/useLibraryTabController';
export function WorkspaceBookDetails({
  c,
  book,
  read,
}: {
  c: ReturnType<typeof useLibraryTabController>;
  book: NexusBook;
  read: (id: string) => void;
}) {
  const { isOwner } = useOrgQueryScope();
  const close = () => c.setViewingBookDetailsId(null);
  const local = c.librarySubTab !== 'community';
  const save = async (data: Partial<NexusBook>) => {
    try {
      await c.updateBookDetails(book.id, data);
    } catch {
      toast.error('Não foi possível atualizar o livro');
    }
  };
  return (
    <BookDialog label="Detalhes do livro" close={close}>
      <div className="flex flex-wrap items-start gap-5">
        <div className="mx-auto w-36">
          <Cover22 book={book} />
        </div>
        <div className="min-w-0 flex-1 basis-52 space-y-3">
          <p className="break-words text-sm text-primary-400">
            {book.category || 'Outros'} ·{' '}
            {book.format === 'physical' ? 'Físico' : book.format === 'kindle' ? 'Kindle' : 'PDF'}
          </p>
          <h3 className="break-words text-2xl font-semibold">{book.title}</h3>
          <p className="break-words text-sm text-text-muted">
            {[book.author, book.publishedAt].filter(Boolean).join(' · ')}
          </p>
          {local && (
            <>
              <Progress22 book={book} />
              <Rating22 book={book} save={(rating) => save({ rating })} />
              <HubSelect
                className={input22}
                aria-label="Estado do livro"
                value={book.status || 'want_to_read'}
                onChange={(e) => save({ status: e.target.value as NexusBook['status'] })}
              >
                {Object.entries(statuses).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </HubSelect>
            </>
          )}
        </div>
      </div>
      {book.description && <p className="whitespace-pre-wrap break-words text-sm">{book.description}</p>}
      <div className="flex flex-wrap gap-2">
        {local ? (
          <>
            <button
              className={btn + ' text-primary-400'}
              onClick={() => {
                close();
                read(book.id);
              }}
            >
              Abrir leitura
            </button>
            <button
              className={btn}
              onClick={() => {
                close();
                c.onEditBook?.(book);
              }}
            >
              Editar livro
            </button>
            <button className={btn} onClick={() => c.updateBookCover(book.id)}>
              Enviar capa
            </button>
            {isOwner && (
              <button
                className={btn}
                onClick={() => {
                  close();
                  c.setSharingBook(book);
                  c.setIsShareModalOpen(true);
                }}
              >
                Compartilhar
              </button>
            )}
            {c.orgId && (
              <button
                className={btn}
                onClick={() => {
                  close();
                  void c.handlePublishBook(book);
                }}
              >
                Publicar na comunidade
              </button>
            )}
          </>
        ) : (
          <button
            className={btn}
            onClick={() => {
              close();
              void c.addToMyLibrary(book);
            }}
          >
            Adicionar à estante
          </button>
        )}
        {(local || book.ownerId === c.userUid) && (
          <button
            className={btn}
            onClick={() => {
              close();
              void c.deleteBook(book.id);
            }}
          >
            {local ? 'Mover para lixeira' : 'Remover da comunidade'}
          </button>
        )}
      </div>
    </BookDialog>
  );
}

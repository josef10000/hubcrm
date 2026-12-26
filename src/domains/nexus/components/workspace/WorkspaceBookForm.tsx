import { useState } from 'react';
import { toast } from 'sonner';
import type { Dispatch, SetStateAction } from 'react';
import type { NexusBook, BookCategory } from '@store/useNexusStore';
interface Cover {
  url: string;
  title: string;
  author?: string;
}
interface Props {
  setIsAddBookLinkOpen: (open: boolean) => void;
  setBookCoverResults: (covers: Cover[]) => void;
  setSelectedPreviewCover: (url: string | null) => void;
  bookFormData: Partial<NexusBook>;
  setBookFormData: Dispatch<SetStateAction<Partial<NexusBook>>>;
  isCategoryDropdownOpen: boolean;
  setIsCategoryDropdownOpen: (open: boolean) => void;
  bookCategories: BookCategory[];
  bookCoverResults: Cover[];
  selectedPreviewCover: string | null;
  buscarCapasOpenLibrary: (title: string) => Promise<Cover[]>;
  handleSaveBook: () => Promise<void>;
  modalConfig: { mode: 'add' | 'edit' };
  onAddCategory: () => void;
}
import { button22 as btn, BookDialog, input22, Cover22 } from '../library/Book22';
import { HubSelect } from '@/shared/components/HubSelect';
export function WorkspaceBookForm({
  bookFormData: b,
  setBookFormData: set,
  bookCategories,
  bookCoverResults,
  setBookCoverResults,
  setIsAddBookLinkOpen,
  setSelectedPreviewCover,
  buscarCapasOpenLibrary,
  handleSaveBook,
  modalConfig,
}: Props) {
  const [busy, pending] = useState(false);
  const [other, edit] = useState(false);
  const categories = [...new Set([...bookCategories, b.category || 'Outros'])];
  const update = (data: Partial<NexusBook>) => set((prev) => ({ ...prev, ...data }));
  const submit = async () => {
    pending(true);
    try {
      await handleSaveBook();
    } catch {
      toast.error('Não foi possível salvar o livro');
    } finally {
      pending(false);
    }
  };
  const covers = async () => {
    if (!b.title?.trim()) return;
    pending(true);
    try {
      const result = await buscarCapasOpenLibrary(b.title.trim());
      setBookCoverResults(result);
      if (!result.length) toast.info('Nenhuma capa encontrada');
    } catch {
      toast.error('Falha ao consultar capas');
    } finally {
      pending(false);
    }
  };
  return (
    <BookDialog
      label={modalConfig.mode === 'add' ? 'Cadastrar livro' : 'Editar livro'}
      close={() => {
        setIsAddBookLinkOpen(false);
        setBookCoverResults([]);
        setSelectedPreviewCover(null);
      }}
    >
      <form
        className="space-y-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="flex flex-wrap items-center gap-4">
          <div className="mx-auto w-28">
            <Cover22 book={b} />
          </div>
          <div className="min-w-0 flex-1 basis-56 space-y-3">
            <label className="block">
              Título
              <input
                required
                className={input22}
                value={b.title || ''}
                onChange={(e) => update({ title: e.target.value })}
              />
            </label>
            <label className="block">
              Autor
              <input
                className={input22}
                value={b.author || ''}
                onChange={(e) => update({ author: e.target.value })}
              />
            </label>
            <button className={btn} type="button" disabled={busy || !b.title?.trim()} onClick={covers}>
              Consultar capas na Open Library
            </button>
          </div>
        </div>
        {bookCoverResults.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {bookCoverResults.map((cover, index) => (
              <button
                type="button"
                key={index}
                onClick={() => update({ coverUrl: cover.url, author: cover.author || b.author || '' })}
                aria-label={'Usar capa ' + (index + 1)}
              >
                <Cover22 book={{ coverUrl: cover.url, title: cover.title }} />
              </button>
            ))}
          </div>
        )}
        <label className="block">
          Endereço da capa
          <input
            className={input22}
            type="url"
            placeholder="https://"
            value={b.coverUrl || ''}
            onChange={(e) => update({ coverUrl: e.target.value })}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            Formato
            <HubSelect
              className={input22}
              aria-label="Formato"
              value={b.format || 'pdf'}
              onChange={(e) => update({ format: e.target.value as NexusBook['format'] })}
            >
              <option value="pdf">PDF</option>
              <option value="kindle">Kindle</option>
              <option value="physical">Livro físico</option>
            </HubSelect>
          </div>
          <div>
            Coleção
            {other ? (
              <div className="flex gap-2">
                <input
                  className={input22}
                  required
                  aria-label="Nome da coleção"
                  value={b.category || ''}
                  onChange={(e) => update({ category: e.target.value })}
                />
                <button
                  type="button"
                  className={btn}
                  onClick={() => {
                    edit(false);
                    update({ category: bookCategories[0] || 'Outros' });
                  }}
                >
                  Voltar
                </button>
              </div>
            ) : (
              <HubSelect
                className={input22}
                aria-label="Coleção do livro"
                value={b.category || 'Outros'}
                onChange={(e) => {
                  if (e.target.value === '__new') {
                    edit(true);
                    update({ category: '' });
                  } else update({ category: e.target.value });
                }}
              >
                {categories.map((cat) => (
                  <option value={cat} key={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__new">Nova coleção</option>
              </HubSelect>
            )}
          </div>
        </div>
        {(!b.format || b.format === 'pdf') && (
          <label className="block">
            Endereço do PDF
            <input
              required
              type="url"
              className={input22}
              placeholder="https://"
              value={b.pdfUrl || ''}
              onChange={(e) => update({ pdfUrl: e.target.value })}
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          {(['currentPage', 'totalPages'] as const).map((field) => (
            <label key={field}>
              {field === 'currentPage' ? 'Página atual' : 'Total de páginas'}
              <input
                className={input22}
                type="number"
                min={0}
                max={field === 'currentPage' && b.totalPages ? b.totalPages : 999999}
                value={b[field] || ''}
                placeholder={field === 'currentPage' ? '0' : 'Desconhecido'}
                onChange={(e) => update({ [field]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <label className="block">
          Publicação
          <input
            className={input22}
            value={b.publishedAt || ''}
            onChange={(e) => update({ publishedAt: e.target.value })}
          />
        </label>
        <label className="block">
          Descrição
          <textarea
            className={input22}
            value={b.description || ''}
            onChange={(e) => update({ description: e.target.value })}
          />
        </label>
        <button disabled={busy} className={btn + ' w-full bg-primary-500/10 text-primary-400'}>
          Salvar livro
        </button>
      </form>
    </BookDialog>
  );
}

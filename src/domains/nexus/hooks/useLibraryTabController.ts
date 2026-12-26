import { shareableBook } from '@store/nexusPrivate';
import React from 'react';
import { useNexusStore } from '@store/useNexusStore';
import type { NexusBook, ReadingStatus } from '@store/useNexusStore';
import { toast } from 'sonner';
import { uploadToCloudinary } from '@/lib/cloudinary';
import type { LibraryTabProps } from '../components/library/LibraryTabProps';

export function useLibraryTabController({
  librarySubTab,
  setLibrarySubTab,
  librarySearchQuery,
  setLibrarySearchQuery,
  libraryPage,
  setLibraryPage,
  setViewingBookDetailsId,
  setIsAddBookLinkOpen,
  onEditBook,
  setSharingBook,
  setIsShareModalOpen,
  communityBooks,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  confirm,
  orgId,
  userUid,
}: LibraryTabProps) {
  const books = useNexusStore((state) => state.books);
  const bookCategories = useNexusStore((state) => state.bookCategories);
  const publishToCommunityAction = useNexusStore((state) => state.publishToCommunity);
  const removeFromCommunityAction = useNexusStore((state) => state.removeFromCommunity);

  const toggleFavorite = useNexusStore((state) => state.toggleFavorite);
  const updateBookDetails = useNexusStore((state) => state.updateBookDetails);
  const deleteBookAction = useNexusStore((state) => state.deleteBook);
  const addBookAction = useNexusStore((state) => state.addBook);


  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<ReadingStatus | 'all'>('all');
  const [favoriteFilter, setFavoriteFilter] = React.useState(false);
  const [viewLayout, setViewLayout] = React.useState<'grid' | 'list'>('grid');

  // Garantir lista segura de livros (filtrando null/undefined)
  const safeBooks = React.useMemo(() => (Array.isArray(books) ? books.filter(Boolean) : []), [books]);

  const handlePublishBook = React.useCallback(
    async (book: NexusBook) => {
      if (!orgId) return;

      const ok = await confirm({
        title: 'Publicar na Comunidade',
        message: 'Deseja tornar este livro disponível para todos na sua organização?',
        confirmText: 'Publicar',
        variant: 'primary',
      });

      if (ok) {
        try {
          await publishToCommunityAction(book, orgId);
          toast.success('Livro publicado na comunidade!');
        } catch (err) {
          toast.error('Erro ao publicar livro');
        }
      }
    },
    [orgId, confirm, publishToCommunityAction],
  );

  const deleteBook = React.useCallback(
    async (id: string) => {
      const isCommunityView = librarySubTab === 'community';

      const ok = await confirm({
        title: isCommunityView ? 'Remover da Comunidade' : 'Remover Livro',
        message: isCommunityView
          ? 'Deseja remover este livro da estante da comunidade? Isso não afetará sua biblioteca pessoal.'
          : 'Deseja remover este livro da sua biblioteca? O livro poderá ser restaurado na lixeira.',
        variant: 'danger',
        confirmText: 'Remover',
      });

      if (ok) {
        if (isCommunityView) {
          if (orgId) {
            try {
              await removeFromCommunityAction(id, orgId);
              toast.success('Livro removido da comunidade');
            } catch (err) {
              toast.error('Erro ao remover da comunidade');
            }
          }
        } else {
          try {
            await deleteBookAction(id);
          } catch {
            toast.error('Falha ao mover para a lixeira');
            return;
          }
          toast.success('Livro removido da sua estante');
        }
      }
    },
    [deleteBookAction, confirm, librarySubTab, orgId, removeFromCommunityAction],
  );

  const updateBookCover = React.useCallback(
    async (bookId: string) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

        toast.loading('Fazendo upload da capa...');
        try {
          const url = await uploadToCloudinary(file);
          await updateBookDetails(bookId, { coverUrl: url });
          toast.dismiss();
          toast.success('Capa atualizada!');
        } catch (err) {
          toast.dismiss();
          toast.error('Erro ao fazer upload da capa');
        }
      };
      input.click();
    },
    [updateBookDetails],
  );

  const addToMyLibrary = React.useCallback(
    async (book: NexusBook) => {
      if (safeBooks.some((b) => b.id === book.id || b.originalBookId === book.id)) {
        toast.info('Livro já presente na estante');
        return;
      }
      try {
        await addBookAction({
          ...shareableBook(book),
          originalBookId: book.id,
          id: crypto.randomUUID(),
          addedAt: Date.now(),
          isCommunity: false,
          ownerId: userUid,
          currentPage: 0,
        });
      } catch {
        toast.error('Não foi possível adicionar à estante');
        return;
      }
      toast.success('Adicionado à sua estante!');
    },
    [addBookAction, userUid, safeBooks],
  );

  let sourceBooks: NexusBook[] = [];
  if (librarySubTab === 'my') {
    sourceBooks = safeBooks.filter((b) => b && !b.sharedBy && !b.isCommunity);
  } else if (librarySubTab === 'shared') {
    sourceBooks = safeBooks.filter((b) => b && b.sharedBy);
  } else {
    sourceBooks = Array.isArray(communityBooks) ? communityBooks.filter(Boolean) : [];
  }

  const filteredBooks = sourceBooks.filter((b) => {
    if (!b) return false;
    const title = b.title || '';
    const author = b.author || '';
    const matchesSearch =
      title.toLowerCase().includes(librarySearchQuery.toLowerCase()) ||
      author.toLowerCase().includes(librarySearchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || (b.category || 'Outros') === categoryFilter;
    const matchesStatus = statusFilter === 'all' || (b.status || 'want_to_read') === statusFilter;
    const matchesFavorite = !favoriteFilter || b.isFavorite;
    return matchesSearch && matchesCategory && matchesStatus && matchesFavorite;
  });

  const itemsPerPage = 10;
  const totalPagesCount = Math.ceil(filteredBooks.length / itemsPerPage);
  return {
    books,
    bookCategories,
    publishToCommunityAction,
    removeFromCommunityAction,
    toggleFavorite,
    updateBookDetails,
    deleteBookAction,
    addBookAction,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    favoriteFilter,
    setFavoriteFilter,
    viewLayout,
    setViewLayout,
    safeBooks,
    handlePublishBook,
    deleteBook,
    updateBookCover,
    addToMyLibrary,
    filteredBooks,
    itemsPerPage,
    totalPagesCount,
    librarySubTab,
    setLibrarySubTab,
    librarySearchQuery,
    setLibrarySearchQuery,
    libraryPage,
    setLibraryPage,
    setViewingBookDetailsId,
    setIsAddBookLinkOpen,
    onEditBook,
    setSharingBook,
    setIsShareModalOpen,
    communityBooks,
    onAddCategory,
    onEditCategory,
    onDeleteCategory,
    confirm,
    orgId,
    userUid,
  };
}

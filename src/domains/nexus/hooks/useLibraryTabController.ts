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
  userUid
}: LibraryTabProps) {
  const books = useNexusStore(state => state.books);
  const setBooks = useNexusStore(state => state.setBooks);
  const bookCategories = useNexusStore(state => state.bookCategories);
  const addBookCategory = useNexusStore(state => state.addBookCategory);
  const publishToCommunityAction = useNexusStore(state => state.publishToCommunity);
  const removeFromCommunityAction = useNexusStore(state => state.removeFromCommunity);

  const toggleFavorite = useNexusStore(state => state.toggleFavorite);
  const updateBookStatus = useNexusStore(state => state.updateBookStatus);
  const updateReadingProgress = useNexusStore(state => state.updateReadingProgress);
  const updateBookDetails = useNexusStore(state => state.updateBookDetails);
  const deleteBookAction = useNexusStore(state => state.deleteBook);
  const addBookAction = useNexusStore(state => state.addBook);

  const animationMode = useNexusStore(state => state.bookAnimationMode || 'new');

  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<ReadingStatus | 'all'>('all');
  const [favoriteFilter, setFavoriteFilter] = React.useState(false);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = React.useState(false);
  const [viewLayout, setViewLayout] = React.useState<'grid' | 'list'>('grid');
  const [viewMode, setViewMode] = React.useState<'grid' | 'alphabetical'>('grid');

  // Garantir lista segura de livros (filtrando null/undefined)
  const safeBooks = React.useMemo(() => (Array.isArray(books) ? books.filter(Boolean) : []), [books]);

  const stats = React.useMemo(() => {
    const myBooks = safeBooks.filter(b => b && (!b.ownerId || b.ownerId === userUid));
    const totalPages = myBooks.reduce((acc, b) => acc + (b.currentPage || 0), 0);
    const finished = myBooks.filter(b => b.status === 'finished').length;
    const reading = myBooks.filter(b =>
      (b.status === 'reading' && (b.currentPage || 0) > 0) ||
      ((b.currentPage || 0) > 0 && b.status !== 'finished')
    ).length;
    return { total: myBooks.length, totalPages, finished, reading };
  }, [safeBooks, userUid]);

  // Currently Reading — Todos os livros em leitura
  const readingBooks = React.useMemo(() => {
    const myBooks = safeBooks.filter(b => b && (!b.ownerId || b.ownerId === userUid));
    return myBooks
      .filter(b => b.status === 'reading' && (b.currentPage || 0) > 0 && (b.totalPages || 0) > 0)
      .sort((a, b) => (b.currentPage || 0) - (a.currentPage || 0));
  }, [safeBooks, userUid]);

  const handlePublishBook = React.useCallback(async (book: NexusBook) => {
    if (!orgId) return;

    const ok = await confirm({
      title: 'Publicar na Comunidade',
      message: 'Deseja tornar este livro disponível para todos na sua organização?',
      confirmText: 'Publicar',
      variant: 'primary'
    });

    if (ok) {
      try {
        await publishToCommunityAction(book, orgId);
        toast.success('Livro publicado na comunidade!');
      } catch (err) {
        toast.error('Erro ao publicar livro');
      }
    }
  }, [orgId, confirm, publishToCommunityAction]);

  const deleteBook = React.useCallback(async (id: string) => {
    const isCommunityView = librarySubTab === 'community';

    const ok = await confirm({
      title: isCommunityView ? 'Remover da Comunidade' : 'Remover Livro',
      message: isCommunityView
        ? 'Deseja remover este livro da estante da comunidade? Isso não afetará sua biblioteca pessoal.'
        : 'Deseja remover este livro da sua biblioteca? O arquivo será mantido no servidor, mas o atalho será apagado.',
      variant: 'danger',
      confirmText: 'Remover'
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
        await deleteBookAction(id);
        toast.success('Livro removido da sua estante');
      }
    }
  }, [deleteBookAction, confirm, librarySubTab, orgId, removeFromCommunityAction]);

  const updateBookCover = React.useCallback(async (bookId: string) => {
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
  }, [updateBookDetails]);

  const addToMyLibrary = React.useCallback(async (book: NexusBook) => {
    await addBookAction({
      ...book,
      id: crypto.randomUUID(),
      addedAt: Date.now(),
      isCommunity: false,
      ownerId: userUid,
      currentPage: 0
    });
    toast.success('Adicionado à sua estante!');
  }, [addBookAction, userUid]);

  let sourceBooks: NexusBook[] = [];
  if (librarySubTab === 'my') {
    sourceBooks = safeBooks.filter(b => b && !b.sharedBy && !b.isCommunity);
  } else if (librarySubTab === 'shared') {
    sourceBooks = safeBooks.filter(b => b && b.sharedBy);
  } else {
    sourceBooks = Array.isArray(communityBooks) ? communityBooks.filter(Boolean) : [];
  }

  const filteredBooks = sourceBooks.filter(b => {
    if (!b) return false;
    const title = b.title || '';
    const author = b.author || '';
    const matchesSearch = title.toLowerCase().includes(librarySearchQuery.toLowerCase()) ||
                          author.toLowerCase().includes(librarySearchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || b.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchesFavorite = !favoriteFilter || b.isFavorite;
    return matchesSearch && matchesCategory && matchesStatus && matchesFavorite;
  });

  // Agrupamento A-Z se necessário
  const groupedBooks = React.useMemo(() => {
    if (viewMode !== 'alphabetical') return null;

    const groups: Record<string, NexusBook[]> = {};
    const sorted = [...filteredBooks].sort((a, b) => (a.title || '').localeCompare(b.title || ''));

    sorted.forEach(book => {
      if (!book) return;
      const title = book.title || '';
      const firstLetter = title.trim().charAt(0).toUpperCase();
      const key = /^[A-Z]/.test(firstLetter) ? firstLetter : '#';
      if (!groups[key]) groups[key] = [];
      groups[key].push(book);
    });

    return Object.entries(groups).sort(([a], [b]) => {
      if (a === '#') return 1;
      if (b === '#') return -1;
      return a.localeCompare(b);
    });
  }, [filteredBooks, viewMode]);

  const itemsPerPage = 10;
  const totalPagesCount = Math.ceil(filteredBooks.length / itemsPerPage);
  const currentBooks = filteredBooks.slice((libraryPage - 1) * itemsPerPage, libraryPage * itemsPerPage);

  // Mapeamento de cores para os blobs baseado na categoria
  const blobColors: Record<string, string> = {
    'all': 'rgba(100, 100, 255, 0.15)',
    'Ficção': 'rgba(255, 100, 100, 0.15)',
    'Não-Ficção': 'rgba(100, 255, 100, 0.15)',
    'Filosofia': 'rgba(200, 100, 255, 0.15)',
    'Fantasia': 'rgba(255, 200, 100, 0.15)',
    'Tecnologia': 'rgba(0, 200, 255, 0.15)',
    'Negócios & Finanças': 'rgba(100, 150, 100, 0.15)',
  };

  const currentBlobColor = blobColors[categoryFilter] || blobColors['all'];

  return {
    books,
    setBooks,
    bookCategories,
    addBookCategory,
    publishToCommunityAction,
    removeFromCommunityAction,
    toggleFavorite,
    updateBookStatus,
    updateReadingProgress,
    updateBookDetails,
    deleteBookAction,
    addBookAction,
    animationMode,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    favoriteFilter,
    setFavoriteFilter,
    isFilterDropdownOpen,
    setIsFilterDropdownOpen,
    viewLayout,
    setViewLayout,
    viewMode,
    setViewMode,
    safeBooks,
    stats,
    readingBooks,
    handlePublishBook,
    deleteBook,
    updateBookCover,
    addToMyLibrary,
    filteredBooks,
    groupedBooks,
    itemsPerPage,
    totalPagesCount,
    currentBooks,
    currentBlobColor,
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
    userUid
  };
}

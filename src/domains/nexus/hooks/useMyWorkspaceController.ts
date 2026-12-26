import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { useDialog } from '@auth';
import { toast } from 'sonner';
import { useNexusStore } from '@store/useNexusStore';
import type { NexusBook } from '@store/useNexusStore';

export function useMyWorkspaceController() {
  const { userProfile, user } = useAuth();
  const { teamProfiles } = useCRM();
  const { confirm } = useDialog();

  // Zustand Store - Seletores
  const books = useNexusStore((state) => state.books);
  const loading = useNexusStore((state) => state.loading);
  const initNexus = useNexusStore((state) => state.init);

  // Zustand Store - Ações
  const shareBookAction = useNexusStore((state) => state.shareBook);
  const updateBookDetails = useNexusStore((state) => state.updateBookDetails);
  const updateReadingProgress = useNexusStore((state) => state.updateReadingProgress);
  const bookCategories = useNexusStore((state) => state.bookCategories);
  const addBookCategory = useNexusStore((state) => state.addBookCategory);
  const updateBookCategory = useNexusStore((state) => state.updateBookCategory);
  const deleteBookCategory = useNexusStore((state) => state.deleteBookCategory);

  // Estados Locais
  const [params] = useSearchParams();
  const activeTab = params.get('tab');
  const [librarySubTab, setLibrarySubTab] = useState<'my' | 'shared' | 'community' | 'stats'>('my');
  const [communityBooks, setCommunityBooks] = useState<NexusBook[]>([]);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharingBook, setSharingBook] = useState<NexusBook | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [isCompanionOpen, setIsCompanionOpen] = useState(true);
  const [viewingBookDetailsId, setViewingBookDetailsId] = useState<string | null>(null);
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');
  const [libraryPage, setLibraryPage] = useState(1);
  const [isAddBookLinkOpen, setIsAddBookLinkOpen] = useState(false);
  const [bookCoverResults, setBookCoverResults] = useState<{ url: string; title: string; author?: string }[]>(
    [],
  );
  const [selectedPreviewCover, setSelectedPreviewCover] = useState<string | null>(null);
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    type: 'folder' | 'link' | 'goal' | 'task' | 'note' | 'book' | 'category';
    mode: 'add' | 'edit';
    data?: any;
  }>({ isOpen: false, type: 'folder', mode: 'add' });

  const [bookFormData, setBookFormData] = useState<Partial<NexusBook>>({
    title: '',
    author: '',
    pdfUrl: '',
    coverUrl: '',
    category: 'Ficção',
    description: '',
    publishedAt: '',
    currentPage: 0,
    totalPages: 0,
    format: 'pdf',
  });

  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  const buscarCapasOpenLibrary = async (titulo: string) => {
    try {
      const urlBusca = `https://openlibrary.org/search.json?title=${encodeURIComponent(titulo)}&limit=12`;
      const resposta = await fetch(urlBusca);
      const dados = await resposta.json();

      const results = dados.docs
        .filter((doc: any) => doc.cover_i)
        .map((doc: any) => ({
          url: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`,
          title: doc.title,
          author: doc.author_name?.[0],
        }));

      return results;
    } catch (erro) {
      console.error('Erro ao buscar capas na Open Library:', erro);
      return [];
    }
  };

  const handleConfirmShare = async (targetUserId: string, targetUserName: string) => {
    if (!sharingBook || !userProfile) return;

    try {
      await shareBookAction(sharingBook, targetUserId, userProfile.displayName || 'Um Hubber');
      setIsShareModalOpen(false);
      setSharingBook(null);
      toast.success(`Livro compartilhado com ${targetUserName.split(' ')[0]}!`);
    } catch (err) {
      toast.error('Erro ao compartilhar livro');
    }
  };

  // Efeitos
  useEffect(() => {
    if (user?.uid) {
      const unsubscribe = initNexus(user.uid);
      return () => unsubscribe();
    }
  }, [user?.uid, initNexus]);

  useEffect(() => {
    const orgId = userProfile?.orgId;
    if (activeTab === 'library' && librarySubTab === 'community' && orgId) {
      const q = query(collection(db, 'organizations', orgId, 'communityBooks'), orderBy('addedAt', 'desc'));
      const unsubscribe = onSnapshot(
        q,
        (snap) => {
          const loaded = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as NexusBook);
          setCommunityBooks(loaded);
        },
        () => {
          setCommunityBooks([]);
          setLibrarySubTab('shared');
          toast.error('Acervo da comunidade indisponível. Confira a conexão e as permissões da organização.');
        },
      );
      return () => unsubscribe();
    }
  }, [activeTab, librarySubTab, userProfile?.orgId]);

  return {
    userProfile,
    user,
    teamProfiles,
    confirm,
    books,
    loading,
    initNexus,
    shareBookAction,
    updateBookDetails,
    updateReadingProgress,
    bookCategories,
    addBookCategory,
    updateBookCategory,
    deleteBookCategory,
    activeTab,
    librarySubTab,
    setLibrarySubTab,
    communityBooks,
    setCommunityBooks,
    isShareModalOpen,
    setIsShareModalOpen,
    sharingBook,
    setSharingBook,
    selectedBookId,
    setSelectedBookId,
    isCompanionOpen,
    setIsCompanionOpen,
    viewingBookDetailsId,
    setViewingBookDetailsId,
    librarySearchQuery,
    setLibrarySearchQuery,
    libraryPage,
    setLibraryPage,
    isAddBookLinkOpen,
    setIsAddBookLinkOpen,
    bookCoverResults,
    setBookCoverResults,
    selectedPreviewCover,
    setSelectedPreviewCover,
    modalConfig,
    setModalConfig,
    bookFormData,
    setBookFormData,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    buscarCapasOpenLibrary,
    handleConfirmShare,
  };
}

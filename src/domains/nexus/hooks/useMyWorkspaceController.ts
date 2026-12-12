import React, { useEffect, useRef, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@auth';
import { useCRM, useMappedLeads } from '@crm';
import { useDialog } from '@auth';
import { toast } from 'sonner';
import { format, isToday } from 'date-fns';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { apiClient } from '@/lib/apiClient';
import { useWeather } from '@/hooks/useWeather';
import { useNexusStore } from '@store/useNexusStore';
import type { PersonalLink, LinkFolder, PersonalGoal, NexusTask, NexusNote, NexusBook, BookCategory } from '@store/useNexusStore';
import { PHILOSOPHICAL_QUOTES } from '../constants/philosophicalQuotes';

export function useMyWorkspaceController() {
  const { userProfile, user } = useAuth();
  const leads = useMappedLeads();
  const { teamProfiles, clients } = useCRM();
  const { confirm, alert } = useDialog();

  // Zustand Store - Seletores
  const folders = useNexusStore(state => state.folders);
  const links = useNexusStore(state => state.links);
  const goals = useNexusStore(state => state.goals);
  const tasks = useNexusStore(state => state.tasks);
  const notes = useNexusStore(state => state.notes);
  const books = useNexusStore(state => state.books);
  const loading = useNexusStore(state => state.loading);
  const initNexus = useNexusStore(state => state.init);

  // Zustand Store - Ações
  const shareBookAction = useNexusStore(state => state.shareBook);
  const publishToCommunityAction = useNexusStore(state => state.publishToCommunity);
  const updateBookDetails = useNexusStore(state => state.updateBookDetails);
  const updateReadingProgress = useNexusStore(state => state.updateReadingProgress);
  const storeDeleteBook = useNexusStore(state => state.deleteBook);
  const setFolders = useNexusStore(state => state.setFolders);
  const setLinks = useNexusStore(state => state.setLinks);
  const setGoals = useNexusStore(state => state.setGoals);
  const setTasks = useNexusStore(state => state.setTasks);
  const setBooks = useNexusStore(state => state.setBooks);
  const bookCategories = useNexusStore(state => state.bookCategories);
  const addBookCategory = useNexusStore(state => state.addBookCategory);
  const updateBookCategory = useNexusStore(state => state.updateBookCategory);
  const deleteBookCategory = useNexusStore(state => state.deleteBookCategory);

  // Estados Locais
  const [activeTab, setActiveTab] = useState<'hub' | 'library' | 'goals'>('hub');
  const [librarySubTab, setLibrarySubTab] = useState<'my' | 'shared' | 'community' | 'stats'>('my');
  const [communityBooks, setCommunityBooks] = useState<NexusBook[]>([]);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [sharingBook, setSharingBook] = useState<NexusBook | null>(null);
  const [dailyQuote, setDailyQuote] = useState<{content: string, author: string} | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [isCompanionOpen, setIsCompanionOpen] = useState(true);
  const [viewingBookDetailsId, setViewingBookDetailsId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');
  const [libraryPage, setLibraryPage] = useState(1);
  const [isAddBookLinkOpen, setIsAddBookLinkOpen] = useState(false);
  const [bookCoverResults, setBookCoverResults] = useState<{url: string, title: string, author?: string}[]>([]);
  const [selectedPreviewCover, setSelectedPreviewCover] = useState<string | null>(null);
  const { weather } = useWeather();
  const [isCustomViewerError, setIsCustomViewerError] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Sync reading progress to PDF viewer iframe dynamically (without reload)
  useEffect(() => {
    if (selectedBookId && iframeRef.current && iframeRef.current.contentWindow) {
      const currentBook = books.find(b => b.id === selectedBookId);
      if (currentBook && currentBook.currentPage) {
        iframeRef.current.contentWindow.postMessage({
          type: 'SET_PAGE',
          page: currentBook.currentPage
        }, '*');
      }
    }
  }, [books, selectedBookId]);

  // Reset error when selectedBookId changes
  useEffect(() => {
    setIsCustomViewerError(false);
  }, [selectedBookId]);

  const [iframeUrl, setIframeUrl] = useState('');

  // Define initial PDF URL to avoid iframe reload loops during reading page updates
  useEffect(() => {
    if (selectedBookId) {
      const currentBook = useNexusStore.getState().books.find(b => b.id === selectedBookId);
      if (currentBook) {
        const isGoogleDrive = currentBook.pdfUrl?.includes('drive.google.com') || false;
        if (isCustomViewerError || isGoogleDrive) {
          // Use #toolbar=1 to ensure zoom/controls are visible in fallback native preview
          setIframeUrl(`${currentBook.pdfUrl}#toolbar=1&page=${currentBook.currentPage || 1}`);
        } else {
          setIframeUrl(`/pdf-viewer.html?file=${encodeURIComponent(currentBook.pdfUrl || '')}&page=${currentBook.currentPage || 1}`);
        }
      }
    } else {
      setIframeUrl('');
    }
  }, [selectedBookId, isCustomViewerError]);

  // Listener for PDF Viewer messages
  useEffect(() => {
    const handlePageMessage = (event: MessageEvent) => {
      if (!selectedBookId) return;

      if (event.data && event.data.type === 'PAGE_CHANGE') {
        // Desativado a pedido do usuário - Sincronização estritamente manual pelo CRM
        console.log("[Nexus Sync] Recebido PAGE_CHANGE (Ignorado - Sincronização Manual Ativa)");
      } else if (event.data && event.data.type === 'PDF_LOAD_SUCCESS') {
        const totalPages = parseInt(event.data.totalPages);
        if (!isNaN(totalPages) && totalPages > 0) {
          console.log("[Nexus Sync] Recebido PDF_LOAD_SUCCESS. Total de páginas:", totalPages);
          // Atualiza o total de páginas na store e Firestore se for diferente do atual
          const currentBook = books.find(b => b.id === selectedBookId);
          if (currentBook && currentBook.totalPages !== totalPages) {
            console.log(`[Nexus Sync] Atualizando totalPages do livro de ${currentBook.totalPages || 0} para ${totalPages}`);
            updateBookDetails(selectedBookId, { totalPages });
          }
        }
      } else if (event.data && event.data.type === 'PDF_LOAD_ERROR') {
        console.warn("[Nexus Sync] Custom PDF Viewer failed. Gracefully falling back to native iframe.", event.data.message);
        setIsCustomViewerError(true);
      }
    };

    window.addEventListener('message', handlePageMessage);
    return () => window.removeEventListener('message', handlePageMessage);
  }, [selectedBookId, updateReadingProgress, updateBookDetails, books]);

  // Saudação Dinâmica
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };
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
    format: 'pdf'
  });

  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  // Funções Locais
  const deleteBook = async (id: string) => {
    const ok = await confirm({
      title: 'Remover Livro',
      message: 'Deseja remover este livro da sua biblioteca?',
      variant: 'danger',
      confirmText: 'Remover'
    });
    if (ok) {
      await storeDeleteBook(id);
      toast.success('Livro removido');
    }
  };

  const updateBookCover = async (bookId: string) => {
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
  };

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
          author: doc.author_name?.[0]
        }));

      return results;
    } catch (erro) {
      console.error("Erro ao buscar capas na Open Library:", erro);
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
      const unsubscribe = onSnapshot(q, (snap) => {
        const loaded = snap.docs.map(d => ({ ...d.data(), id: d.id } as NexusBook));
        setCommunityBooks(loaded);
      });
      return () => unsubscribe();
    }
  }, [activeTab, librarySubTab, userProfile?.orgId]);

  useEffect(() => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const seed = today.replace(/-/g, '') + user.uid.substring(0, 4);
    const hash = Array.from(seed).reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const index = hash % PHILOSOPHICAL_QUOTES.length;
    setDailyQuote(PHILOSOPHICAL_QUOTES[index]);
  }, [user]);


  // Sincroniza abas e skeletons
  const isSyncing = loading && books.length === 0;


  const myLeads = leads.filter(l => l.assignedTo === user?.uid && !['Convertido', 'Perdido'].includes(l.status || ''));
  const myOverdueClients = clients.filter(c => c.assignedTo === user?.uid && c.paymentStatus === 'OVERDUE');

  return {
    userProfile,
    user,
    teamProfiles,
    leads,
    clients,
    confirm,
    alert,
    folders,
    links,
    goals,
    tasks,
    notes,
    books,
    loading,
    initNexus,
    shareBookAction,
    publishToCommunityAction,
    updateBookDetails,
    updateReadingProgress,
    storeDeleteBook,
    setFolders,
    setLinks,
    setGoals,
    setTasks,
    setBooks,
    bookCategories,
    addBookCategory,
    updateBookCategory,
    deleteBookCategory,
    activeTab,
    setActiveTab,
    librarySubTab,
    setLibrarySubTab,
    communityBooks,
    setCommunityBooks,
    isShareModalOpen,
    setIsShareModalOpen,
    sharingBook,
    setSharingBook,
    dailyQuote,
    setDailyQuote,
    selectedFolderId,
    setSelectedFolderId,
    selectedNoteId,
    setSelectedNoteId,
    selectedBookId,
    setSelectedBookId,
    isCompanionOpen,
    setIsCompanionOpen,
    viewingBookDetailsId,
    setViewingBookDetailsId,
    isUploading,
    setIsUploading,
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
    weather,
    isCustomViewerError,
    setIsCustomViewerError,
    iframeRef,
    iframeUrl,
    setIframeUrl,
    getGreeting,
    modalConfig,
    setModalConfig,
    bookFormData,
    setBookFormData,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    deleteBook,
    updateBookCover,
    buscarCapasOpenLibrary,
    handleConfirmShare,
    isSyncing,
    myLeads,
    myOverdueClients
  };
}

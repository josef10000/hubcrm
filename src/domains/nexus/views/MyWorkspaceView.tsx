import { WorkspaceReader } from '../components/workspace/WorkspaceReader';
import { WorkspaceBookForm } from '../components/workspace/WorkspaceBookForm';
import { WorkspaceBookDetails } from '../components/workspace/WorkspaceBookDetails';
import React, { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { useDialog } from '@auth';
import { toast } from 'sonner';
import { PremiumDialog } from '@shared/components/PremiumDialog';
import { format, isToday } from 'date-fns';

import { uploadToCloudinary } from '@/lib/cloudinary';
import { apiClient } from '@/lib/apiClient';
import { useWeather } from '@/hooks/useWeather';

// Novos Componentes Modulares
import ErrorBoundary from '@shared/components/ErrorBoundary';
import { LibrarySkeleton } from '@nexus/components/NexusSkeleton';
import { NexusHub } from '@nexus/components/NexusHub';

// Imports dinâmicos para performance
const LibraryTab = React.lazy(() => import('@nexus/components/LibraryTab').then(m => ({ default: m.LibraryTab })));

import { OKRWidget } from '@nexus/components/OKRWidget';
import { KudosWall } from '@nexus/components/KudosWall';
import { ReadingCompanion } from '@nexus/components/ReadingCompanion';
import { LearningPathsPanel } from '@nexus/components/LearningPathsPanel';

// Interfaces importadas da Store
import { useNexusStore } from '@store/useNexusStore';
import type { PersonalLink, LinkFolder, PersonalGoal, NexusTask, NexusNote, NexusBook, BookCategory } from '@store/useNexusStore';
import { PHILOSOPHICAL_QUOTES } from '../constants/philosophicalQuotes';

// Helper para ícones de sites comuns
const getUrlIcon = (url: string) => {
  const u = url.toLowerCase();
  if (u.includes('google')) return 'ph-google-logo';
  if (u.includes('figma')) return 'ph-figma-logo';
  if (u.includes('whatsapp')) return 'ph-whatsapp-logo';
  if (u.includes('github')) return 'ph-github-logo';
  if (u.includes('slack')) return 'ph-slack-logo';
  if (u.includes('notion')) return 'ph-notepad';
  if (u.includes('trello')) return 'ph-trello-logo';
  if (u.includes('facebook')) return 'ph-facebook-logo';
  if (u.includes('instagram')) return 'ph-instagram-logo';
  if (u.includes('linkedin')) return 'ph-linkedin-logo';
  if (u.includes('youtube')) return 'ph-youtube-logo';
  if (u.includes('spotify')) return 'ph-spotify-logo';
  if (u.includes('drive.google')) return 'ph-hard-drive';
  if (u.includes('meet.google')) return 'ph-video-camera';
  if (u.includes('zoom')) return 'ph-video-camera';
  return 'ph-link';
};

export default function MyWorkspaceView() {
  const { userProfile, user } = useAuth();
  const { teamProfiles, vacations, appointments, leads, clients } = useCRM();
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
  const [activeTab, setActiveTab] = useState<'hub' | 'library' | 'culture'>('hub');
  const [librarySubTab, setLibrarySubTab] = useState<'my' | 'shared' | 'community' | 'stats' | 'clubs'>('my');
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


  // Data: Agenda & Stats
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const monthDayStr = format(new Date(), 'MM-dd');

  const todayBirthdays = teamProfiles.filter(p => {
    if (!p.birthDate) return false;
    const bDate = p.birthDate.includes('/') ? p.birthDate.split('/').reverse().join('-') : p.birthDate;
    return bDate.endsWith(monthDayStr);
  });

  const todayAbsences = vacations.filter(v => v.status === 'Aprovado' && todayStr >= v.start && todayStr <= v.end);
  const todayAppointments = appointments.filter(a => isToday(new Date(a.startTime)) && a.status === 'approved');

  const myLeads = leads.filter(l => l.assignedTo === user?.uid && !['Convertido', 'Perdido'].includes(l.status || ''));
  const myOverdueClients = clients.filter(c => c.assignedTo === user?.uid && c.paymentStatus === 'OVERDUE');

  if (isSyncing) return (
    <div className="h-full flex items-center justify-center p-20">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
        <span className="text-xs font-black uppercase tracking-[0.4em] text-gray-500">Acessando Nexus...</span>
      </div>
    </div>
  );

  // Auxiliares para Modais (mantidos aqui por compartilharem estado complexo)
  const onConfirmFolder = (values: any) => {
    if (modalConfig.mode === 'add') {
      const newFolder: LinkFolder = {
        id: Date.now().toString(),
        label: values.label,
        icon: 'ph-folder-simple',
        color: 'primary'
      };
      setFolders([...folders, newFolder]);
    } else {
      setFolders(folders.map(f => f.id === modalConfig.data.id ? { ...f, label: values.label } : f));
    }
  };

  const onConfirmLink = (values: any) => {
    const url = values.url.startsWith('http') ? values.url : `https://${values.url}`;
    if (modalConfig.mode === 'add') {
      const newLink: PersonalLink = {
        id: Date.now().toString(),
        label: values.label,
        url,
        icon: 'ph-link',
        folderId: selectedFolderId || (folders.length > 0 ? folders[0].id : undefined)
      };
      setLinks([...links, newLink]);
    } else {
      setLinks(links.map(l => l.id === modalConfig.data.id ? { ...l, label: values.label, url } : l));
    }
  };

  const onConfirmGoal = (values: any) => {
    const target = parseInt(values.target) || 0;
    if (modalConfig.mode === 'add') {
      const newGoal: PersonalGoal = {
        id: Date.now().toString(),
        label: values.label,
        target,
        current: 0,
        unit: values.unit
      };
      setGoals([...goals, newGoal]);
    } else {
      setGoals(goals.map(g => g.id === modalConfig.data.id ? { ...g, label: values.label, target, unit: values.unit } : g));
    }
  };

  const onConfirmCategory = async (values: any) => {
    if (values.label && values.label.trim()) {
      if (modalConfig.mode === 'edit' && modalConfig.data) {
        await updateBookCategory(modalConfig.data, values.label.trim());
        toast.success('Categoria atualizada!');
      } else {
        await addBookCategory(values.label.trim());
        // Se estivermos catalogando um livro, selecionamos a nova categoria automaticamente
        if (isAddBookLinkOpen) {
          setBookFormData(prev => ({ ...prev, category: values.label.trim() }));
        }
        toast.success('Categoria criada!');
      }
    }
  };

  const handleSaveBook = async () => {
    const isExternal = bookFormData.format === 'kindle' || bookFormData.format === 'physical';

    if (!bookFormData.title) {
      toast.error('O título do livro é obrigatório!');
      return;
    }

    if (!isExternal && !bookFormData.pdfUrl) {
      toast.error('O link do PDF/Documento é obrigatório!');
      return;
    }

    let finalUrl = bookFormData.pdfUrl || '';
    if (!isExternal && finalUrl.includes('drive.google.com')) {
      if (finalUrl.includes('/view')) finalUrl = finalUrl.split('/view')[0].replace(/\/$/, '') + '/preview';
      else if (finalUrl.includes('/edit')) finalUrl = finalUrl.split('/edit')[0].replace(/\/$/, '') + '/preview';
      else if (!finalUrl.endsWith('/preview')) finalUrl = finalUrl.split('?')[0].replace(/\/$/, '') + '/preview';
    }

    if (modalConfig.mode === 'edit' && modalConfig.data?.id) {
      await updateBookDetails(modalConfig.data.id, { 
        ...bookFormData, 
        pdfUrl: isExternal ? '' : finalUrl,
        format: bookFormData.format || 'pdf'
      });
      toast.success('Livro atualizado!');
    } else {
      const newBook: NexusBook = {
        ...bookFormData,
        id: Date.now().toString(),
        addedAt: Date.now(),
        title: bookFormData.title,
        pdfUrl: isExternal ? '' : finalUrl,
        currentPage: bookFormData.currentPage || 0,
        totalPages: bookFormData.totalPages || 0,
        format: bookFormData.format || 'pdf'
      };
      setBooks([newBook, ...books]);
      toast.success('Livro catalogado com sucesso!');
    }

    setIsAddBookLinkOpen(false);
    setBookCoverResults([]);
    setSelectedPreviewCover(null);
    setModalConfig({ ...modalConfig, isOpen: false });
  };

  const openEditBookModal = (book: NexusBook) => {
    setBookFormData({
      title: book.title,
      author: book.author || '',
      pdfUrl: book.pdfUrl || '',
      coverUrl: book.coverUrl || '',
      category: (book.category as any) || 'Ficção',
      description: book.description || '',
      publishedAt: book.publishedAt || '',
      currentPage: book.currentPage || 0,
      totalPages: book.totalPages || 0,
      format: book.format || 'pdf'
    });
    setModalConfig({
      isOpen: true,
      type: 'book',
      mode: 'edit',
      data: book
    });
    setIsAddBookLinkOpen(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-12">
      {/* HEADER DE BOAS VINDAS */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-10 border-b border-white/5 pb-12">
        <div className="space-y-6 flex-1">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 bg-primary-500/10 border border-primary-500/20 rounded-full">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary-400">Nexus Workspace v8.0 Intelligence Hub</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
               <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-400">Neural Sync Ativo</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <h1 className="text-5xl font-black text-white tracking-tighter leading-tight flex items-center gap-4">
              {getGreeting()}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-primary-600">{userProfile?.displayName?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Hubber'}</span>.
              {weather && (
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-2xl ml-4">
                  <img src={`https://openweathermap.org/img/wn/${weather.icon}.png`} alt="weather" className="w-8 h-8" />
                  <div className="flex flex-col">
                    <span className="text-sm font-black text-white">{weather.temp}°C</span>
                    <span className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">{weather.description}</span>
                  </div>
                </div>
              )}
            </h1>
            
            <div className="flex flex-wrap gap-4 mt-6">
              {/* Widget: Agenda do Dia */}
              <div className="p-4 bg-white/[0.03] border border-white/5 rounded-3xl min-w-[240px] flex-1">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3 flex items-center gap-2">
                  <i className="ph-bold ph-calendar text-primary-500" />
                  Agenda de Hoje
                </h4>
                <div className="space-y-2">
                  {todayBirthdays.length === 0 && todayAbsences.length === 0 && todayAppointments.length === 0 && (
                    <p className="text-xs text-gray-600 font-medium italic">Nenhum evento para hoje.</p>
                  )}
                  {todayBirthdays.map(p => (
                    <div key={p.uid} className="flex items-center gap-2 text-xs font-bold text-pink-400">
                      <span>🎂</span> Aniversário: {p.displayName.split(' ')[0]}
                    </div>
                  ))}
                  {todayAbsences.map(v => (
                    <div key={v.id} className="flex items-center gap-2 text-xs font-bold text-amber-400">
                      <span>🏖️</span> {v.type}: {teamProfiles.find(tp => tp.uid === v.userId)?.displayName.split(' ')[0]}
                    </div>
                  ))}
                  {todayAppointments.map(a => (
                    <div key={a.id} className="flex items-center gap-2 text-xs font-bold text-blue-400">
                      <span>🤝</span> {format(new Date(a.startTime), 'HH:mm')} - {a.meetingName}
                    </div>
                  ))}
                </div>
              </div>


              {/* Widget: Frase do Dia */}
              {dailyQuote && (
                <div className="p-4 bg-white/[0.03] border border-white/5 rounded-3xl min-w-[300px] flex-[2]">
                   <i className="ph-duotone ph-quotes text-2xl text-primary-500/40" />
                   <p className="text-sm text-gray-300 italic font-medium leading-relaxed mt-1">"{dailyQuote.content}"</p>
                   <p className="text-[9px] font-black uppercase tracking-widest text-primary-500/60 mt-2">— {dailyQuote.author}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO DE TABS SIMPLIFICADA */}
        <nav className="flex bg-[#0a0c12]/40 backdrop-blur-2xl p-1.5 rounded-[2rem] border border-white/10 shadow-2xl h-fit">
          {[
            { id: 'hub', label: 'Hub Intelligence', icon: 'ph-brain' },
            { id: 'library', label: 'Biblioteca', icon: 'ph-books' },
            { id: 'culture', label: 'Cultura', icon: 'ph-star' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id 
                ? 'bg-primary-500 text-white shadow-lg' 
                : 'text-gray-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <i className={`ph-duotone ${tab.icon} text-lg`} />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>
      </header>

      {/* CONTEÚDO DINÂMICO COM SKELETONS E ERROR BOUNDARY */}
      <main className="min-h-[500px]">
        <ErrorBoundary>
          <AnimatePresence mode="wait">
            {activeTab === 'hub' && (
              <motion.section key="hub" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                <NexusHub confirm={confirm} setModalConfig={setModalConfig} />
              </motion.section>
            )}

            {activeTab === 'library' && (
              <motion.section key="library" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                <React.Suspense fallback={<div className="h-full flex items-center justify-center p-20"><div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" /></div>}>
                  {!selectedBookId ? (
                    loading && communityBooks.length === 0 ? <LibrarySkeleton /> : (
                      <LibraryTab 
                        librarySubTab={librarySubTab} setLibrarySubTab={setLibrarySubTab}
                        librarySearchQuery={librarySearchQuery} setLibrarySearchQuery={setLibrarySearchQuery}
                        libraryPage={libraryPage} setLibraryPage={setLibraryPage}
                        setViewingBookDetailsId={setViewingBookDetailsId}
                        setIsAddBookLinkOpen={(open) => {
                          if (open) {
                            setBookFormData({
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
                            setModalConfig({ isOpen: true, type: 'book', mode: 'add' });
                          }
                          setIsAddBookLinkOpen(open);
                        }}
                        onEditBook={openEditBookModal}
                        onAddCategory={() => setModalConfig({ isOpen: true, type: 'category', mode: 'add' })}
                        onEditCategory={(cat) => setModalConfig({ isOpen: true, type: 'category', mode: 'edit', data: cat })}
                        onDeleteCategory={async (cat) => {
                          if (await confirm({ 
                            title: 'Excluir Categoria', 
                            message: `Tem certeza que deseja excluir "${cat}"? Livros vinculados serão movidos para "Outros".` 
                          })) {
                            await deleteBookCategory(cat);
                            toast.success('Categoria removida!');
                          }
                        }}
                        setSharingBook={setSharingBook}
                        setIsShareModalOpen={setIsShareModalOpen}
                        communityBooks={communityBooks}
                        confirm={confirm}
                        orgId={userProfile?.orgId}
                        userUid={user?.uid ?? ''}
                      />
                    )
                  ) : (
                    <WorkspaceReader books={books} selectedBookId={selectedBookId} setSelectedBookId={setSelectedBookId} isCompanionOpen={isCompanionOpen} setIsCompanionOpen={setIsCompanionOpen} updateReadingProgress={updateReadingProgress} iframeUrl={iframeUrl} isCustomViewerError={isCustomViewerError} iframeRef={iframeRef}/>
                  )}
                </React.Suspense>
              </motion.section>
            )}

            {activeTab === 'culture' && (
              <motion.section key="culture" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-12 animate-in fade-in duration-500">
                <LearningPathsPanel />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <OKRWidget />
                  <KudosWall />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </ErrorBoundary>
      </main>

      {/* DIÁLOGOS PREMIUM */}
      <PremiumDialog
        isOpen={modalConfig.isOpen && modalConfig.type === 'folder'}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.mode === 'add' ? 'Nova Pasta' : 'Editar Pasta'}
        onConfirm={onConfirmFolder}
        fields={[{ id: 'label', label: 'Nome da Pasta', defaultValue: modalConfig.data?.label }]}
      />

      <PremiumDialog
        isOpen={modalConfig.isOpen && modalConfig.type === 'link'}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.mode === 'add' ? 'Adicionar Link' : 'Editar Link'}
        onConfirm={onConfirmLink}
        fields={[
          { id: 'label', label: 'Título do Link', defaultValue: modalConfig.data?.label },
          { id: 'url', label: 'URL Completa', type: 'url', defaultValue: modalConfig.data?.url }
        ]}
      />

      <PremiumDialog
        isOpen={modalConfig.isOpen && modalConfig.type === 'goal'}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.mode === 'add' ? 'Nova Meta' : 'Editar Meta'}
        onConfirm={onConfirmGoal}
        fields={[
          { id: 'label', label: 'Título da Meta', defaultValue: modalConfig.data?.label },
          { id: 'target', label: 'Valor Alvo', type: 'number', defaultValue: modalConfig.data?.target },
          { id: 'unit', label: 'Unidade (ex: leads)', defaultValue: modalConfig.data?.unit }
        ]}
      />
      
      <PremiumDialog
        isOpen={modalConfig.isOpen && modalConfig.type === 'category'}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.mode === 'add' ? 'Nova Categoria' : 'Editar Categoria'}
        onConfirm={onConfirmCategory}
        fields={[{ id: 'label', label: 'Nome da Categoria', defaultValue: modalConfig.mode === 'edit' ? modalConfig.data : '', placeholder: 'Ex: Literatura Clássica' }]}
      />

      <AnimatePresence>
        {isAddBookLinkOpen && <WorkspaceBookForm setIsAddBookLinkOpen={setIsAddBookLinkOpen} setBookCoverResults={setBookCoverResults} setSelectedPreviewCover={setSelectedPreviewCover} bookFormData={bookFormData} setBookFormData={setBookFormData} isCategoryDropdownOpen={isCategoryDropdownOpen} setIsCategoryDropdownOpen={setIsCategoryDropdownOpen} bookCategories={bookCategories} bookCoverResults={bookCoverResults} selectedPreviewCover={selectedPreviewCover} buscarCapasOpenLibrary={buscarCapasOpenLibrary} handleSaveBook={handleSaveBook} modalConfig={modalConfig} onAddCategory={() => setModalConfig({ isOpen: true, type: 'category', mode: 'add' })}/>}
      </AnimatePresence>

      <AnimatePresence>{viewingBookDetailsId && <WorkspaceBookDetails books={books} communityBooks={communityBooks} viewingBookDetailsId={viewingBookDetailsId} setViewingBookDetailsId={setViewingBookDetailsId} updateReadingProgress={updateReadingProgress} updateBookDetails={updateBookDetails} setSelectedBookId={setSelectedBookId} setIsCompanionOpen={setIsCompanionOpen} setSharingBook={setSharingBook} setIsShareModalOpen={setIsShareModalOpen} openEditBookModal={openEditBookModal}/>}</AnimatePresence>

      {/* FOOTER DO WORKSPACE */}
      <footer className="pt-12 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6 opacity-40">
        <div className="flex items-center gap-4">
          <img src="https://i.imgur.com/zCvL7xy.png" alt="Hub Central" className="h-6" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Security: End-to-End Encrypted</span>
        </div>
        <div className="text-[9px] font-black uppercase tracking-[0.5em] text-gray-600">
          Last Sync: {new Date().toLocaleTimeString()}
        </div>
      </footer>
      {/* Share Book Modal */}
      <AnimatePresence>
        {isShareModalOpen && sharingBook && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsShareModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#0a0c12] border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-white/5">
                <h3 className="text-xl font-black text-white uppercase tracking-widest">Compartilhar Livro</h3>
                <p className="text-sm text-gray-500 mt-1">{sharingBook.title}</p>
              </div>
              
              <div className="p-8 max-h-[400px] overflow-y-auto custom-scrollbar space-y-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Selecione o destinatário:</p>
                {teamProfiles.filter(p => p.uid !== user?.uid).map(profile => (
                  <button
                    key={profile.uid}
                    onClick={() => handleConfirmShare(profile.uid, profile.displayName)}
                    className="w-full flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-primary-500/30 hover:bg-primary-500/5 transition-all text-left group"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/10">
                      {profile.photoURL ? (
                        <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl font-black text-white/20">
                          {profile.displayName.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white group-hover:text-primary-400 transition-colors">{profile.displayName}</p>
                      <p className="text-[10px] text-gray-500 uppercase font-medium">{profile.jobTitle || 'Membro do Time'}</p>
                    </div>
                    <i className="ph-bold ph-caret-right text-gray-600 group-hover:translate-x-1 transition-transform" />
                  </button>
                ))}
              </div>
              
              <div className="p-8 bg-white/5 flex justify-end">
                <button 
                  onClick={() => setIsShareModalOpen(false)}
                  className="px-6 py-3 text-xs font-black uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

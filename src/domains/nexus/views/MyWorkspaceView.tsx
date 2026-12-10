import React from 'react';
import { toast } from 'sonner';
import type { PersonalLink, LinkFolder, PersonalGoal, NexusTask, NexusNote, NexusBook, BookCategory } from '@store/useNexusStore';
import { useMyWorkspaceController } from '../hooks/useMyWorkspaceController';
import { WorkspaceReader } from '../components/workspace/WorkspaceReader';
import { WorkspaceBookForm } from '../components/workspace/WorkspaceBookForm';
import { WorkspaceBookDetails } from '../components/workspace/WorkspaceBookDetails';
import { motion, AnimatePresence } from 'framer-motion';
import { PremiumDialog } from '@shared/components/PremiumDialog';


// Novos Componentes Modulares
import ErrorBoundary from '@shared/components/ErrorBoundary';
import { LibrarySkeleton } from '@nexus/components/NexusSkeleton';
import { NexusHub } from '@nexus/components/NexusHub';

// Imports dinâmicos para performance
const LibraryTab = React.lazy(() => import('@nexus/components/LibraryTab').then(m => ({ default: m.LibraryTab })));

import { OKRWidget } from '@nexus/components/OKRWidget';
import { ReadingCompanion } from '@nexus/components/ReadingCompanion';

// Interfaces importadas da Store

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
  const {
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
  } = useMyWorkspaceController();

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
            { id: 'goals', label: 'Metas', icon: 'ph-target' }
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

            {activeTab === 'goals' && (
              <motion.section key="goals" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-12 animate-in fade-in duration-500">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <OKRWidget />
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
          <img src="/hub-central.svg" alt="Hub Central" className="h-7 w-7" />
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
              role="dialog" aria-modal="true" aria-label="Compartilhar livro"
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

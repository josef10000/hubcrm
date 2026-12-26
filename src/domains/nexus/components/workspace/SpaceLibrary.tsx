import { useNexusStore } from '@store/useNexusStore';
import { materialURL } from '../library/reading22';
import React from 'react';
import { toast } from 'sonner';
import type { NexusBook } from '@store/useNexusStore';
import { useMyWorkspaceController } from '../../hooks/useMyWorkspaceController';
import { WorkspaceReader } from './WorkspaceReader';
import { WorkspaceBookForm } from './WorkspaceBookForm';

import { motion, AnimatePresence } from 'framer-motion';
import { PremiumDialog } from '@shared/components/PremiumDialog';

import { LibrarySkeleton } from '@nexus/components/NexusSkeleton';
const LibraryTab = React.lazy(() =>
  import('@nexus/components/LibraryTab').then((m) => ({ default: m.LibraryTab })),
);

export function SpaceLibrary({ c }: { c: ReturnType<typeof useMyWorkspaceController> }) {
  const {
    userProfile,
    user,
    teamProfiles,
    confirm,
    books,
    loading,
    updateBookDetails,
    updateReadingProgress,
    bookCategories,
    addBookCategory,
    updateBookCategory,
    deleteBookCategory,
    librarySubTab,
    setLibrarySubTab,
    communityBooks,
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
  } = c;
  const [initialPage, choose] = React.useState<number>();
  const read = (id: string, page?: number) => {
    choose(page);
    setIsCompanionOpen(false);
    setSelectedBookId(id);
  };
  React.useEffect(() => {
    if (!isShareModalOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsShareModalOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isShareModalOpen, setIsShareModalOpen]);
  const onConfirmCategory = async (values: any) => {
    if (values.label && values.label.trim()) {
      if (modalConfig.mode === 'edit' && modalConfig.data) {
        await updateBookCategory(modalConfig.data, values.label.trim());
        toast.success('Categoria atualizada!');
      } else {
        await addBookCategory(values.label.trim());
        // Se estivermos catalogando um livro, selecionamos a nova categoria automaticamente
        if (isAddBookLinkOpen) {
          setBookFormData((prev) => ({ ...prev, category: values.label.trim() }));
        }
        toast.success('Categoria criada!');
      }
    }
  };

  const handleSaveBook = async () => {
    const isExternal = bookFormData.format === 'kindle' || bookFormData.format === 'physical';

    if (!bookFormData.title?.trim()) {
      toast.error('O título do livro é obrigatório!');
      return;
    }

    if (!isExternal && !materialURL(bookFormData.pdfUrl)) {
      toast.error('O link do PDF/Documento é obrigatório!');
      return;
    }

    if (bookFormData.coverUrl && !materialURL(bookFormData.coverUrl)) {
      toast.error('Informe um endereço HTTP ou HTTPS para a capa.');
      return;
    }
    const category = bookFormData.category?.trim() || 'Outros';
    if (!bookCategories.includes(category)) await addBookCategory(category);
    let finalUrl = bookFormData.pdfUrl || '';
    if (!isExternal && finalUrl.includes('drive.google.com')) {
      if (finalUrl.includes('/view')) finalUrl = finalUrl.split('/view')[0].replace(/\/$/, '') + '/preview';
      else if (finalUrl.includes('/edit'))
        finalUrl = finalUrl.split('/edit')[0].replace(/\/$/, '') + '/preview';
      else if (!finalUrl.endsWith('/preview'))
        finalUrl = finalUrl.split('?')[0].replace(/\/$/, '') + '/preview';
    }

    if (modalConfig.mode === 'edit' && modalConfig.data?.id) {
      await updateBookDetails(modalConfig.data.id, {
        ...bookFormData,
        category,
        pdfUrl: isExternal ? '' : finalUrl,
        format: bookFormData.format || 'pdf',
      });
      toast.success('Livro atualizado!');
    } else {
      const newBook: NexusBook = {
        ...bookFormData,
        category,
        id: crypto.randomUUID(),
        ...(bookFormData.currentPage
          ? bookFormData.totalPages === bookFormData.currentPage
            ? { status: 'finished', finishedAt: Date.now() }
            : { status: 'reading' }
          : {}),
        addedAt: Date.now(),
        title: bookFormData.title,
        pdfUrl: isExternal ? '' : finalUrl,
        currentPage: bookFormData.currentPage || 0,
        totalPages: bookFormData.totalPages || 0,
        format: bookFormData.format || 'pdf',
      };
      await useNexusStore.getState().addBook(newBook);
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
      format: book.format || 'pdf',
    });
    setModalConfig({
      isOpen: true,
      type: 'book',
      mode: 'edit',
      data: book,
    });
    setIsAddBookLinkOpen(true);
  };

  return (
    <>
      <motion.section
        key="library"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
      >
        <React.Suspense
          fallback={
            <div className="h-full flex items-center justify-center p-20">
              <div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
            </div>
          }
        >
          <div hidden={!!selectedBookId}>
            {loading && communityBooks.length === 0 ? (
              <LibrarySkeleton />
            ) : (
              <LibraryTab
                read={read}
                viewing={viewingBookDetailsId}
                librarySubTab={librarySubTab}
                setLibrarySubTab={setLibrarySubTab}
                librarySearchQuery={librarySearchQuery}
                setLibrarySearchQuery={setLibrarySearchQuery}
                libraryPage={libraryPage}
                setLibraryPage={setLibraryPage}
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
                      format: 'pdf',
                    });
                    setModalConfig({ isOpen: true, type: 'book', mode: 'add' });
                  }
                  setIsAddBookLinkOpen(open);
                }}
                onEditBook={openEditBookModal}
                onAddCategory={() => setModalConfig({ isOpen: true, type: 'category', mode: 'add' })}
                onEditCategory={(cat) =>
                  setModalConfig({ isOpen: true, type: 'category', mode: 'edit', data: cat })
                }
                onDeleteCategory={async (cat) => {
                  if (
                    await confirm({
                      title: 'Excluir Categoria',
                      message: `Tem certeza que deseja excluir "${cat}"? Livros vinculados serão movidos para "Outros".`,
                    })
                  ) {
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
            )}
          </div>
          {selectedBookId && (
            <WorkspaceReader
              key={selectedBookId}
              initialPage={initialPage}
              books={books}
              selectedBookId={selectedBookId}
              setSelectedBookId={(id) => {
                choose(undefined);
                setSelectedBookId(id);
              }}
              isCompanionOpen={isCompanionOpen}
              setIsCompanionOpen={setIsCompanionOpen}
              updateReadingProgress={updateReadingProgress}
            />
          )}
        </React.Suspense>
      </motion.section>
      <PremiumDialog
        isOpen={modalConfig.isOpen && modalConfig.type === 'category'}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        title={modalConfig.mode === 'add' ? 'Nova Categoria' : 'Editar Categoria'}
        onConfirm={onConfirmCategory}
        fields={[
          {
            id: 'label',
            label: 'Nome da Categoria',
            defaultValue: modalConfig.mode === 'edit' ? modalConfig.data : '',
            placeholder: 'Ex: Literatura Clássica',
          },
        ]}
      />

      <AnimatePresence>
        {isAddBookLinkOpen && (
          <WorkspaceBookForm
            setIsAddBookLinkOpen={setIsAddBookLinkOpen}
            setBookCoverResults={setBookCoverResults}
            setSelectedPreviewCover={setSelectedPreviewCover}
            bookFormData={bookFormData}
            setBookFormData={setBookFormData}
            isCategoryDropdownOpen={isCategoryDropdownOpen}
            setIsCategoryDropdownOpen={setIsCategoryDropdownOpen}
            bookCategories={bookCategories}
            bookCoverResults={bookCoverResults}
            selectedPreviewCover={selectedPreviewCover}
            buscarCapasOpenLibrary={buscarCapasOpenLibrary}
            handleSaveBook={handleSaveBook}
            modalConfig={modalConfig}
            onAddCategory={() => setModalConfig({ isOpen: true, type: 'category', mode: 'add' })}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isShareModalOpen && sharingBook && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsShareModalOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              role="dialog"
              aria-modal="true"
              aria-label="Compartilhar livro"
              className="relative w-full max-w-md hub-panel shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-white/5">
                <h3 className="text-xl font-black text-text-main uppercase tracking-widest">
                  Compartilhar Livro
                </h3>
                <p className="text-sm text-text-muted mt-1">{sharingBook.title}</p>
              </div>

              <div className="p-8 max-h-[400px] overflow-y-auto custom-scrollbar space-y-4">
                <p className="text-xs font-bold text-text-muted uppercase tracking-widest">
                  Selecione o destinatário:
                </p>
                {teamProfiles
                  .filter((p) => p.uid !== user?.uid)
                  .map((profile) => (
                    <button
                      key={profile.uid}
                      onClick={() => handleConfirmShare(profile.uid, profile.displayName)}
                      className="w-full flex items-center gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-primary-500/30 hover:bg-primary-500/5 transition-all text-left group"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/10">
                        {profile.photoURL ? (
                          <img
                            src={profile.photoURL}
                            alt={profile.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl font-black text-text-main/20">
                            {profile.displayName.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-text-main group-hover:text-primary-400 transition-colors">
                          {profile.displayName}
                        </p>
                        <p className="text-[10px] text-text-muted uppercase font-medium">
                          {profile.jobTitle || 'Membro do Time'}
                        </p>
                      </div>
                      <i className="ph-bold ph-caret-right text-gray-600 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ))}
              </div>

              <div className="p-8 bg-white/5 flex justify-end">
                <button
                  onClick={() => setIsShareModalOpen(false)}
                  className="px-6 py-3 text-xs font-black uppercase tracking-widest text-text-muted hover:text-text-main transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

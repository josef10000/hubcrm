import { motion } from 'framer-motion';
import type { NexusBook } from '@store/useNexusStore';
interface Props {
 books: NexusBook[]; communityBooks: NexusBook[]; viewingBookDetailsId: string;
 setViewingBookDetailsId: (id: string | null) => void;
 updateReadingProgress: (id: string, page: number) => Promise<void>;
 updateBookDetails: (id: string, details: Partial<NexusBook>) => Promise<void>;
 setSelectedBookId: (id: string | null) => void;
 setIsCompanionOpen: (open: boolean) => void;
 setSharingBook: (book: NexusBook) => void;
 setIsShareModalOpen: (open: boolean) => void;
 openEditBookModal: (book: NexusBook) => void;
}
export function WorkspaceBookDetails({ books, communityBooks, viewingBookDetailsId, setViewingBookDetailsId, updateReadingProgress, updateBookDetails, setSelectedBookId, setIsCompanionOpen, setSharingBook, setIsShareModalOpen, openEditBookModal }: Props) { return (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setViewingBookDetailsId(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 50 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              role="dialog" aria-modal="true" aria-label="Detalhes do livro"
              className="relative w-full max-w-4xl bg-[#0a0c12] border border-white/10 rounded-[3rem] shadow-2xl overflow-hidden flex flex-col md:flex-row h-full max-h-[600px]"
            >
              <button 
                aria-label="Fechar detalhes do livro"
                onClick={() => setViewingBookDetailsId(null)}
                className="absolute top-6 right-6 w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition-all z-50"
              >
                <i className="ph-bold ph-x" />
              </button>

              {/* Cover Side */}
                {(() => {
                  const book = books.find(b => b.id === viewingBookDetailsId) || communityBooks.find(b => b.id === viewingBookDetailsId);
                  if (!book) return null;
                  return (
                    <div 
                      className="w-full md:w-1/3 h-64 md:h-full bg-white/5 relative group overflow-hidden cursor-pointer"
                      onClick={() => updateReadingProgress(book.id, (book.currentPage || 0) + 1)}
                    >
                      {book.coverUrl ? (
                        <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-600">
                          <i className="ph-duotone ph-book text-8xl opacity-20" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-2">
                        <div className="w-12 h-12 rounded-full bg-primary-500 flex items-center justify-center text-white shadow-xl shadow-primary-500/40">
                          <i className="ph-bold ph-plus text-xl" />
                        </div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest bg-black/40 px-3 py-1 rounded-full backdrop-blur-md">Clique para +1 pág</span>
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0c12] to-transparent opacity-60" />
                    </div>
                  );
                })()}

              {/* Content Side */}
              <div className="flex-1 p-10 md:p-14 overflow-y-auto custom-scrollbar flex flex-col">
                {(() => {
                  const book = books.find(b => b.id === viewingBookDetailsId) || communityBooks.find(b => b.id === viewingBookDetailsId);
                  const isMine = books.some(b => b.id === viewingBookDetailsId);
                  if (!book) return null;

                  return (
                    <>
                      <div className="space-y-4 mb-auto">
                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 bg-primary-500/10 border border-primary-500/20 rounded-full text-[10px] font-black text-primary-400 uppercase tracking-widest">
                            {book.category || 'Sem Categoria'}
                          </span>
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                            {book.totalPages ? `${book.totalPages} Páginas` : 'Documento'}
                          </span>
                        </div>
                        <h2 className="text-3xl font-black text-white uppercase tracking-tighter leading-none">{book.title}</h2>
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">
                          {book.sharedBy ? `Enviado por ${book.sharedBy.name}` : 'Biblioteca Pessoal'}
                        </p>
                        
                         <div className="pt-8 space-y-6">
                           <div className="space-y-4">
                             <div className="flex items-center justify-between">
                               <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Progresso de Leitura</p>
                               <span className="text-xs font-black text-primary-400">
                                 {book.currentPage ? `${Math.round((book.currentPage / (book.totalPages || 1)) * 100)}% Concluído` : 'Não Iniciado'}
                               </span>
                             </div>
                             
                             <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                               <motion.div 
                                 initial={{ width: 0 }}
                                 animate={{ width: `${book.totalPages ? ((book.currentPage ?? 0) / book.totalPages) * 100 : 0}%` }}
                                 className="h-full bg-primary-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]"
                               />
                             </div>
                             <div className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/5">
                               <div className="flex-1 space-y-2">
                                 <label className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Ajuste Rápido</label>
                                 <div className="flex items-center gap-2">
                                   <button 
                                     onClick={() => updateReadingProgress(book.id, Math.max(0, (book.currentPage || 0) - 1))}
                                     className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-white hover:bg-white/10"
                                   >
                                     <i className="ph ph-minus" />
                                   </button>
                                   <input 
                                     type="number" 
                                     value={book.currentPage || 0}
                                     onChange={(e) => updateReadingProgress(book.id, parseInt(e.target.value) || 0)}
                                     className="flex-1 bg-black/20 border border-white/10 rounded-xl px-2 py-2.5 text-white font-bold text-xs outline-none focus:border-primary-500 text-center"
                                   />
                                   <button 
                                     onClick={() => updateReadingProgress(book.id, (book.currentPage || 0) + 1)}
                                     className="w-10 h-10 bg-primary-500/20 border border-primary-500/30 rounded-xl flex items-center justify-center text-primary-400 hover:bg-primary-500 hover:text-white"
                                   >
                                     <i className="ph ph-plus" />
                                   </button>
                                 </div>
                               </div>
                               <div className="w-px h-10 bg-white/5" />
                               <div className="space-y-2">
                                 <label className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Total</label>
                                 <input 
                                   type="number" 
                                   value={book.totalPages || 0}
                                   onChange={(e) => updateBookDetails(book.id, { totalPages: parseInt(e.target.value) || 0 })}
                                   className="w-16 bg-white/5 border border-white/10 rounded-xl px-2 py-2.5 text-white font-bold text-xs outline-none focus:border-primary-500 text-center"
                                 />
                               </div>
                             </div>
                           </div>
                         </div>
                        
                        <div className="pt-8">
                          <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4">Ações Disponíveis</p>
                          <div className="flex flex-wrap gap-4">
                            {(book.format === 'pdf' || !book.format) && book.pdfUrl && (
                            <a 
                              href={book.pdfUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="px-8 py-4 bg-white/5 border border-white/10 text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-3 hover:bg-white/10 transition-all"
                            >
                              <i className="ph-bold ph-arrow-square-out" /> Nova Aba
                            </a>
                            )}
                            <button 
                              onClick={() => {
                                setSelectedBookId(book.id);
                                if (book.format === 'kindle' || book.format === 'physical') {
                                  setIsCompanionOpen(true);
                                }
                                setViewingBookDetailsId(null);
                                // Scroll to top of viewer
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-8 py-4 bg-primary-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-primary-500/20 hover:scale-105 transition-all"
                            >
                              <i className="ph-bold ph-play" /> Ler no CRM
                            </button>
                            {isMine && (
                              <button 
                                onClick={() => { setViewingBookDetailsId(null); setSharingBook(book); setIsShareModalOpen(true); }}
                                className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-gray-400 hover:text-white transition-all"
                                title="Compartilhar"
                              >
                                <i className="ph-bold ph-paper-plane-tilt" />
                              </button>
                            )}
                            {isMine && (
                              <button 
                                onClick={() => { setViewingBookDetailsId(null); openEditBookModal(book); }}
                                className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-gray-400 hover:text-white transition-all"
                                title="Editar"
                              >
                                <i className="ph-bold ph-pencil-simple" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-12 mt-12 border-t border-white/5 opacity-40">
                         <p className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em]">
                           ID do Recurso: {book.id} • Adicionado em {new Date().toLocaleDateString()}
                         </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            </motion.div>
          </div>
);
}

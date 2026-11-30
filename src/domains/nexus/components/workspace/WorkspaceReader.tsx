import { motion, AnimatePresence } from 'framer-motion';
import type { RefObject } from 'react';
import type { NexusBook } from '@store/useNexusStore';
import { ReadingCompanion } from '../ReadingCompanion';
interface Props { books: NexusBook[]; selectedBookId: string; setSelectedBookId: (id: string | null) => void; isCompanionOpen: boolean; setIsCompanionOpen: (open: boolean) => void; updateReadingProgress: (id: string, page: number) => Promise<void>; iframeUrl: string; isCustomViewerError: boolean; iframeRef: RefObject<HTMLIFrameElement | null> }
export function WorkspaceReader({ books, selectedBookId, setSelectedBookId, isCompanionOpen, setIsCompanionOpen, updateReadingProgress, iframeUrl, isCustomViewerError, iframeRef }: Props) { return (
                    <div className="h-[850px] flex bg-[#0a0c12]/80 backdrop-blur-3xl border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl transition-all">
                      {/* Área do PDF */}
                      <div className="flex-1 flex flex-col min-w-0">
                        <div className="flex items-center justify-between px-8 py-4 border-b border-white/5 bg-white/5">
                          <div className="flex items-center gap-4">
                            <button aria-label="Voltar à biblioteca" onClick={() => setSelectedBookId(null)} className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                              <i className="ph-bold ph-caret-left" />
                            </button>
                            <div>
                              <h3 className="text-sm font-black text-white uppercase tracking-widest truncate max-w-[300px]">
                                {books.find(b => b.id === selectedBookId)?.title}
                              </h3>
                              <p className="text-[9px] font-medium text-gray-500 uppercase tracking-[0.2em]">Nexus Intelligence Reader</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => setIsCompanionOpen(!isCompanionOpen)} 
                              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${isCompanionOpen ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'bg-white/5 text-gray-400 hover:text-white'}`}
                            >
                              <i className="ph-bold ph-brain" />
                              Companion {isCompanionOpen ? 'Ativo' : 'Oculto'}
                            </button>
                            {(() => {
                              const activeBook = books.find(b => b.id === selectedBookId);
                              if (activeBook && (activeBook.format === 'pdf' || !activeBook.format)) {
                                return (
                                  <button onClick={() => window.open(activeBook.pdfUrl)} className="px-4 py-2 bg-white/5 rounded-xl text-[10px] font-black text-gray-400 hover:text-white transition-all uppercase tracking-widest">
                                    Baixar
                                  </button>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        </div>
                        {(() => {
                          const book = books.find(b => b.id === selectedBookId);
                          if (!book) return null;

                          const isExternal = book.format === 'kindle' || book.format === 'physical';
                          if (isExternal) {
                            const progressPercent = book.totalPages && book.totalPages > 0 
                              ? Math.min(Math.round(((book.currentPage || 0) / book.totalPages) * 100), 100)
                              : 0;
                            return (
                              <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-12 relative overflow-hidden bg-gradient-to-br from-primary-950/20 via-black/40 to-[#0a0c12]">
                                {/* Capa do livro estilizada no fundo */}
                                {book.coverUrl && (
                                  <div 
                                    className="absolute inset-0 bg-cover bg-center opacity-10 blur-3xl pointer-events-none scale-150"
                                    style={{ backgroundImage: `url(${book.coverUrl})` }}
                                  />
                                )}
                                
                                <div className="z-10 max-w-md w-full text-center space-y-8 flex flex-col items-center">
                                  {/* Selo do Formato */}
                                  <div className="flex gap-2">
                                    {book.format === 'kindle' ? (
                                      <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5 shadow-lg shadow-amber-500/5">
                                        <i className="ph-fill ph-device-mobile" /> Registro Kindle
                                      </span>
                                    ) : (
                                      <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5 shadow-lg shadow-emerald-500/5">
                                        <i className="ph-fill ph-book-open" /> Registro Físico
                                      </span>
                                    )}
                                    <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                      Leitura Externa
                                    </span>
                                  </div>

                                  {/* Capa do Livro em 3D Glassmorphism */}
                                  <div className="relative group w-48 aspect-[3/4]">
                                    <motion.div 
                                      whileHover={{ scale: 1.05, rotateY: -10, rotateX: 5 }}
                                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                      className="w-full h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative bg-[#1a1c23] transform-style-preserve-3d"
                                    >
                                      {book.coverUrl ? (
                                        <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                                      ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2">
                                          <i className="ph-duotone ph-book-open text-6xl text-primary-500/30" />
                                          <span className="text-[10px] font-black uppercase tracking-widest leading-none text-gray-500">{book.title}</span>
                                        </div>
                                      )}
                                      <div className="absolute inset-y-0 left-[5px] w-[2px] bg-black/25 z-40" />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
                                    </motion.div>
                                  </div>

                                  <div className="space-y-2">
                                    <h2 className="text-xl font-black text-white uppercase tracking-tight">{book.title}</h2>
                                    {book.author && <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Por {book.author}</p>}
                                  </div>

                                  {/* HUD de Progresso Glassmorphic */}
                                  <div className="w-full bg-white/[0.02] border border-white/5 backdrop-blur-md rounded-3xl p-6 space-y-6 shadow-inner">
                                    <div className="flex items-center justify-between text-left">
                                      <div>
                                        <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Progresso Manual</p>
                                        <h4 className="text-2xl font-black text-white mt-1">Página {book.currentPage || 0} <span className="text-xs font-bold text-gray-500 uppercase">de {book.totalPages || 0}</span></h4>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest">Percentual</p>
                                        <h4 className="text-2xl font-black text-primary-400 mt-1">{progressPercent}%</h4>
                                      </div>
                                    </div>

                                    {/* Barra de Progresso */}
                                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                      <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progressPercent}%` }}
                                        className="h-full bg-gradient-to-r from-primary-500 to-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]"
                                      />
                                    </div>

                                    {/* Controles de Progresso */}
                                    <div className="grid grid-cols-4 gap-2">
                                      <button 
                                        onClick={() => updateReadingProgress(book.id, Math.max(0, (book.currentPage || 0) - 5))}
                                        className="py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black text-gray-400 hover:text-white transition-all uppercase tracking-wider flex flex-col items-center justify-center"
                                      >
                                        <span>-5</span>
                                      </button>
                                      <button 
                                        onClick={() => updateReadingProgress(book.id, Math.max(0, (book.currentPage || 0) - 1))}
                                        className="py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black text-gray-400 hover:text-white transition-all uppercase tracking-wider flex flex-col items-center justify-center"
                                      >
                                        <span>-1</span>
                                      </button>
                                      <button 
                                        onClick={() => updateReadingProgress(book.id, Math.min(book.totalPages || 0, (book.currentPage || 0) + 1))}
                                        className="py-3 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/20 rounded-xl text-[10px] font-black text-primary-400 hover:text-primary-300 transition-all uppercase tracking-wider flex flex-col items-center justify-center"
                                      >
                                        <span>+1</span>
                                      </button>
                                      <button 
                                        onClick={() => updateReadingProgress(book.id, Math.min(book.totalPages || 0, (book.currentPage || 0) + 5))}
                                        className="py-3 bg-primary-500/15 hover:bg-primary-500/25 border border-primary-500/30 rounded-xl text-[10px] font-black text-primary-400 hover:text-primary-300 transition-all uppercase tracking-wider flex flex-col items-center justify-center"
                                      >
                                        <span>+5</span>
                                      </button>
                                    </div>
                                  </div>

                                  <p className="text-[9px] text-gray-600 font-bold uppercase tracking-tighter leading-relaxed">
                                    Ajuste o progresso de suas leituras usando os botões acima ou pela barra lateral do Reading Companion à direita! Seus logs de progresso e heatmap serão atualizados.
                                  </p>
                                </div>
                              </div>
                            );
                          }
                          
                          // Google Drive links sometimes fail PDF.js load, or links already ended in Google Drive preview
                          const isGoogleDrive = book.pdfUrl?.includes('drive.google.com') || false;
                          
                          if (!iframeUrl) {
                            return (
                              <div className="flex-1 flex items-center justify-center p-20">
                                <div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
                              </div>
                            );
                          }

                          // If there's an error loading, or if it is a Google Drive link, use native preview iframe as fallback
                          if (isCustomViewerError || isGoogleDrive) {
                            return (
                              <iframe 
                                key={`fallback-${selectedBookId}`}
                                src={iframeUrl} 
                                className="flex-1 w-full border-none bg-white" 
                                title="PDF Viewer" 
                              />
                            );
                          }
                          
                          // Otherwise, load our ultra-premium page tracking custom viewer
                          return (
                            <iframe 
                              ref={iframeRef}
                              key={`premium-${selectedBookId}`}
                              src={iframeUrl} 
                              className="flex-1 w-full border-none" 
                              title="Nexus Premium PDF Viewer" 
                            />
                          );
                        })()}
                      </div>

                      {/* Companion Sidebar */}
                      <AnimatePresence>
                        {isCompanionOpen && (
                          <motion.div
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 'auto', opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <ReadingCompanion 
                              book={books.find(b => b.id === selectedBookId)!} 
                              onClose={() => setIsCompanionOpen(false)} 
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
);
}

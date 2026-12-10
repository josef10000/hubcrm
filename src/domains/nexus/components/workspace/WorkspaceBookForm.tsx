import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { Dispatch, SetStateAction } from 'react';
import type { NexusBook, BookCategory } from '@store/useNexusStore';
interface Cover { url: string; title: string; author?: string }
interface Props {
 setIsAddBookLinkOpen: (open: boolean) => void; setBookCoverResults: (covers: Cover[]) => void; setSelectedPreviewCover: (url: string | null) => void;
 bookFormData: Partial<NexusBook>; setBookFormData: Dispatch<SetStateAction<Partial<NexusBook>>>;
 isCategoryDropdownOpen: boolean; setIsCategoryDropdownOpen: (open: boolean) => void;
 bookCategories: BookCategory[]; bookCoverResults: Cover[]; selectedPreviewCover: string | null;
 buscarCapasOpenLibrary: (title: string) => Promise<Cover[]>; handleSaveBook: () => Promise<void>;
 modalConfig: { mode: 'add' | 'edit' }; onAddCategory: () => void;
}
export function WorkspaceBookForm({ setIsAddBookLinkOpen, setBookCoverResults, setSelectedPreviewCover, bookFormData, setBookFormData, isCategoryDropdownOpen, setIsCategoryDropdownOpen, bookCategories, bookCoverResults, selectedPreviewCover, buscarCapasOpenLibrary, handleSaveBook, modalConfig, onAddCategory }: Props) { return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
            data-dock-suppress="true"
            onMouseDown={event => {
              if (event.target !== event.currentTarget) return;
              setIsAddBookLinkOpen(false);
              setBookCoverResults([]);
              setSelectedPreviewCover(null);
              setIsCategoryDropdownOpen(false);
            }}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              role="dialog" aria-modal="true" aria-label="Cadastrar livro"
              className="bg-[#0a0c12] border border-white/10 rounded-[3rem] w-full max-w-2xl overflow-visible shadow-2xl p-10 space-y-8 relative"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">Novo Livro</h3>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Adicionar obra à sua biblioteca</p>
                </div>
                <button aria-label="Fechar cadastro de livro" onClick={() => {
                  setIsAddBookLinkOpen(false);
                  setBookCoverResults([]);
                  setSelectedPreviewCover(null);
                }} className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-all">
                  <i className="ph-bold ph-x" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4">
                  {/* Seletor de Formato de Leitura */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Formato de Leitura / Registro</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setBookFormData({ ...bookFormData, format: 'pdf' })}
                        className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all ${
                          bookFormData.format === 'pdf' || !bookFormData.format
                            ? 'bg-primary-500/20 border-primary-500 text-white shadow-lg shadow-primary-500/10'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <i className="ph-fill ph-file-pdf text-base" /> PDF / Digital
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookFormData({ ...bookFormData, format: 'kindle' })}
                        className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all ${
                          bookFormData.format === 'kindle'
                            ? 'bg-amber-500/20 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <i className="ph-fill ph-device-mobile text-base" /> Livro Kindle
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookFormData({ ...bookFormData, format: 'physical' })}
                        className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all ${
                          bookFormData.format === 'physical'
                            ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <i className="ph-fill ph-book-open text-base" /> Livro Físico
                      </button>
                    </div>
                  </div>

                  {(bookFormData.format === 'pdf' || !bookFormData.format) && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Link do Documento (PDF/Google Drive)</label>
                      <input 
                        type="url" 
                        placeholder="https://..." 
                        value={bookFormData.pdfUrl || ''}
                        onChange={(e) => setBookFormData({ ...bookFormData, pdfUrl: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-primary-500 outline-none" 
                      />
                      <p className="text-[9px] text-gray-600 font-bold uppercase tracking-tighter ml-2">Links do Drive são ajustados automaticamente para preview.</p>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Título</label>
                      <div className="relative group">
                        <input 
                          type="text" 
                          aria-label="Título do livro"
                          value={bookFormData.title}
                          onChange={(e) => setBookFormData({ ...bookFormData, title: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none focus:border-primary-500 pr-12 transition-all" 
                        />
                        <button 
                          onClick={async () => {
                            if (!bookFormData.title) {
                              toast.error('Digite o título para buscar a capa');
                              return;
                            }
                            const tId = toast.loading('Buscando capas na Open Library...');
                            const covers = await buscarCapasOpenLibrary(bookFormData.title);
                            toast.dismiss(tId);
                            
                            if (covers.length > 0) {
                              setBookCoverResults(covers);
                              toast.success(`${covers.length} capas encontradas! Escolha uma abaixo.`);
                            } else {
                              setBookCoverResults([]);
                              toast.error('Não encontramos capas para este título.');
                            }
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/5 hover:bg-primary-500/20 rounded-xl flex items-center justify-center text-gray-400 hover:text-primary-500 transition-all"
                          title="Buscar na Open Library"
                        >
                          <i className="ph-bold ph-magnifying-glass" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 relative">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Categoria</label>
                      <button
                        onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white text-left flex items-center justify-between hover:border-white/20 transition-all"
                      >
                        <span className="text-sm font-medium">{bookFormData.category || 'Selecionar Categoria'}</span>
                        <i className={`ph-bold ph-caret-down transition-transform ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                      
                      <AnimatePresence>
                        {isCategoryDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-[120]" onClick={() => setIsCategoryDropdownOpen(false)} />
                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.95 }}
                              className="absolute top-full left-0 right-0 mt-2 bg-[#0d0f16] border border-white/10 rounded-2xl shadow-2xl z-[130] overflow-hidden"
                            >
                              <div className="max-h-[240px] overflow-y-auto custom-scrollbar p-2">
                                {bookCategories.map(cat => (
                                  <button
                                    key={cat}
                                    onClick={() => {
                                      setBookFormData({ ...bookFormData, category: cat });
                                      setIsCategoryDropdownOpen(false);
                                    }}
                                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${bookFormData.category === cat ? 'bg-primary-500 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                                  >
                                    {cat}
                                  </button>
                                ))}
                                <div className="h-px bg-white/5 my-2" />
                                <button
                                  onClick={() => {
                                    onAddCategory();
                                    setIsCategoryDropdownOpen(false);
                                  }}
                                  className="w-full text-left px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-widest text-primary-400 hover:bg-primary-500/10 transition-all flex items-center gap-2"
                                >
                                  <i className="ph-bold ph-plus" />
                                  Nova Categoria...
                                </button>
                              </div>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <AnimatePresence>
                    {bookCoverResults.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3 overflow-hidden"
                      >
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase tracking-widest text-primary-500">Capas Sugeridas</label>
                          <button onClick={() => setBookCoverResults([])} className="text-[9px] font-black uppercase text-gray-500 hover:text-white">Fechar</button>
                        </div>
                        <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                          {bookCoverResults.map((cover, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setSelectedPreviewCover(cover.url);
                                setBookFormData({
                                  ...bookFormData,
                                  coverUrl: cover.url,
                                  author: cover.author || bookFormData.author
                                });
                                toast.success('Metadados atualizados!');
                              }}
                              className={`flex-shrink-0 w-24 aspect-[2/3] rounded-xl overflow-hidden border-2 transition-all ${selectedPreviewCover === cover.url ? 'border-primary-500 scale-105 shadow-xl shadow-primary-500/20' : 'border-white/5 hover:border-white/20'}`}
                            >
                              <img src={cover.url} alt={cover.title} className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Autor</label>
                      <input 
                        type="text" 
                        aria-label="Autor do livro"
                          value={bookFormData.author}
                        onChange={(e) => setBookFormData({ ...bookFormData, author: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none focus:border-primary-500" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">URL da Capa (Opcional)</label>
                      <input 
                        type="text" 
                        value={bookFormData.coverUrl}
                        onChange={(e) => setBookFormData({ ...bookFormData, coverUrl: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none focus:border-primary-500" 
                      />
                    </div>
                  </div>

                  {modalConfig.mode === 'add' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Página Atual</label>
                        <input 
                          type="number" 
                          value={bookFormData.currentPage}
                          onChange={(e) => setBookFormData({ ...bookFormData, currentPage: parseInt(e.target.value) || 0 })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none focus:border-primary-500" 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-600">Total de Páginas</label>
                        <input 
                          type="number" 
                          value={bookFormData.totalPages}
                          onChange={(e) => setBookFormData({ ...bookFormData, totalPages: parseInt(e.target.value) || 0 })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white outline-none focus:border-primary-500" 
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button 
                  onClick={handleSaveBook}
                  className="w-full bg-primary-500 text-white py-5 rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs shadow-xl shadow-primary-500/30 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  {modalConfig.mode === 'edit' ? 'Salvar Alterações' : 'Confirmar Catalogação'}
                </button>
              </div>
            </motion.div>
          </motion.div>
);
}

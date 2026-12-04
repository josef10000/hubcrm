import React from 'react';
import { useRealRadiosTabController } from './useRealRadiosTabController';
import { 
  Search, 
  Heart, 
  Play, 
  Pause, 
  Loader2, 
  Music,
  Trash2,
  Plus,
  X,
  Pencil
} from 'lucide-react';

interface RealRadiosTabProps {
  typeFilter?: 'spotify' | 'youtube';
}

export default function RealRadiosTab({ typeFilter }: RealRadiosTabProps) {
  const {
    localSearch,
    setLocalSearch,
    showAddForm,
    setShowAddForm,
    customName,
    setCustomName,
    customUrl,
    setCustomUrl,
    customFavicon,
    setCustomFavicon,
    formError,
    setFormError,
    editingStation,
    setEditingStation,
    editName,
    setEditName,
    editUrl,
    setEditUrl,
    editFavicon,
    setEditFavicon,
    editError,
    setEditError,
    isFetchingCover,
    setIsFetchingCover,
    isFetchingCustomCover,
    setIsFetchingCustomCover,
    playlistToDelete,
    setPlaylistToDelete,
    handleSearchSubmit,
    handleClearSearch,
    handleToggleFavorite,
    getYoutubeVideoId,
    fetchSpotifyCover,
    fetchCover,
    handleAddCustomStation,
    isSearching,
    searchResults,
    updateCustomStation,
    removeCustomStation,
    getFavoriteStations,
    favorites,
    empresaStation,
    userCustomStations,
    filteredCustom,
    renderStationItem
  } = useRealRadiosTabController({ typeFilter });

  return (
    <div className="space-y-3 font-sans relative">
      {/* Formulário de Busca e Botão de Adicionar Customizada */}
      <div className="flex flex-col gap-2">
        <form onSubmit={handleSearchSubmit} className="relative flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Buscar playlist..."
              className="w-full bg-white/5 border border-white/10 text-white placeholder-white/30 rounded-xl py-2 pl-9 pr-8 text-xs focus:outline-none focus:border-primary/50 transition-all font-sans"
            />
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-white/30" />
            
            {localSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-2 text-[10px] text-white/40 hover:text-white px-1.5 py-0.5 rounded bg-white/5"
              >
                limpar
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-primary/20 hover:bg-primary/30 border border-primary/20 text-white px-3 rounded-xl text-xs font-semibold transition-all hover:scale-[1.02]"
          >
            {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Buscar'}
          </button>
        </form>

        {/* Botão de Toggle para Adicionar Estação Personalizada */}
        {!editingStation && (
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setFormError('');
            }}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all duration-300 ${
              showAddForm
                ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/30'
            }`}
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" /> Cancelar Cadastro
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" /> Adicionar Playlist (Spotify / YouTube)
              </>
            )}
          </button>
        )}

        {/* Formulário de Adicionar Rádio Customizada (Glassmorphism) */}
        {showAddForm && !editingStation && (
          <form 
            onSubmit={handleAddCustomStation} 
            className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2 animate-fade-in relative z-20"
          >
            <div className="text-[10px] font-bold text-white/40 tracking-wider">
              NOVA PLAYLIST OU VÍDEO
            </div>
            
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={typeFilter === 'spotify' ? 'Nome da Playlist (ex: Hits de Foco)' : typeFilter === 'youtube' ? 'Nome do Vídeo/Playlist (ex: Som Ambiente)' : 'Nome da Playlist ou Vídeo (ex: Hits de Foco)'}
              className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
            />
            
            <div className="relative">
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder={typeFilter === 'spotify' ? 'Link da playlist do Spotify' : typeFilter === 'youtube' ? 'Link do vídeo ou playlist do YouTube' : 'Link do Spotify ou do YouTube'}
                className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 pr-20 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!customUrl.trim()) return;
                  setIsFetchingCustomCover(true);
                  const cover = await fetchCover(customUrl);
                  if (cover) {
                    setCustomFavicon(cover);
                  }
                  setIsFetchingCustomCover(false);
                }}
                className="absolute right-1 top-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[9px] px-2 py-0.5 rounded font-bold transition-all h-[22px] flex items-center justify-center"
                disabled={isFetchingCustomCover}
              >
                {isFetchingCustomCover ? 'Buscando...' : 'Obter Capa'}
              </button>
            </div>

            <input
              type="text"
              value={customFavicon}
              onChange={(e) => setCustomFavicon(e.target.value)}
              placeholder="URL da Capa da Playlist (Opcional)"
              className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
            />

            {customFavicon && (
              <div className="flex items-center gap-2 p-1.5 bg-white/5 rounded-lg border border-white/5">
                <img src={customFavicon} className="w-8 h-8 rounded object-cover shrink-0" alt="Prévia" />
                <span className="text-[9px] text-white/50 truncate flex-1 font-mono">{customFavicon}</span>
                <button 
                  type="button" 
                  onClick={() => setCustomFavicon('')} 
                  className="text-[9px] text-red-400 hover:underline shrink-0"
                >
                  Remover
                </button>
              </div>
            )}

            {formError && (
              <div className="text-[9px] text-red-400 font-semibold bg-red-500/10 border border-red-500/20 p-1.5 rounded-md leading-normal">
                ⚠️ {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-1.5 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95"
            >
              Salvar Playlist
            </button>
          </form>
        )}

        {/* Formulário de Editar Playlist Customizada */}
        {editingStation && (
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              setEditError('');
              if (!editName.trim()) {
                setEditError('Digite o nome da playlist.');
                return;
              }
              if (!editUrl.trim()) {
                setEditError(`Cole o link do ${typeFilter === 'spotify' ? 'Spotify' : 'YouTube'}.`);
                return;
              }
              const lowerUrl = editUrl.trim().toLowerCase();
              const isSpotify = lowerUrl.includes('spotify.com');
              const isYoutube = lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be');

              if (typeFilter === 'spotify' && !isSpotify) {
                setEditError('Por favor, cole um link de playlist válido do Spotify.');
                return;
              }

              if (typeFilter === 'youtube' && !isYoutube) {
                setEditError('Por favor, cole um link de vídeo ou playlist válido do YouTube.');
                return;
              }

              if (!isSpotify && !isYoutube) {
                setEditError('Cole um link válido do Spotify ou do YouTube.');
                return;
              }
              
              updateCustomStation(editingStation.id, {
                name: editName.trim(),
                url: editUrl.trim(),
                favicon: editFavicon.trim() || 'https://images.unsplash.com/photo-1614680376593-902f74fa0d41?w=80&h=80&fit=crop'
              });
              
              setEditingStation(null);
              setEditName('');
              setEditUrl('');
              setEditFavicon('');
            }} 
            className="bg-white/5 border border-emerald-500/30 rounded-xl p-3 space-y-2 animate-fade-in relative z-20"
          >
            <div className="flex justify-between items-center">
              <div className="text-[10px] font-bold text-emerald-400 tracking-wider font-mono">
                EDITAR STREAMING
              </div>
              <button
                type="button"
                onClick={() => setEditingStation(null)}
                className="text-white/40 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder={typeFilter === 'spotify' ? 'Nome da Playlist do Spotify' : typeFilter === 'youtube' ? 'Nome da Playlist ou Vídeo do YouTube' : 'Nome da Playlist ou Vídeo'}
              className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
            />
            
            <div className="relative">
              <input
                type="text"
                value={editUrl}
                onChange={(e) => setEditUrl(e.target.value)}
                placeholder={typeFilter === 'spotify' ? 'Link do Spotify' : typeFilter === 'youtube' ? 'Link do YouTube' : 'Link do Spotify ou YouTube'}
                className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 pr-20 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!editUrl.trim()) return;
                  setIsFetchingCover(true);
                  const cover = await fetchCover(editUrl);
                  if (cover) {
                    setEditFavicon(cover);
                  }
                  setIsFetchingCover(false);
                }}
                className="absolute right-1 top-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[9px] px-2 py-0.5 rounded font-bold transition-all h-[22px] flex items-center justify-center"
                disabled={isFetchingCover}
              >
                {isFetchingCover ? 'Buscando...' : 'Obter Capa'}
              </button>
            </div>

            <input
              type="text"
              value={editFavicon}
              onChange={(e) => setEditFavicon(e.target.value)}
              placeholder="URL da Capa da Playlist"
              className="w-full bg-black/35 border border-white/5 text-white placeholder-white/30 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:border-emerald-500/40 transition-all font-sans"
            />

            {editFavicon && (
              <div className="flex items-center gap-2 p-1.5 bg-white/5 rounded-lg border border-white/5">
                <img src={editFavicon} className="w-8 h-8 rounded object-cover shrink-0" alt="Prévia" />
                <span className="text-[9px] text-white/50 truncate flex-1 font-mono">{editFavicon}</span>
                <button 
                  type="button" 
                  onClick={() => setEditFavicon('')} 
                  className="text-[9px] text-red-400 hover:underline shrink-0"
                >
                  Remover
                </button>
              </div>
            )}

            {editError && (
              <div className="text-[9px] text-red-400 font-semibold bg-red-500/10 border border-red-500/20 p-1.5 rounded-md leading-normal">
                ⚠️ {editError}
              </div>
            )}

            <div className="flex gap-1.5">
              <button
                type="submit"
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-1.5 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95"
              >
                Salvar Alterações
              </button>
              <button
                type="button"
                onClick={() => setEditingStation(null)}
                className="bg-white/10 hover:bg-white/15 text-white py-1.5 px-3 rounded-lg text-xs font-semibold transition-all active:scale-95"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Conteúdo Dinâmico */}
      <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1 custom-scrollbar relative z-10">
        {isSearching ? (
          <div className="flex flex-col items-center justify-center py-6 text-white/40 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-[10px] tracking-wide font-mono">PESQUISANDO PLAYLISTS...</span>
          </div>
        ) : localSearch.trim() ? (
          // Exibe os resultados da pesquisa
          (() => {
            const filteredSearchResults = typeFilter 
              ? searchResults.filter(s => s.type === typeFilter) 
              : searchResults;
            return (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-white/40 tracking-wider px-1">
                  RESULTADO DA PESQUISA ({filteredSearchResults.length})
                </div>
                {filteredSearchResults.length > 0 ? (
                  filteredSearchResults.map(renderStationItem)
                ) : (
                  <div className="text-center py-6 text-xs text-white/40">
                    Nenhuma playlist encontrada com "{localSearch}".
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          // Exibe favoritos, personalizadas e recomendadas padrão
          <>
            {/* Favoritos */}
            {favorites.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-red-400 tracking-wider px-1 flex items-center gap-1">
                  <Heart className="w-3 h-3" fill="currentColor" /> SUAS PLAYLISTS FAVORITAS
                </div>
                <div className="space-y-1.5">
                  {favorites.map(renderStationItem)}
                </div>
              </div>
            )}

            {/* Playlist Corporativa Padrão (Hub SiYmples) */}
            {empresaStation && (typeFilter === 'spotify' || !typeFilter) && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-emerald-400 tracking-wider px-1 flex items-center gap-1">
                  <Music className="w-3 h-3 animate-pulse" /> PLAYLIST DA EMPRESA
                </div>
                <div className="space-y-1.5">
                  {renderStationItem(empresaStation)}
                </div>
              </div>
            )}

            {/* Estações Personalizadas do Usuário */}
            {filteredCustom.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-emerald-400 tracking-wider px-1 flex items-center gap-1">
                  <Music className="w-3 h-3 animate-pulse" /> SUAS PLAYLISTS ADICIONADAS ({filteredCustom.length})
                </div>
                <div className="space-y-1.5">
                  {filteredCustom.map(renderStationItem)}
                </div>
              </div>
            )}

          </>
        )}
      </div>

      {/* Modal de Confirmação de Exclusão */}
      {playlistToDelete && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 rounded-2xl animate-fade-in">
          <div className="bg-zinc-950 border border-white/10 rounded-xl p-4 shadow-2xl max-w-[240px] w-full text-center space-y-3 transform transition-all duration-300 scale-95 hover:scale-100">
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 text-red-400">
                <Trash2 className="w-4 h-4" />
              </div>
              <h3 className="text-[11px] font-bold text-white tracking-wide mt-1 font-sans">Excluir Playlist</h3>
            </div>
            
            <p className="text-[10px] text-white/60 leading-normal font-sans px-1">
              Tem certeza que deseja excluir a playlist <strong className="text-white">"{playlistToDelete.name}"</strong>?
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPlaylistToDelete(null)}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/5 text-white/80 py-1.5 rounded-lg text-[9px] font-semibold transition-all active:scale-95 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  removeCustomStation(playlistToDelete.id);
                  setPlaylistToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-1.5 rounded-lg text-[9px] font-bold transition-all shadow-md shadow-red-500/10 active:scale-95 cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

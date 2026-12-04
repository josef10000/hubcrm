import React, { useEffect, useState } from 'react';
import { useRadioStore } from '@/store/useRadioStore';
import type { Station } from '@/store/useRadioStore';
import { Search, Heart, Play, Pause, Loader2, Music, Trash2, Plus, X, Pencil } from 'lucide-react';

interface RealRadiosControllerParams { typeFilter?: 'spotify' | 'youtube' }

export function useRealRadiosTabController({ typeFilter }: RealRadiosControllerParams) {
  const {
    currentStation,
    isPlaying,
    playStation,
    favoriteStationIds,
    addFavorite,
    removeFavorite,
    searchStations,
    searchResults,
    isSearching,
    searchQuery,
    customStations,
    addCustomStation,
    removeCustomStation,
    updateCustomStation
  } = useRadioStore();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customFavicon, setCustomFavicon] = useState('');
  const [formError, setFormError] = useState('');

  // Estados para Edição
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFavicon, setEditFavicon] = useState('');
  const [editError, setEditError] = useState('');
  const [isFetchingCover, setIsFetchingCover] = useState(false);
  const [isFetchingCustomCover, setIsFetchingCustomCover] = useState(false);

  // Estado para Confirmação de Exclusão
  const [playlistToDelete, setPlaylistToDelete] = useState<Station | null>(null);

  // Efeito para sincronizar a busca local com o estado global da store
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchStations(localSearch);
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    searchStations('');
  };

  const handleToggleFavorite = (e: React.MouseEvent, station: Station) => {
    e.stopPropagation(); // Evita dar play ao clicar em favoritar

    // Encontra se já existe nas playlists personalizadas
    const correspondingCustom = customStations.find(s => s.url.trim().toLowerCase() === station.url.trim().toLowerCase());

    if (correspondingCustom) {
      if (favoriteStationIds.includes(correspondingCustom.id)) {
        removeFavorite(correspondingCustom.id);
      } else {
        addFavorite(correspondingCustom.id);
      }
    } else if (station.isCustom || station.id === 'spotify-empresa') {
      if (favoriteStationIds.includes(station.id)) {
        removeFavorite(station.id);
      } else {
        addFavorite(station.id);
      }
    } else {
      // Se for um resultado de busca do YouTube, salva nas customStations e favorita
      const newId = `${station.type}-custom-${Date.now()}`;
      const newStation: Station = {
        id: newId,
        name: station.name.trim(),
        url: station.url.trim(),
        favicon: station.favicon?.trim() || (station.type === 'youtube'
          ? 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=80&h=80&fit=crop'
          : 'https://images.unsplash.com/photo-1614680376593-902f74fa0d41?w=80&h=80&fit=crop'),
        tags: [station.type, 'playlist', 'equipe'],
        type: station.type,
        isCustom: true
      };

      useRadioStore.setState((state) => ({
        customStations: [...state.customStations, newStation],
        favoriteStationIds: [...state.favoriteStationIds, newId]
      }));
    }
  };

  // Helper robusto para obter o ID do vídeo do YouTube
  const getYoutubeVideoId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  // Helper robusto para puxar a capa do Spotify via endpoint público do oembed
  const fetchSpotifyCover = async (spotifyUrl: string): Promise<string | null> => {
    try {
      const cleanUrl = spotifyUrl.trim();
      if (!cleanUrl) return null;

      const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(cleanUrl)}`;
      const response = await fetch(oembedUrl);
      if (response.ok) {
        const data = await response.json();
        if (data.thumbnail_url) {
          return data.thumbnail_url;
        }
      }
    } catch (e) {
      console.warn('Erro ao obter capa do Spotify via oembed:', e);
    }
    return null;
  };

  // Helper unificado para buscar a capa (Spotify ou YouTube)
  const fetchCover = async (url: string): Promise<string | null> => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return null;

    const isSpotify = cleanUrl.toLowerCase().includes('spotify.com');
    if (isSpotify) {
      return await fetchSpotifyCover(cleanUrl);
    }

    const isYoutube = cleanUrl.toLowerCase().includes('youtube.com') || cleanUrl.toLowerCase().includes('youtu.be');
    if (isYoutube) {
      const videoId = getYoutubeVideoId(cleanUrl);
      if (videoId) {
        return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      } else {
        // Fallback elegante para capa do YouTube (vermelha padrão do Unsplash)
        return 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=80&h=80&fit=crop';
      }
    }
    return null;
  };

  const handleAddCustomStation = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!customName.trim()) {
      setFormError('Digite o nome da playlist.');
      return;
    }

    if (!customUrl.trim()) {
      setFormError('Cole o link do Spotify ou do YouTube.');
      return;
    }

    const lowerUrl = customUrl.trim().toLowerCase();
    const isSpotify = lowerUrl.includes('spotify.com');
    const isYoutube = lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be');

    if (typeFilter === 'spotify' && !isSpotify) {
      setFormError('Por favor, cole um link de playlist válido do Spotify.');
      return;
    }

    if (typeFilter === 'youtube' && !isYoutube) {
      setFormError('Por favor, cole um link de vídeo ou playlist válido do YouTube.');
      return;
    }

    if (!isSpotify && !isYoutube) {
      setFormError('Por favor, cole um link válido do Spotify ou do YouTube.');
      return;
    }

    addCustomStation(customName, customUrl, customFavicon);
    setCustomName('');
    setCustomUrl('');
    setCustomFavicon('');
    setShowAddForm(false);
  };

  // Filtra as playlists recomendadas que o usuário favoritou para exibição na aba de favoritos
  const getFavoriteStations = () => {
    // Busca nos resultados da pesquisa + personalizadas
    const allKnownPlaylists = [...customStations, ...searchResults];

    // Se o typeFilter for fornecido, filtramos pelo tipo
    const filteredKnown = typeFilter
      ? allKnownPlaylists.filter(s => s.type === typeFilter)
      : allKnownPlaylists;

    // Filtra e remove duplicatas
    const uniqueKnown = filteredKnown.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);

    return uniqueKnown.filter(station => favoriteStationIds.includes(station.id));
  };

  const favorites = getFavoriteStations();

  // Playlist corporativa padrão (obtida dinamicamente da store)
  const empresaStation = customStations.find(s => s.id === 'spotify-empresa');

  // Filtra as outras playlists personalizadas do usuário (ignorando a da empresa) com base no typeFilter
  const userCustomStations = customStations.filter(s => s.id !== 'spotify-empresa');
  const filteredCustom = typeFilter
    ? userCustomStations.filter(s => s.type === typeFilter)
    : userCustomStations;

  const renderStationItem = (station: Station) => {
    const correspondingCustom = customStations.find(s => s.url.trim().toLowerCase() === station.url.trim().toLowerCase());
    const isAdded = !!correspondingCustom;
    const isCustom = station.isCustom || isAdded;

    const isActive = currentStation?.id === station.id || (correspondingCustom && currentStation?.id === correspondingCustom.id) || (currentStation?.url === station.url);
    const isCurrentPlaying = isActive && isPlaying;

    const isFav = isAdded
      ? favoriteStationIds.includes(correspondingCustom.id)
      : favoriteStationIds.includes(station.id);

    return (
      <div
        key={station.id}
        onClick={() => {
          // Toca a versão da estante se já estiver salva, ou a da busca direto
          playStation(correspondingCustom || station);
        }}
        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all duration-300 backdrop-blur-md cursor-pointer group ${
          isActive
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            : 'hover:bg-white/5 border-white/5 text-white/80'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {/* Capa da Playlist com fallback de ícone */}
          <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-white/5 flex items-center justify-center border border-white/10 shrink-0">
            {station.favicon ? (
              <img
                src={station.favicon}
                alt={station.name}
                className="w-full h-full object-contain error-fallback-radio"
                onError={(e) => {
                  // Fallback se a imagem falhar
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : null}
            <Music className="w-4 h-4 text-white/40 absolute" />
          </div>

          {/* Nome e tags */}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate group-hover:text-white transition-colors">
              {station.name}
            </div>
            <div className="flex gap-1 mt-0.5 overflow-hidden">
              {station.tags && station.tags.length > 0 ? (
                station.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[8px] text-white/30 truncate max-w-[60px] capitalize"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-[8px] text-white/30 capitalize">{station.type}</span>
              )}
            </div>
          </div>
        </div>

        {/* Ações da Playlist (Adicionar, Editar, Excluir, Favoritar & Play) */}
        <div className="flex items-center gap-1.5 shrink-0 pl-2">
          {/* Botão de Adicionar (+) - Apenas para itens de busca que ainda não estão salvos */}
          {!isCustom && (station.type === 'spotify' || station.type === 'youtube') && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                addCustomStation(station.name, station.url, station.favicon);
              }}
              className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-white/10 transition-all duration-300"
              title="Salvar na Estante"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Botão de Editar (disponível apenas para playlists adicionadas na biblioteca) */}
          {isCustom && station.id !== 'spotify-empresa' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                const targetStation = correspondingCustom || station;
                setEditingStation(targetStation);
                setEditName(targetStation.name);
                setEditUrl(targetStation.url);
                setEditFavicon(targetStation.favicon || '');
                setEditError('');
                setShowAddForm(false); // Fecha o form de adição
              }}
              className="p-1.5 rounded-lg text-white/40 hover:text-emerald-400 hover:bg-white/10 transition-all duration-300"
              title="Editar Playlist"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Botão de Excluir (disponível apenas para playlists adicionadas na biblioteca) */}
          {isCustom && station.id !== 'spotify-empresa' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                const targetStation = correspondingCustom || station;
                setPlaylistToDelete(targetStation);
              }}
              className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/10 transition-all duration-300"
              title="Excluir Playlist"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Botão de Favorito (Coração) */}
          <button
            onClick={(e) => handleToggleFavorite(e, station)}
            className={`p-1.5 rounded-lg transition-all duration-300 hover:bg-white/10 ${
              isFav ? 'text-red-500 scale-105' : 'text-white/40 hover:text-white'
            }`}
            title={isFav ? "Remover dos Favoritos" : "Favoritar"}
          >
            <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
          </button>

          {/* Botão de Tocar/Pausar */}
          <div
            className={`p-1.5 rounded-full transition-all duration-300 ${
              isActive
                ? 'bg-white/20 text-white'
                : 'bg-white/5 text-white/40 group-hover:bg-white/15 group-hover:text-white'
            }`}
          >
            {isCurrentPlaying ? (
              <Pause className="w-3.5 h-3.5 animate-pulse" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </div>
        </div>
      </div>
    );
  };

  return {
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
  };
}

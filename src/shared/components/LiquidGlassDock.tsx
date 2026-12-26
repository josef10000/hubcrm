import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  Star,
  Search,
  Headphones,
  User,
  Wallet,
  Settings,
  Shield,
  LogOut,
  X,
  EyeOff
} from 'lucide-react';
import { getCleanPhotoURL } from '@shared/utils/avatar';
import { PremiumIcon } from './Sidebar';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { useLiquidGlassDockController } from './useLiquidGlassDockController';
import { DockProfileMenu } from './DockProfileMenu';

const isValidPhotoURL = (url: any) =>
  url &&
  typeof url === 'string' &&
  url.trim() !== '' &&
  url !== 'undefined' &&
  url !== 'null' &&
  (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:'));

const trayContentVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 18,
    filter: 'blur(3px)'
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)'
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -18,
    filter: 'blur(3px)'
  })
};

export default function LiquidGlassDock() {
  const {
    navigate,
    location,
    user,
    userProfile,
    unreadAlertsCount,
    pinnedItems,
    togglePinItem,
    themeColor,
    supportRequests,
    hasPermission,
    chatUnreadCount,
    isPlaying,
    isMinimized,
    toggleMinimize,
    palette,
    activeGroupId,
    setActiveGroupId,
    activeTrayIdx,
    setActiveTrayIdx,
    slideDir,
    setSlideDir,
    hoveredIdx,
    setHoveredIdx,
    hoveredLabel,
    setHoveredLabel,
    profileMenuOpen,
    setProfileMenuOpen,
    dockHoverCapable,
    setDockHoverCapable,
    dockRevealed,
    setDockRevealed,
    dockHasKeyboardFocus,
    setDockHasKeyboardFocus,
    composerFocused,
    setComposerFocused,
    modalProtected,
    setModalProtected,
    dockContainerRef,
    hideTimerRef,
    dismissDock,
    revealDock,
    scheduleDismiss,
    trackDockReflection,
    openSupportCount,
    getBadgeForPath,
    visibleGroups,
    allAllowedItems,
    pinnedNavItems,
    recentItems,
    activeGroupData,
    isPathMatch,
    isGroupActive,
    switchToGroup,
    toggleGroupClick,
    getScaleForIdx,
    isDockHidden,
    glassSurfaceStyle,
    dockBarStyle
  } = useLiquidGlassDockController();

  return (
    <>
      {dockHoverCapable && !modalProtected && !composerFocused && (
        <div
          data-dock-hint="" className="pointer-events-none fixed bottom-0 left-1/2 z-[69] flex h-6 w-[min(24rem,calc(100vw-1.25rem))] -translate-x-1/2 items-end justify-center pb-1.5"
          aria-hidden="true"
        >
          <div
            className={`h-1 w-20 rounded-full transition-opacity ${isDockHidden ? 'opacity-45' : 'opacity-0'}`}
            style={{ backgroundColor: palette.primaryHex }}
          />
        </div>
      )}

      <div
        ref={dockContainerRef}
        data-testid="navigation-dock"
        data-hidden={isDockHidden ? 'true' : 'false'}
        inert={modalProtected}
        onPointerEnter={revealDock}
        onPointerMove={trackDockReflection}
        onPointerLeave={scheduleDismiss}
        onPointerDownCapture={() => setDockHasKeyboardFocus(false)}
        onFocusCapture={event => {
          if (event.target.matches(':focus-visible')) {
            window.clearTimeout(hideTimerRef.current);
            setDockHasKeyboardFocus(true);
          }
        }}
        onBlurCapture={event => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDockHasKeyboardFocus(false);
          if (dockHasKeyboardFocus && dockHoverCapable && !event.currentTarget.matches(':hover')) {
            dismissDock();
          }
        }}
        className={`fixed bottom-3.5 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center max-w-[calc(100vw-1.25rem)] transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none ${
          isDockHidden
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* CÁPSULA ÚNICA LIQUID GLASS COM MORPH CONTÍNUO (Opção B: Clique abre, deslizar troca suave) */}
        <AnimatePresence>
          {activeGroupId && activeGroupData && (
            <motion.div
              key="persistent-liquid-glass-tray"
              layout
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{
                opacity: { duration: 0.16, ease: 'easeOut' },
                y: { type: 'spring', stiffness: 460, damping: 32 },
                scale: { type: 'spring', stiffness: 460, damping: 32 },
                layout: { type: 'spring', stiffness: 440, damping: 34 }
              }}
              className="pb-3 w-[min(460px,calc(100vw-1.5rem))]"
            >
              {/* Ponte invisível (pb-3 acima) conecta a bandeja direto aos ícones sem vão morto */}
              <div
                className="w-full rounded-3xl p-4 border backdrop-blur-[32px] saturate-[190%] max-h-[min(68dvh,34rem)] overflow-y-auto overscroll-contain"
                style={glassSurfaceStyle}
              >
                <AnimatePresence mode="popLayout" initial={false} custom={slideDir}>
                  <motion.div
                    key={activeGroupData.id}
                    custom={slideDir}
                    variants={trayContentVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: palette.primaryHex,
                            boxShadow: `0 0 8px ${palette.primaryHex}`
                          }}
                        />
                        <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white">
                          {activeGroupData.label}
                        </h3>
                      </div>
                      <button
                        onClick={() => setActiveGroupId(null)}
                        className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                        aria-label="Fechar menu"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {activeGroupData.items.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {activeGroupData.items.map((item: any) => {
                          const active = isPathMatch(item.path);
                          const pinned = pinnedItems.includes(item.path);
                          const badge = getBadgeForPath(item.path);
                          const iconName = item.icon?.displayName || item.icon?.name || 'Target';

                          return (
                            <div
                              key={item.path}
                              className={`group/item flex items-center justify-between rounded-2xl px-3 py-2.5 transition-all border ${
                                active
                                  ? 'bg-primary-500/15 border-primary-500/40 text-white'
                                  : 'bg-white/[0.04] hover:bg-white/[0.10] border-white/[0.07] text-gray-300 hover:text-white'
                              }`}
                            >
                              <Link
                                to={item.path}
                                target={item.newTab ? '_blank' : undefined}
                                rel={item.newTab ? 'noopener noreferrer' : undefined}
                                onClick={event => {
                                  setActiveGroupId(null);
                                  if (!item.newTab || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                  event.preventDefault();
                                  window.open(new URL(item.path, window.location.origin).toString(), '_blank', 'noopener,noreferrer');
                                }}
                                className="flex items-center gap-2.5 flex-1 min-w-0"
                              >
                                <PremiumIcon
                                  iconName={iconName}
                                  size={18}
                                  className={
                                    active
                                      ? 'text-primary-400 shrink-0'
                                      : 'text-gray-400 group-hover/item:text-primary-400 shrink-0'
                                  }
                                />
                                <span className="text-xs font-semibold truncate">
                                  {item.label}
                                </span>
                              </Link>

                              <div className="flex items-center gap-1.5 shrink-0 ml-1">
                                {badge > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-primary-500 text-white text-[10px] font-black">
                                    {badge}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    togglePinItem(item.path);
                                  }}
                                  className={`p-1 rounded-lg transition cursor-pointer ${
                                    pinned
                                      ? 'text-amber-400 opacity-100'
                                      : 'text-gray-500 opacity-70 focus-visible:opacity-100 group-hover/item:opacity-100 hover:text-amber-300'
                                  }`}
                                  title={pinned ? 'Remover favorito' : 'Fixar nos favoritos'}
                                >
                                  <Star size={12} className={pinned ? 'fill-amber-400' : ''} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-5 text-center text-xs text-gray-400">
                        Marque a estrela de um módulo para fixá-lo aqui.
                      </div>
                    )}
                    {activeGroupId === 'favorites' && recentItems.length > 0 && (
                      <nav aria-label="Módulos recentes" className="mt-3 space-y-2 border-t border-white/10 pt-3">
                        <h4 className="text-xs font-semibold text-text-muted">Usados recentemente</h4>
                        <div className="grid grid-cols-2 gap-1">
                          {recentItems.map(item => (
                            <Link key={item.path} to={item.path} onClick={() => setActiveGroupId(null)}
                              className="flex min-w-0 items-center gap-2 rounded-xl p-2 text-xs hover:bg-white/10">
                              <item.icon size={15} className="shrink-0 text-primary-400" />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          ))}
                        </div>
                      </nav>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <DockProfileMenu
          profileMenuOpen={profileMenuOpen}
          glassSurfaceStyle={glassSurfaceStyle}
          userProfile={userProfile}
          user={user}
          setProfileMenuOpen={setProfileMenuOpen}
          navigate={navigate}
          hasPermission={hasPermission}
        />

        {/* LEGENDA MACOS DISCRETA QUANDO FECHADO (Só aparece no hover sem abrir caixas!) */}
        <AnimatePresence>
          {!activeGroupId && !profileMenuOpen && hoveredLabel && (
            <motion.div
              key="macos-hover-pill"
              initial={{ opacity: 0, y: 4, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 3, scale: 0.96 }}
              transition={{ duration: 0.12, ease: 'easeOut' }}
              className="mb-2.5 px-3 py-1 rounded-full border backdrop-blur-2xl text-[11px] font-semibold text-white tracking-wide pointer-events-none shadow-lg"
              style={glassSurfaceStyle}
            >
              {hoveredLabel}
            </motion.div>
          )}
        </AnimatePresence>

        {/* BARRA ÚNICA LIQUID GLASS DOCK */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-[26px] border backdrop-blur-[32px] saturate-[195%] flex-wrap justify-center max-w-full transition-[box-shadow,border-color] duration-200 motion-reduce:transition-none"
          data-hub-dock-bar="" role="group" aria-label="Atalhos do Hub" style={dockBarStyle}
        >
          {/* Favoritos */}
          <motion.button
            type="button"
            animate={getScaleForIdx(0)}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onMouseEnter={() => {
              setHoveredIdx(0);
              setHoveredLabel('Favoritos');
              if (activeGroupId) {
                switchToGroup('favorites', 0);
              }
            }}
            onClick={() => toggleGroupClick('favorites', 0)}
            className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-colors cursor-pointer shrink-0 border shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-md ${
              activeGroupId === 'favorites'
                ? 'bg-amber-400/20 border-amber-300/45 text-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.14)]'
                : 'bg-white/[0.06] hover:bg-white/[0.14] border-white/10 text-gray-300 hover:text-amber-300'
            }`}
            aria-label="Favoritos"
          >
            <PremiumIcon
              iconName="Star"
              size={20}
              className={pinnedNavItems.length > 0 ? 'text-amber-400' : ''}
            />
            {pinnedNavItems.length > 0 && (
              <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
          </motion.button>

          <div className="w-px h-6 bg-white/15 mx-0.5 shrink-0" />

          <button className="rounded-2xl border border-primary-400/30 bg-primary-500/10 text-primary-400" data-dock-directory="" type="button" aria-label="Abrir diretório do Hub" title="Explorar o Hub" onClick={()=>{
            setActiveGroupId(null);
            setProfileMenuOpen(false);
            window.dispatchEvent(new Event('hub:explore'));
          }}><Compass size={21}/></button>
          {visibleGroups.map((group, idx) => {
            const dockIdx = idx + 1;
            const active = isGroupActive(group.items);
            const isOpen = activeGroupId === group.id;
            const iconName = group.icon.displayName || group.icon.name || 'Globe';

            return (
              <motion.button
                key={group.id} data-dock-group=""
                type="button"
                animate={getScaleForIdx(dockIdx)}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                onMouseEnter={() => {
                  setHoveredIdx(dockIdx);
                  setHoveredLabel(group.label);
                  // Opção B: Só troca automaticamente no hover quando a bandeja já foi aberta por clique!
                  if (activeGroupId) {
                    switchToGroup(group.id, dockIdx);
                  }
                }}
                onClick={() => {
                  if (group.items.length === 1) {
                    const item = group.items[0];
                    if (item.newTab) window.open(new URL(item.path, window.location.origin).toString(), '_blank', 'noopener,noreferrer');
                    else navigate(item.path);
                    setActiveGroupId(null);
                  } else {
                    toggleGroupClick(group.id, dockIdx);
                  }
                }}
                className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-colors cursor-pointer shrink-0 border shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-md ${
                  active || isOpen
                    ? 'bg-primary-500/20 border-primary-500/45 text-primary-300'
                    : 'bg-white/[0.06] hover:bg-white/[0.14] border-white/10 text-gray-300 hover:text-white'
                }`}
                style={
                  active || isOpen
                    ? {
                        boxShadow: `0 0 16px rgba(${palette.rgb}, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.25)`
                      }
                    : undefined
                }
                aria-label={group.label}
              >
                <PremiumIcon
                  iconName={iconName}
                  size={21}
                  className={active || isOpen ? 'text-primary-400' : 'text-gray-300'}
                />

                {active && (
                  <span
                    className="absolute -bottom-1 w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: palette.primaryHex,
                      boxShadow: `0 0 6px ${palette.primaryHex}`
                    }}
                  />
                )}

                {group.totalBadges > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary-500 text-white text-[9px] font-black flex items-center justify-center border border-slate-950">
                    {group.totalBadges}
                  </span>
                )}
              </motion.button>
            );
          })}

          <div className="w-px h-6 bg-white/15 mx-0.5 shrink-0" />

          {/* Busca Rápida Ctrl+K */}
          <motion.button
            type="button"
            animate={getScaleForIdx(visibleGroups.length + 1)}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onMouseEnter={() => {
              setHoveredIdx(visibleGroups.length + 1);
              setHoveredLabel('Busca Rápida (Ctrl + K)');
            }}
            onClick={() => {
              setActiveGroupId(null);
              setProfileMenuOpen(false);
              window.dispatchEvent(new CustomEvent('hub:open-command-palette'));
            }}
            className="relative w-11 h-11 rounded-2xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-gray-300 hover:text-primary-400 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-md"
            aria-label="Busca Rápida"
          >
            <Search size={18} />
          </motion.button>

          {/* Focus Station (Rádio Integrada na Dock!) */}
          <motion.button
            type="button"
            data-dock-audio="true"
            animate={getScaleForIdx(visibleGroups.length + 3)}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onMouseEnter={() => {
              setHoveredIdx(visibleGroups.length + 3);
              setHoveredLabel('Focus Station (Áudio)');
            }}
            onClick={() => {
              setActiveGroupId(null);
              setProfileMenuOpen(false);
              toggleMinimize();
            }}
            className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-colors cursor-pointer shrink-0 border shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-md ${
              isPlaying || !isMinimized
                ? 'bg-emerald-400/20 border-emerald-300/45 text-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.16)]'
                : 'bg-white/[0.06] hover:bg-white/[0.14] border-white/10 text-gray-300 hover:text-white'
            }`}
            aria-label="Hub Focus Station"
          >
            <Headphones size={18} />
            {isPlaying && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
            )}
          </motion.button>

          {/* Protege a tela com confirmação da conta atualmente conectada */}
          <motion.button
            type="button"
            animate={getScaleForIdx(visibleGroups.length + 2)}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onMouseEnter={() => {
              setHoveredIdx(visibleGroups.length + 2);
              setHoveredLabel('Modo privacidade');
            }}
            onClick={() => {
              setActiveGroupId(null);
              setProfileMenuOpen(false);
              window.dispatchEvent(new CustomEvent('hub:privacy-mode:request-toggle'));
            }}
            className="relative w-11 h-11 rounded-2xl bg-white/[0.06] hover:bg-teal-300/15 border border-white/10 text-gray-300 hover:text-teal-100 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.14)] backdrop-blur-md"
            aria-label="Ativar ou desativar modo privacidade"
            title="Modo privacidade"
          >
            <EyeOff size={18}/>
          </motion.button>

          {/* Avatar do Fundador */}
          <motion.button type="button" aria-expanded={profileMenuOpen} aria-label="Perfil e configurações"
            data-dock-profile-trigger="true"
            animate={getScaleForIdx(visibleGroups.length + 4)}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onMouseEnter={() => {
              setHoveredIdx(visibleGroups.length + 4);
              setHoveredLabel('Perfil & Configurações');
            }}
            onClick={() => {
              setActiveGroupId(null);
              setProfileMenuOpen(prev => !prev);
            }}
            className="relative cursor-pointer shrink-0 pl-0.5"
          >
            <>
              <div className="w-10 h-10 rounded-2xl bg-primary-500 flex items-center justify-center text-white font-black text-xs overflow-hidden border border-white/25 shadow-md">
                {isValidPhotoURL(userProfile?.photoURL) ? (
                  <img
                    src={getCleanPhotoURL(userProfile!.photoURL)}
                    alt={userProfile?.displayName || 'Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (userProfile?.displayName || user?.displayName || 'J')[0].toUpperCase()
                )}
              </div>
            </>
          </motion.button>
        </div>
      </div>
    </>
  );
}

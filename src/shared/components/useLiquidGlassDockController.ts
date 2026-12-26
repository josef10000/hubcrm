import {useOrgQueryScope} from '@/hooks/queries/useOrgQueryScope';
import {useDockOrder} from '@/contexts/useDockOrder';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@auth';
import { useUI } from '@/contexts/UIContext';
import { useCRM } from '@crm';
import { usePermissions } from '@auth';
import { useGlobalChatAlerts } from '@/hooks/useGlobalChatAlerts';
import { useRadioStore } from '@/store/useRadioStore';
import { getThemePalette } from '@shared/utils/themePalette';
import { navGroups } from '@/constants/navigation';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { toast } from 'sonner';

export function useLiquidGlassDockController() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userProfile, unreadAlertsCount = 0 } = useAuth();
  const { pinnedItems, togglePinItem, themeColor, style, workspaceKey } = useUI();
  const { supportRequests = [] } = useCRM();
  const { hasPermission } = usePermissions();
  const { isOwner } = useOrgQueryScope();
  const { totalUnread: chatUnreadCount } = useGlobalChatAlerts();
  const { isPlaying, isMinimized, toggleMinimize } = useRadioStore();

  const palette = getThemePalette(themeColor);

  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [activeTrayIdx, setActiveTrayIdx] = useState<number>(0);
  const [slideDir, setSlideDir] = useState<number>(1);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [dockHoverCapable, setDockHoverCapable] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const [dockRevealed, setDockRevealed] = useState(false);
  const [dockHasKeyboardFocus, setDockHasKeyboardFocus] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [modalProtected, setModalProtected] = useState(false);

  const dockContainerRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const sync = () => setModalProtected(Boolean(document.querySelector(
      'dialog[open], [aria-modal="true"], [data-dock-suppress="true"]',
    )));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['open', 'aria-modal', 'data-dock-suppress'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (modalProtected) dismissDock();
  }, [modalProtected]);

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setDockHoverCapable(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!dockHoverCapable) return;
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const overComposer = event.target instanceof Element && Boolean(event.target.closest('[data-chat-composer]'));
      if (overComposer || composerFocused || modalProtected) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = undefined;
        dismissDock();
        return;
      }
      const distanceFromBottom = window.innerHeight - event.clientY;
      const hint = distanceFromBottom <= 10 && document.querySelector('[data-dock-hint]')?.getBoundingClientRect();
      const nearCenter = distanceFromBottom <= 10 && (hint ? event.clientX >= hint.left && event.clientX <= hint.right : Math.abs(event.clientX - window.innerWidth / 2) <= 192);
      if (distanceFromBottom <= 10 && nearCenter) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = undefined;
        setDockRevealed(true);
      } else if (distanceFromBottom > 132 && !dockContainerRef.current?.matches(':hover')) {
        scheduleDismiss();
      }
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [dockHoverCapable, dockHasKeyboardFocus, composerFocused, modalProtected]);

  useEffect(() => {
    const insideComposer = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest('[data-chat-composer]'));
    const onFocusIn = (event: FocusEvent) => {
      const focused = insideComposer(event.target);
      setComposerFocused(focused);
      if (focused) dismissDock();
    };
    const onFocusOut = (event: FocusEvent) => setComposerFocused(insideComposer(event.relatedTarget));
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useEffect(() => {
    setComposerFocused(Boolean(document.activeElement?.closest('[data-chat-composer]')));
    dismissDock();
  }, [location.pathname]);

  function dismissDock() {
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = undefined;
    setActiveGroupId(null);
    setProfileMenuOpen(false);
    setHoveredIdx(null);
    setHoveredLabel(null);
    setDockRevealed(false);
  }

  function revealDock(event: React.PointerEvent) {
    if (!dockHoverCapable || event.pointerType === 'touch' || composerFocused || modalProtected) return;
    window.clearTimeout(hideTimerRef.current);
    setDockRevealed(true);
  }

  function scheduleDismiss(event?: React.PointerEvent) {
    if (!dockHoverCapable || event?.pointerType === 'touch' || dockHasKeyboardFocus) return;
    if (hideTimerRef.current !== undefined) return;
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = undefined;
      if (!dockContainerRef.current?.matches(':hover')) dismissDock();
    }, 180);
  }

  function trackDockReflection(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));
    event.currentTarget.style.setProperty('--dock-glass-x', `${x}%`);
    event.currentTarget.style.setProperty('--dock-glass-y', `${y}%`);
  }

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (dockContainerRef.current?.contains(event.target as Node)) return;
      setDockHasKeyboardFocus(false);
      dismissDock();
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissDock();
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const openSupportCount = useMemo(
    () =>
      (supportRequests || []).filter(
        (r: any) => r.status === 'aberto' || r.status === 'em_analise'
      ).length,
    [supportRequests]
  );

  const getBadgeForPath = (path: string): number => {
    if (path === '/support') return openSupportCount;
    if (path === '/chat') return chatUnreadCount || 0;
    if (path === '/notifications') return unreadAlertsCount || 0;
    return 0;
  };

  const {order}=useDockOrder(workspaceKey);
  const visibleGroups = useMemo(() => {
    const ids=order.split(','); return navGroups.filter(group => group.id !== "media" || isOwner).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
      .map(group => {
        const allowedItems = group.items.filter(
          (item: any) => item.path === "/operations" ? isOwner : !item.permission || hasPermission(item.permission)
        );
        const totalBadges = allowedItems.reduce(
          (acc, item) => acc + getBadgeForPath(item.path),
          0
        );
        return { ...group, items: allowedItems, totalBadges };
      })
      .filter(group => group.items.length > 0);
  }, [order, isOwner, hasPermission, openSupportCount, chatUnreadCount, unreadAlertsCount]);

  const allAllowedItems = useMemo(
    () => visibleGroups.flatMap(g => g.items),
    [visibleGroups]
  );

  const pinnedNavItems = useMemo(
    () => allAllowedItems.filter(item => pinnedItems.includes(item.path)),
    [allAllowedItems, pinnedItems]
  );

  const recentsKey = workspaceKey + ':recent-apps';
  const [recent, setRecent] = useState<{ key: string; paths: string[] }>();
  useEffect(() => {
    const path = location.pathname;
    let paths: string[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(recentsKey) || '[]');
      if (Array.isArray(raw)) paths = raw.filter(value => typeof value === 'string');
    } catch { /* Corrupt device preferences. */ }
    if (navGroups.some(group => group.items.some(item => item.path === path))) paths.unshift(path);
    paths = [...new Set(paths)].slice(0, 8);
    setRecent({ key: recentsKey, paths });
    try { localStorage.setItem(recentsKey, JSON.stringify(paths)); } catch { /* Optional persistence. */ }
  }, [recentsKey, location.pathname]);
  const recentItems = recent?.key === recentsKey ? recent.paths.flatMap(path =>
    path === location.pathname || pinnedItems.includes(path) ? [] : allAllowedItems.filter(item => item.path === path)
  ).slice(0, 4) : [];

  const activeGroupData = useMemo(() => {
    if (activeGroupId === 'favorites') {
      return {
        id: 'favorites',
        label: 'Atalhos Favoritos',
        items: pinnedNavItems
      };
    }
    return visibleGroups.find(g => g.id === activeGroupId) || null;
  }, [activeGroupId, visibleGroups, pinnedNavItems]);

  const isPathMatch = (itemPath: string) => {
    const cleanPath = itemPath.split('?')[0];
    if (cleanPath === '/') return location.pathname === '/';
    return location.pathname === cleanPath || location.pathname.startsWith(cleanPath + '/');
  };

  const isGroupActive = (items: any[]) => items.some(item => isPathMatch(item.path));

  // Transição direcional suave entre pilares (quando a bandeja já está aberta)
  const switchToGroup = (nextGroupId: string, nextIdx: number) => {
    if (nextGroupId === activeGroupId) return;
    setSlideDir(nextIdx >= activeTrayIdx ? 1 : -1);
    setActiveTrayIdx(nextIdx);
    setActiveGroupId(nextGroupId);
  };

  const toggleGroupClick = (groupId: string, dockIdx: number) => {
    setProfileMenuOpen(false);
    if (activeGroupId === groupId) {
      setActiveGroupId(null);
    } else {
      setSlideDir(dockIdx >= activeTrayIdx ? 1 : -1);
      setActiveTrayIdx(dockIdx);
      setActiveGroupId(groupId);
    }
  };

  const getScaleForIdx = (idx: number) => {
    if (!dockHoverCapable || style.motion === 'off' || style.magnify === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || hoveredIdx === null) return { scale: 1, y: 0 };
    const dist = Math.abs(hoveredIdx - idx);
    if (style.motion === 'soft' || style.magnify === 'soft') return dist === 0 ? { scale: 1.08, y: -3 } : { scale: 1, y: 0 };
    if (dist === 0) return { scale: 1.18, y: -7 };
    if (dist === 1) return { scale: 1.07, y: -3 };
    return { scale: 1, y: 0 };
  };

  const isDockHidden = modalProtected || composerFocused || (dockHoverCapable && !dockRevealed && !dockHasKeyboardFocus);

  // Estilo Liquid Glass adaptativo para temas escuros e claros (ex: Branco Elite)
  const glassSurfaceStyle: React.CSSProperties = palette.isLight
    ? {
        background: `radial-gradient(120px circle at var(--dock-glass-x, 50%) var(--dock-glass-y, 0%), rgba(255, 255, 255, 0.20), transparent 78%), linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.18) 24%, transparent 62%), linear-gradient(145deg, rgba(255, 255, 255, 0.89) 0%, rgba(241, 245, 249, 0.82) 100%)`,
        boxShadow:
          '0 20px 50px rgba(15, 23, 42, 0.16), 0 3px 18px rgba(255, 255, 255, 0.16), inset 0 1px 0.75px rgba(255, 255, 255, 0.98), inset 0 -1px 1px rgba(15, 23, 42, 0.08)',
        borderColor: 'rgba(255, 255, 255, 0.72)',
        backdropFilter: 'blur(32px) saturate(185%)',
        WebkitBackdropFilter: 'blur(32px) saturate(185%)'
      }
    : {
        background: `radial-gradient(120px circle at var(--dock-glass-x, 50%) var(--dock-glass-y, 0%), rgba(255, 255, 255, 0.075), transparent 78%), linear-gradient(180deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.03) 24%, transparent 62%), linear-gradient(145deg, rgba(16, 23, 38, 0.78) 0%, rgba(8, 12, 24, 0.76) 58%, rgba(${palette.rgb}, 0.10) 100%)`,
        boxShadow: `0 24px 60px rgba(0, 0, 0, 0.72), 0 2px 18px rgba(0, 0, 0, 0.24), inset 0 1px 0.75px rgba(255, 255, 255, 0.38), inset 0 -1px 1px rgba(${palette.rgb}, 0.24)`,
        borderColor: 'rgba(255, 255, 255, 0.22)',
        backdropFilter: 'blur(34px) saturate(195%)',
        WebkitBackdropFilter: 'blur(34px) saturate(195%)'
      };

  const dockBarStyle: React.CSSProperties = palette.isLight
    ? {
        background: `radial-gradient(105px circle at var(--dock-glass-x, 50%) var(--dock-glass-y, 0%), rgba(255, 255, 255, 0.20), transparent 78%), linear-gradient(180deg, rgba(255, 255, 255, 0.76) 0%, rgba(255, 255, 255, 0.16) 26%, transparent 70%), linear-gradient(135deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 250, 252, 0.78) 100%)`,
        boxShadow:
          '0 18px 44px rgba(15, 23, 42, 0.14), 0 3px 16px rgba(255, 255, 255, 0.22), inset 0 1px 0.75px rgba(255, 255, 255, 0.98), inset 0 -1px 1px rgba(15, 23, 42, 0.07)',
        borderColor: 'rgba(255, 255, 255, 0.74)',
        backdropFilter: 'blur(30px) saturate(190%)',
        WebkitBackdropFilter: 'blur(30px) saturate(190%)'
      }
    : {
        background: `radial-gradient(105px circle at var(--dock-glass-x, 50%) var(--dock-glass-y, 0%), rgba(255, 255, 255, 0.075), transparent 78%), linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 26%, transparent 70%), linear-gradient(135deg, rgba(255, 255, 255, 0.10) 0%, rgba(12, 18, 32, 0.68) 50%, rgba(${palette.rgb}, 0.10) 100%)`,
        boxShadow: `0 20px 50px rgba(0, 0, 0, 0.68), 0 2px 16px rgba(0, 0, 0, 0.22), inset 0 1px 0.75px rgba(255, 255, 255, 0.40), inset 0 -1px 1px rgba(${palette.rgb}, 0.24)`,
        borderColor: 'rgba(255, 255, 255, 0.24)',
        backdropFilter: 'blur(32px) saturate(200%)',
        WebkitBackdropFilter: 'blur(32px) saturate(200%)'
      };

  return {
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
  };
}

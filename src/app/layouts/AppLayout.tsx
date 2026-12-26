import {useRouteMetrics30} from './useRouteMetrics30'
import {ContextProvider} from '../work26/ContextPanel';
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import LiquidGlassDock from '@shared/components/LiquidGlassDock';
import { Header } from './Header';
import { useRadioStore } from '@/store/useRadioStore';
import { useUI } from '@/contexts/UIContext';
import { WorkspaceNavigation } from './WorkspaceNavigation';

const RadioPlayer = lazy(() => import('@shared/components/RadioPlayer/RadioPlayer'));

function FocusStation() {
  const isMinimized = useRadioStore(state => state.isMinimized);
  const isPlaying = useRadioStore(state => state.isPlaying);
  const [opened, setOpened] = useState(false);
  const requested = !isMinimized || isPlaying;

  useEffect(() => {
    if (requested) setOpened(true);
  }, [requested]);

  return (opened || requested) && (
    <Suspense fallback={null}>
      <RadioPlayer />
    </Suspense>
  );
}

/**
 * AppLayout define a estrutura full-width de comando com Dock Liquid Glass inferior.
 */
export function AppLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  useRouteMetrics30(pathname);
  const navigate = useNavigate();
  const { focusMode, setFocusMode } = useUI();
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open], [role="dialog"], [data-hub-popup]')) setFocusMode(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [setFocusMode]);

  useEffect(() => {
    const area = document.querySelector<HTMLElement>('[data-hub-scroll-area]');
    if (!area || !area.animate || document.querySelector('[data-hub-motion="off"]') ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = area.animate([{opacity: .72}, {opacity: 1}], {duration: 145, easing: 'ease-out'});
    return () => animation.cancel();
  }, [pathname]);

  const isStandaloneChat =
    pathname === '/chat' && window.location.search.includes('standalone=true');
  const isDashboard = pathname === '/';
  const isChat = pathname === '/chat';

  return (
    <ContextProvider>
      <main className="flex-1 flex flex-col h-screen w-full overflow-hidden relative z-20">
        {!isStandaloneChat && !focusMode && <Header currentPath={pathname} navigate={navigate} />}
        {!isStandaloneChat && <WorkspaceNavigation focused={focusMode} onFocus={setFocusMode} />}

        <div
          data-hub-scroll-area
          onScroll={({currentTarget}) => {
            if (currentTarget.scrollTop > 70 || currentTarget.scrollTop < 20)
              currentTarget.parentElement?.classList.toggle('compact26',currentTarget.scrollTop > 70);
          }}
          className={`flex-1 min-h-0 ${isChat ? 'flex flex-col overflow-hidden' : 'overflow-auto custom-scrollbar'} ${
            !isStandaloneChat && !focusMode && !isDashboard && !isChat ? 'pb-24' : ''
          }`}
        >
          {children}
        </div>
      </main>

      {/* Dock Inferior Única Liquid Glass (Solopreneur + Squad IA) */}
      {!isStandaloneChat && !focusMode && <LiquidGlassDock />}

      {/* Reprodutor de Rádio e Focus Station Integrado à Dock */}
      <FocusStation />
    </ContextProvider>
  );
}

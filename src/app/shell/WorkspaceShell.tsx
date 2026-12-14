import React from 'react';
import { useAuth } from '@auth';
import ThemeEffects from '@shared/components/ThemeEffects';
import BirthdayCelebration from '@shared/components/BirthdayCelebration';
import { usePresence } from '@/hooks/usePresence';
import GlobalCallListener from '@/domains/chat/components/webrtc/GlobalCallListener';
import { CallOverlay } from '@/domains/chat/components/webrtc/CallOverlay';
import { CommandPalette } from '@shared/components/CommandPalette';

interface WorkspaceShellProps {
  children: React.ReactNode;
  isBirthday: boolean;
}

/**
 * WorkspaceShell gerencia a estética visual e "casca" do workspace.
 * Inclui wallpapers, efeitos de partículas, luzes de fundo e hooks de presença.
 */
export function WorkspaceShell({ children, isBirthday }: WorkspaceShellProps) {
  const { user, userProfile } = useAuth();
  const image = React.useSyncExternalStore(subscribeWallpaper, () => user && localStorage.getItem('hubcrm-wallpaper-'+user.uid));
  const wallpaper=image?.startsWith('data:image/jpeg;base64,') ? image : userProfile?.wallpaperUrl;

  return (

    <div className="hub-workspace flex h-screen font-sans overflow-hidden text-gray-900 dark:text-gray-100 relative">
      {/* Background Wallpaper Layer */}
      {wallpaper && (
        <div 
          className="hub-wallpaper absolute inset-0 z-0 bg-cover bg-center opacity-20 pointer-events-none mix-blend-overlay transition-all duration-1000"
          style={{ backgroundImage: `url(${JSON.stringify(wallpaper)})` }}
        />
      )}

      {/* Modern Glassmorphism Background Accents */}
      <div aria-hidden="true" className="hub-atmosphere absolute inset-0 pointer-events-none" />
      <ThemeEffects />
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] bg-primary-600/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen z-0 opacity-[var(--hub-lighting)]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-primary-600/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen z-0 opacity-[var(--hub-lighting)]"></div>
      <div className="absolute top-[40%] left-[60%] w-[30vw] h-[30vw] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none mix-blend-screen z-0 opacity-[var(--hub-lighting)]"></div>

      {/* Birthday Overlay */}
      {isBirthday && <BirthdayCelebration uid={user?.uid} />}

      {/* Application Content Area */}
      {children}

      <PresenceLifecycle />

      {/* WebRTC Call Handling Infrastructure */}
      <GlobalCallListener />
      <CallOverlay />

      {/* Global Shortcut Command Palette & Search */}
      <CommandPalette />
    </div>
  );
}

function subscribeWallpaper(refresh: () => void) {
  window.addEventListener('hub-wallpaper',refresh);
  return ()=>window.removeEventListener('hub-wallpaper',refresh);
}

function PresenceLifecycle() {
  usePresence(true);
  return null;
}

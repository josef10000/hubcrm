import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, type NavigateFunction } from 'react-router-dom';
import { User, Wallet, Settings, Shield, LogOut } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { toast } from 'sonner';
import { getCleanPhotoURL } from '@shared/utils/avatar';
import type { useAuth, usePermissions } from '@auth';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';

interface DockProfileMenuProps {
  profileMenuOpen: boolean;
  glassSurfaceStyle: React.CSSProperties;
  userProfile: ReturnType<typeof useAuth>['userProfile'];
  user: ReturnType<typeof useAuth>['user'];
  setProfileMenuOpen: (open: boolean) => void;
  navigate: NavigateFunction;
  hasPermission: ReturnType<typeof usePermissions>['hasPermission'];
}

const isValidPhotoURL = (url: unknown): url is string => typeof url === 'string' && url.trim() !== '' && url !== 'undefined' && url !== 'null' && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:'));

export function DockProfileMenu({ profileMenuOpen, glassSurfaceStyle, userProfile, user, setProfileMenuOpen, navigate, hasPermission }: DockProfileMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  useEffect(() => { triggerRef.current = document.querySelector('[data-dock-profile-trigger]'); }, []);
  useOutsideDismiss(profileMenuOpen, () => setProfileMenuOpen(false), menuRef, { additionalRefs: [triggerRef] });
  const signOutAccount = async () => {
    setProfileMenuOpen(false);
    try { await signOut(auth); navigate('/'); }
    catch { toast.error('Erro ao sair da conta.'); }
  };

  return (
        <AnimatePresence>
          {profileMenuOpen && (
            <motion.div
              ref={menuRef}
              data-hub-popup="true"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 440, damping: 32 }}
              className="pb-3 self-end"
            >
              <div
                className="w-60 rounded-3xl p-3.5 border backdrop-blur-[32px] saturate-[190%]"
                style={glassSurfaceStyle}
              >
                <div className="flex items-center gap-2.5 pb-2.5 mb-2 border-b border-white/10">
                  <div className="w-9 h-9 rounded-full bg-primary-500 flex items-center justify-center text-white font-black text-xs overflow-hidden shrink-0">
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
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-xs font-bold text-white truncate">
                      {userProfile?.displayName || 'José'}
                    </p>
                    <p className="text-[10px] text-primary-400 font-medium truncate">
                      Hub Central • Comando Solo
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer text-left"
                  >
                    <User size={14} className="text-primary-400" />
                    <span>Meu Perfil</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/personal-finance');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer text-left"
                  >
                    <Wallet size={14} className="text-primary-400" />
                    <span>Finanças Pessoais</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer text-left"
                  >
                    <Settings size={14} className="text-gray-400" />
                    <span>Configurações & Tema</span>
                  </button>

                  {hasPermission('MANAGE_SETTINGS') && (
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/admin');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer text-left"
                    >
                      <Shield size={14} className="text-primary-400" />
                      <span>Configurações da Operação</span>
                    </button>
                  )}

                  <div className="h-px bg-white/10 my-1" />

                  <button
                    onClick={() => void signOutAccount()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer text-left"
                  >
                    <LogOut size={14} />
                    <span>Sair da Conta</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

  );
}

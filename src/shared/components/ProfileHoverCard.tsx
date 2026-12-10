import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Coffee, Shield, Globe, Users, Circle, Calendar } from 'lucide-react';
import { useCRM } from '@crm';
import { useAuth } from '@auth';
import { getCleanPhotoURL } from '@shared/utils/avatar';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';

interface ProfileHoverCardProps {
  userId: string;
  orgId: string;
  children: React.ReactNode;
  disabled?: boolean;
}

// Auxiliar local para validar URLs de imagem
const isValidPhotoURL = (url: any) => {
  return url && 
         typeof url === 'string' && 
         url.trim() !== '' && 
         url !== 'undefined' && 
         url !== 'null' && 
         (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:'));
};

export default function ProfileHoverCard({ userId, orgId, children, disabled = false }: ProfileHoverCardProps) {
  const { teamProfiles = [], orgRoles = [] } = useCRM();
  const { user, userProfile: currentUserProfile } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  
  const triggerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dismissHoverCard = useCallback(() => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsVisible(false);
  }, []);
  useOutsideDismiss(isVisible, dismissHoverCard, triggerRef, { additionalRefs: [cardRef] });

  // Busca perfil e cargo do colaborador correspondente
  const rawProfile = userId === currentUserProfile?.uid 
    ? currentUserProfile 
    : (teamProfiles || []).find((p: any) => p.uid === userId);

  // Fallback seguro com dados da conta Firebase autenticada se for o próprio usuário
  const profile = rawProfile 
    ? {
        ...rawProfile,
        displayName: rawProfile.displayName || (userId === user?.uid ? user.displayName : '') || 'Colaborador',
        photoURL: rawProfile.photoURL || (userId === user?.uid ? user.photoURL : '') || '',
      }
    : null;

  const getRoleName = (prof: any) => {
    if (!prof) return 'Colaborador';
    const rId = prof.roleId;
    const rVal = prof.role;
    
    // 1. Tenta encontrar nas roles da organização por id ou nome
    if (orgRoles && orgRoles.length > 0) {
      const found = orgRoles.find((r: any) => 
        r.id === rId || 
        (typeof rVal === 'string' && r.id === rVal) || 
        (typeof rVal === 'object' && rVal && r.id === rVal.id)
      );
      if (found && found.name) return found.name;
    }
    
    // 2. Fallback para a role do perfil
    if (typeof rVal === 'string') return rVal;
    if (typeof rVal === 'object' && rVal) return rVal.name || rVal.id || 'Colaborador';
    
    return 'Colaborador';
  };

  const roleName = getRoleName(profile);

  // Fecha o hover card imediatamente quando disabled muda para true
  useEffect(() => {
    if (disabled && isVisible) {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      setIsVisible(false);
    }
  }, [disabled]);

  // Gerenciamento de eventos de Hover com Debounce de 250ms
  const handleMouseEnter = (e: React.MouseEvent) => {
    if (disabled) return; // Não abre hover quando desabilitado
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    const rect = e.currentTarget.getBoundingClientRect();
    let leftCoords = rect.right + 12; // 12px à direita do avatar
    let topCoords = rect.top;

    // Se bater na extremidade direita da tela, abre à esquerda
    if (leftCoords + 288 > window.innerWidth) {
      leftCoords = rect.left - 288 - 12;
    }

    // Se bater na extremidade inferior da tela, joga para cima
    if (topCoords + 320 > window.innerHeight) {
      topCoords = window.innerHeight - 320 - 12;
    }

    hoverTimeoutRef.current = setTimeout(() => {
      setCoords({ top: topCoords, left: leftCoords });
      setIsVisible(true);
    }, 250);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsVisible(false);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  // Cores de status reativas
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-emerald-500';
      case 'away': return 'bg-amber-500';
      case 'lunch': return 'bg-rose-500';
      case 'meeting': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  // Ícones de status reativos
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online': return <Globe size={12} className="text-emerald-400" />;
      case 'away': return <Clock size={12} className="text-amber-400" />;
      case 'lunch': return <Coffee size={12} className="text-rose-400" />;
      case 'meeting': return <Users size={12} className="text-blue-400" />;
      default: return <Circle size={12} className="text-gray-400" />;
    }
  };

  // Tradução do Status
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'online': return 'Online';
      case 'away': return 'Ausente';
      case 'lunch': return 'Almoço';
      case 'meeting': return 'Em Reunião';
      default: return 'Offline';
    }
  };

  return (
    <>
      <div 
        ref={triggerRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="inline-block"
      >
        {children}
      </div>

      {isVisible && coords && createPortal(
        <AnimatePresence>
          <motion.div
            ref={cardRef}
            data-hub-popup="true"
            initial={{ opacity: 0, scale: 0.95, y: 5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 5 }}
            transition={{ duration: 0.15 }}
            style={{ 
              position: 'fixed', 
              top: coords.top, 
              left: coords.left, 
              zIndex: 9999 
            }}
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={handleMouseLeave}
            className="w-72 bg-[#05070a]/90 backdrop-blur-[35px] border border-white/10 rounded-3xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col gap-4 overflow-hidden pointer-events-auto"
          >
            {/* Grain Texture Overlay */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay bg-[url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E')]" />

            {/* Cabeçalho do Card com Gradiente de Status */}
            <div className="flex items-center gap-4 relative z-10">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-primary-400 flex items-center justify-center text-gray-900 font-bold shrink-0 overflow-hidden border border-white/15">
                  {profile && isValidPhotoURL(profile.photoURL) ? (
                    <img src={getCleanPhotoURL(profile.photoURL)} alt={profile.displayName || 'Avatar'} className="w-full h-full object-cover" />
                  ) : (
                    (profile?.displayName || 'U')[0].toUpperCase()
                  )}
                </div>
                <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#05070a] shadow-md ${
                  getStatusColor(profile?.presenceStatus || 'offline')
                }`} />
              </div>

              <div className="flex-1 min-w-0 text-left">
                <h4 className="text-sm font-bold text-white truncate leading-tight">{profile?.displayName || 'Colaborador'}</h4>
                <p className="text-[10px] text-primary-400 font-black uppercase tracking-widest mt-0.5 truncate">{roleName}</p>
                <p className="text-[10px] text-gray-500 truncate mt-0.5">{profile?.email || ''}</p>
              </div>
            </div>

            <div className="w-full h-[1px] bg-white/10 relative z-10" />

            {/* Disponibilidade no chat */}
            <div className="space-y-3 relative z-10 text-left">
              {/* Presença */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Presença do Chat:</span>
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  {getStatusIcon(profile?.presenceStatus || 'offline')}
                  {getStatusLabel(profile?.presenceStatus || 'offline')}
                </span>
              </div>

            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

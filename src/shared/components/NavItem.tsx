import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useUI } from '@/contexts/UIContext';
import { PremiumIcon } from './Sidebar';

interface NavItemProps {
  icon: any; // Aceita o componente Lucide original para mapeamento
  label: string;
  path: string;
  newTab?: boolean;
  onClick?: () => void;
  badge?: number;
}

export default function NavItem({ icon: Icon, label, path, onClick, badge, newTab = false }: NavItemProps) {
  const location = useLocation();
  const { themeColor, pinnedItems, togglePinItem } = useUI();
  const isActive = location.pathname === path;
  const isPinned = pinnedItems.includes(path);

  return (
    <div className="group/item relative flex items-center gap-1">
      <Link
        to={path}
        target={newTab ? '_blank' : undefined}
        rel={newTab ? 'noopener noreferrer' : undefined}
        onClick={event => {
          onClick?.();
          if (!newTab || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          window.open(new URL(path, window.location.origin).toString(), '_blank', 'noopener,noreferrer');
        }}
        aria-current={isActive ? 'page' : undefined}
        className={`hub-motion-control flex-1 flex items-center justify-between px-4 py-2.5 rounded-xl ${
          themeColor === 'cyberpunk' ? 'glitch-hover' : ''
        } ${
          isActive
            ? 'bg-primary-500/10 text-primary-400 shadow-sm border border-primary-500/20'
            : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
        }`}
      >
        <div className="flex items-center space-x-3">
          <PremiumIcon 
            iconName={Icon?.displayName || Icon?.name || 'Target'} 
            size={18} 
            className={isActive ? 'text-primary-400' : 'text-gray-500 group-hover/item:text-gray-300'} 
          />
          <span className="text-sm font-medium tracking-wide">{label}</span>
        </div>
        {badge !== undefined && badge > 0 && (
          <span 
            className="bg-primary-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center"
            aria-label={`${badge} ${label === 'Meus Chamados' || label === 'Support' ? 'chamados pendentes' : 'itens pendentes'}`}
          >
            {badge}
          </span>
        )}
      </Link>
      
      {/* Botão de Pin (Favoritar) */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          togglePinItem(path);
        }}
        className={`hub-motion-control p-2 rounded-lg ${
          isPinned 
          ? 'text-amber-500 opacity-100' 
          : 'text-gray-600 opacity-0 group-hover/item:opacity-100 hover:text-amber-400 hover:bg-amber-500/10'
        }`}
        title={isPinned ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
      >
        <PremiumIcon 
          iconName="Star" 
          size={14} 
          className={isPinned ? 'text-amber-500' : ''} 
        />
      </button>
    </div>
  );
}

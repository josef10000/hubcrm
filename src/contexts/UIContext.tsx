import { useWorkspacePreferences } from './useWorkspacePreferences';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAppearance, useScheduledTheme } from './useAppearance';
import { SiteStatus } from '@/types';

export type CRMView = 'dashboard' | 'analytics' | 'support' | 'finance' | 'settings' | 'calendar' | 'marketing' | 'products' | 'monitoring' | 'map' | 'leads';

interface UIContextType extends ReturnType<typeof useAppearance>, ReturnType<typeof useWorkspacePreferences> {
  // Navigation
  view: CRMView;
  setView: (view: CRMView) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  activeNavGroup: string;
  setActiveNavGroup: (group: string) => void;

  // Modo Foco (esconde sidebar automaticamente)
  focusMode: boolean;
  setFocusMode: (focus: boolean) => void;

  // Busca Global Unificada
  globalSearch: string;
  setGlobalSearch: (term: string) => void;

  // Search & Filters
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterStatus: SiteStatus | 'Todos';
  setFilterStatus: (status: SiteStatus | 'Todos') => void;
  sortBy: 'recent' | 'alphabetical' | 'value';
  setSortBy: (sort: 'recent' | 'alphabetical' | 'value') => void;
  filterTagId: string;
  setFilterTagId: (tagId: string) => void;

  // Pagination
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  clientsPerPage: number;

  // Theme
  themeColor: string;
  setThemeColor: (color: string) => void;
  atmosphere: 'warm' | 'ocean' | 'aurora' | 'neutral';
  setAtmosphere: (value: UIContextType['atmosphere']) => void;
  glassLevel: 'subtle' | 'balanced' | 'defined';
  setGlassLevel: (value: UIContextType['glassLevel']) => void;
  density: 'comfortable' | 'compact' | 'spacious';
  densityChoice: UIContextType['density']|'auto';
  setDensity: (value: UIContextType['density']|'auto') => void;

  // Modals (Client)
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;

  // Screen Recorder (Loom Nativo)
  isRecorderOpen: boolean;
  setIsRecorderOpen: (open: boolean) => void;
  recorderDefaultChannelId: string | null;
  setRecorderDefaultChannelId: (channelId: string | null) => void;
}

const UIContext = createContext<UIContextType | null>(null);

export function useUI() {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
}

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<CRMView>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRecorderOpen, setIsRecorderOpen] = useState(false);
  const [recorderDefaultChannelId, setRecorderDefaultChannelId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('hubcrm-focus') === 'true');
  const [globalSearch, setGlobalSearch] = useState('');

  const [activeNavGroup, setActiveNavGroup] = useState(() => localStorage.getItem('hubcrm-active-group') || 'Comercial & Crescimento');
  const workspace = useWorkspacePreferences();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<SiteStatus | 'Todos'>('Todos');
  const [sortBy, setSortBy] = useState<'recent' | 'alphabetical' | 'value'>('recent');
  const [filterTagId, setFilterTagId] = useState('all');

  const [currentPage, setCurrentPage] = useState(1);
  const clientsPerPage = 9;
  
  const { style, setStyle } = useAppearance(workspace.profile==='general'?'hubcrm-style':workspace.workspaceKey+':style26');
  const [manualColor, setManualColor] = useState(() => localStorage.getItem('hubcrm-manual-color') || localStorage.getItem('hubcrm-theme') || 'orange');
  const themeColor = useScheduledTheme(style, manualColor);
  const setThemeColor = (color: string) => {
    localStorage.setItem('hubcrm-manual-color', color);
    setManualColor(color);
    setStyle(prev => ({ ...prev, schedule: 'manual' }));
  };
  const [atmosphere, setAtmosphere] = useState<UIContextType['atmosphere']>(() => {
    const saved = localStorage.getItem('hubcrm-atmosphere');
    return saved === 'ocean' || saved === 'aurora' || saved === 'neutral' ? saved : 'warm';
  });
  const [glassLevel, setGlassLevel] = useState<UIContextType['glassLevel']>(() => {
    const saved = localStorage.getItem('hubcrm-glass');
    return saved === 'subtle' || saved === 'defined' ? saved : 'balanced';
  });
  const densityKey=workspace.workspaceKey+':density26';
  type Density=UIContextType['densityChoice'];
  const [choice,storeChoice]=useState<{key:string;value:Density}>();
  const savedDensity=choice?.key===densityKey?choice.value:localStorage.getItem(densityKey)??localStorage.getItem('hubcrm-density');
  const densityChoice:Density=savedDensity==='compact'||savedDensity==='spacious'||savedDensity==='comfortable'?savedDensity:'auto';
  const [narrow,resize]=useState(()=>window.innerWidth<=760);
  useEffect(()=>{
    const media=window.matchMedia('(max-width:760px)');
    const update=()=>resize(media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);
  const density=densityChoice==='auto'?(narrow?'compact':'comfortable'):densityChoice;
  function setDensity(value:Density){
    storeChoice({key:densityKey,value});
    try{localStorage.setItem(densityKey,value)}catch{/* Session only */}
  }

  // Aplicar tema dinamicamente
  useEffect(() => {
    const root = document.documentElement;
    const themeClasses = Array.from(root.classList).filter(c => c.startsWith('theme-'));
    themeClasses.forEach(c => root.classList.remove(c));
    if (themeClasses.length && !themeClasses.includes('theme-' + themeColor)) {
      root.classList.add('switching-hub-theme');
      window.setTimeout(() => root.classList.remove('switching-hub-theme'), 340);
    }
    root.classList.add(`theme-${themeColor}`);
    root.classList.toggle('dark', themeColor !== 'branco-elite');
    localStorage.setItem('hubcrm-theme', themeColor);
  }, [themeColor]);

  useEffect(() => {
    const root = document.documentElement;
    const glass = {
      subtle: { elevated: '.30', glass: '.24', panel: '20%', line: '14%', lightElevated: '.62', lightGlass: '.43' },
      balanced: { elevated: '.42', glass: '.34', panel: '30%', line: '20%', lightElevated: '.76', lightGlass: '.54' },
      defined: { elevated: '.42', glass: '.34', panel: '30%', line: '25%', lightElevated: '.76', lightGlass: '.54' },
    }[glassLevel];
    root.dataset.hubAtmosphere = atmosphere;
    root.dataset.hubDensity = density;
    root.style.setProperty('--hub-elevated-alpha-dark', glass.elevated);
    root.style.setProperty('--hub-glass-alpha-dark', glass.glass);
    root.style.setProperty('--hub-panel-opacity', glass.panel);
    root.style.setProperty('--hub-panel-line-mix', glass.line);
    root.style.setProperty('--hub-light-elevated-alpha', glass.lightElevated);
    root.style.setProperty('--hub-light-glass-alpha', glass.lightGlass);
    root.style.setProperty('--hub-density-scale', density === 'compact' ? '.86' : density==='spacious'?'1.14':'1');
    localStorage.setItem('hubcrm-atmosphere', atmosphere);
    localStorage.setItem('hubcrm-glass', glassLevel);

  }, [atmosphere, glassLevel, density]);

  // Persistir Estados
  useEffect(() => {
    localStorage.setItem('hubcrm-focus', String(focusMode));
  }, [focusMode]);

  useEffect(() => {
    localStorage.setItem('hubcrm-active-group', activeNavGroup);
  }, [activeNavGroup]);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, sortBy, filterTagId]);

  const value: UIContextType = {
    view, setView,
    sidebarOpen, setSidebarOpen,
    activeNavGroup, setActiveNavGroup,
    ...workspace,
    focusMode, setFocusMode,
    globalSearch, setGlobalSearch,
    isModalOpen, setIsModalOpen,
    isRecorderOpen, setIsRecorderOpen,
    recorderDefaultChannelId, setRecorderDefaultChannelId,
    searchTerm, setSearchTerm,
    filterStatus, setFilterStatus,
    sortBy, setSortBy,
    filterTagId, setFilterTagId,
    currentPage, setCurrentPage, clientsPerPage,
    themeColor, setThemeColor, style, setStyle,
    atmosphere, setAtmosphere,
    glassLevel, setGlassLevel,
    density,densityChoice, setDensity,
  };

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

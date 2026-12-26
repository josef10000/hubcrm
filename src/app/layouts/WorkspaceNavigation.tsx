import {useOrgQueryScope} from '@/hooks/queries/useOrgQueryScope';
import {ContextButton,WorkspacePreferences} from '../work26/ContextPanel';
import {HubTools} from '../explore/Tools';
import {MonitorTools} from './MonitorTools';
import {DockSettings} from './DockSettings';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, Focus, PanelTop, Star, X } from 'lucide-react';
import { useUI } from '@/contexts/UIContext';
import { usePermissions } from '@auth';
import type { AppPermission } from '@/constants/permissions';
import { starterPaths, workspaceProfiles, type WorkspaceProfile } from '@/contexts/useWorkspacePreferences';
import { WorkspaceHistory } from './WorkspaceHistory';
import { destinations, readWorkspace, valid } from './workspaceSession';

function read(key: string, starters: string[]) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? readWorkspace(raw) : { ...readWorkspace(null), tabs: starters, favorites: starters, expanded: starters.length > 0 };
  } catch { return readWorkspace(null); }
}
function label(href: string) {
  const [path, query] = href.split('?');
  const title = destinations.find(item => item.path === path)?.label || 'Hub Central';
  const tab = new URLSearchParams(query).get('tab');
  return tab ? `${title} · ${tab}` : title;
}

/** Stores destinations only. Editing forms remain managed by each domain. */
export function WorkspaceNavigation({ focused, onFocus }: { focused: boolean; onFocus: (value: boolean) => void }) {
  const { workspaceKey: key } = useUI();
  const location = useLocation();
  const navigate = useNavigate();
  return <WorkspaceSession key={key} storageKey={key} pathname={location.pathname} search={location.search} navigate={navigate} focused={focused} onFocus={onFocus} />;
}

function WorkspaceSession({ storageKey, pathname, search, navigate, focused, onFocus }: { storageKey: string; pathname: string; search: string; navigate: (href: string) => void; focused: boolean; onFocus: (value: boolean) => void }) {
  const { profile, selectProfile } = useUI();
  const {isOwner}=useOrgQueryScope();
  const { hasPermission } = usePermissions();
  const [state, setState] = useState(() => read(storageKey, starterPaths[profile].filter(path => {
    const item = destinations.find(destination => destination.path === path);
    return item && (!('owner' in item)||!item.owner||isOwner) && (!('permission' in item) || !item.permission || hasPermission(item.permission as AppPermission));
  })));
  const [previous] = useState(() => state.last);
  // Only navigation filters are retained, never credentials or arbitrary query parameters.
  const params = new URLSearchParams(search);
  const retained = new URLSearchParams();
  for (const name of ['tab', 'view']) if (params.has(name)) retained.set(name, params.get(name)!);
  const href = `${pathname}${retained.size ? `?${retained}` : ''}`;
  useEffect(() => {
    if (!valid(href)) return;
    setState(current => ({ ...current, last: href, tabs: current.tabs.includes(href) ? current.tabs : [...current.tabs, href].slice(-12) }));
  }, [href]);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* local persistence is optional */ }
  }, [state, storageKey]);
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if (!e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || e.repeat || e.defaultPrevented || !/^[1-9]$/.test(e.key) || (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]')) || document.querySelector('[aria-modal=true],dialog[open]')) return;
      const path=state.favorites[Number(e.key)-1];
      if(path && valid(path)){e.preventDefault();navigate(path);}
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[navigate,state.favorites]);
  const toggleFavorite = (value: string) => setState(current => ({ ...current, favorites: current.favorites.includes(value) ? current.favorites.filter(item => item !== value) : [...current.favorites, value].slice(-12) }));
  const reorder = (index: number, direction: number) => setState(current => {
    const tabs = [...current.tabs];
    const target = index + direction;
    if (target < 0 || target >= tabs.length) return current;
    [tabs[index], tabs[target]] = [tabs[target], tabs[index]];
    return { ...current, tabs };
  });
  return <div className={focused ? 'contents' : 'shrink-0 border-b border-white/10 px-3 py-1 text-xs'} data-workspace-navigation={focused ? undefined : true}>
    <div className="flex min-w-0 flex-wrap items-center gap-0.5 sm:gap-2">
      <WorkspaceHistory visible={!focused} />
      {focused ? <button type="button" className="hub-panel fixed right-3 top-3 z-40 flex items-center gap-2 px-3 py-2 text-xs" onClick={() => onFocus(false)}><Focus size={14} />Sair do modo foco</button> : <>
      <HubTools/><ContextButton/>
      <button type="button" aria-label={profile === 'general' ? 'Atalhos' : workspaceProfiles[profile]} className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-white/5" aria-expanded={state.expanded} onClick={() => setState(current => ({ ...current, expanded: !current.expanded }))}><PanelTop size={14} /><span className="hidden md:inline">{profile === 'general' ? 'Atalhos' : workspaceProfiles[profile]}</span><span className="text-text-muted">{state.tabs.length}</span></button>
      <div className={state.expanded?"order-last flex w-full flex-wrap gap-1":"hidden min-w-0 flex-1 gap-1 lg:flex"}>{state.favorites.slice(0,state.expanded ? undefined : 3).map(value => <button key={value} type="button" className="max-w-48 min-w-0 truncate rounded-lg px-2 py-1.5 text-primary-400 hover:bg-white/5" onClick={() => navigate(value)} title={label(value)}>★ {label(value)}</button>)}</div>
      <button type="button" className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-white/5" onClick={() => onFocus(true)}><Focus size={14} />Foco</button></>}
    </div>
    <MonitorTools href={href} expanded={!focused && state.expanded}/>
    {!focused && state.expanded && <div className="max-h-[40dvh] space-y-2 overflow-y-auto overscroll-contain py-2">
      <div role="group" aria-label="Espaços de trabalho" className="flex flex-wrap gap-1">
        {(Object.keys(workspaceProfiles) as WorkspaceProfile[]).map(id =>
          <button key={id} type="button" aria-pressed={profile === id} onClick={() => selectProfile(id)}
            className="rounded-lg px-2.5 py-2 hover:bg-white/5 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400">
            {workspaceProfiles[id]}
          </button>)}
      </div>
      <p className="text-text-muted">Cada espaço guarda seus atalhos e favoritos da dock neste dispositivo. Alt + 1 a 9 abre os favoritos na ordem exibida.</p>
      <WorkspacePreferences/>
      <DockSettings scope={storageKey}/>
      {previous !== href && <button type="button" className="text-primary-400" onClick={() => navigate(previous)}>Retomar última tela · {label(previous)}</button>}
      <nav aria-label="Telas recentes" className="flex flex-wrap gap-2 pb-1">{state.tabs.map((value, index) => <div key={value} className={`flex max-w-full min-w-0 items-center rounded-xl border p-1 ${value === href ? 'border-primary-400/50 bg-white/5' : 'border-white/10'}`}>
        <button type="button" onClick={() => toggleFavorite(value)} aria-label={`${state.favorites.includes(value) ? 'Remover' : 'Adicionar'} favorito ${label(value)}`} aria-pressed={state.favorites.includes(value)} className="rounded-lg p-2 hover:bg-white/5"><Star size={12} fill={state.favorites.includes(value) ? 'currentColor' : 'none'} /></button>
        <button type="button" className="max-w-56 truncate px-2 py-1.5" aria-current={value === href ? 'page' : undefined} onClick={() => navigate(value)}>{label(value)}</button>
        <a href={value} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${label(value)} em outra guia`} title="Abrir em outra guia" className="rounded-lg p-2 text-primary-400 hover:bg-white/5"><ExternalLink size={13}/></a>
        <button type="button" disabled={index === 0} aria-label={`Mover ${label(value)} para a esquerda`} className="p-1 disabled:opacity-25" onClick={() => reorder(index, -1)}><ArrowLeft size={12}/></button>
        <button type="button" disabled={index === state.tabs.length - 1} aria-label={`Mover ${label(value)} para a direita`} className="p-1 disabled:opacity-25" onClick={() => reorder(index, 1)}><ArrowRight size={12}/></button>
        <button type="button" className="rounded-lg p-2 hover:bg-white/5" aria-label={`Fechar atalho ${label(value)}`} onClick={() => setState(current => ({ ...current, tabs: current.tabs.filter(item => item !== value) }))}><X size={12}/></button>
      </div>)}</nav>
    </div>}
  </div>;
}

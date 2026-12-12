import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Focus, PanelTop, Star, X } from 'lucide-react';
import { useAuth } from '@auth';
import { destinations, readWorkspace, valid } from './workspaceSession';

function read(key: string) {
  try { return readWorkspace(localStorage.getItem(key)); } catch { return readWorkspace(null); }
}
function label(href: string) {
  const [path, query] = href.split('?');
  const title = destinations.find(item => item.path === path)?.label || 'Hub Central';
  const tab = new URLSearchParams(query).get('tab');
  return tab ? `${title} · ${tab}` : title;
}

/** Stores destinations only. Editing forms remain managed by each domain. */
export function WorkspaceNavigation({ focused, onFocus }: { focused: boolean; onFocus: (value: boolean) => void }) {
  const { user, userProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const key = `hub-workspace-v1:${user?.uid || 'anonymous'}:${userProfile?.orgId || ''}`;
  return <WorkspaceSession key={key} storageKey={key} pathname={location.pathname} search={location.search} navigate={navigate} focused={focused} onFocus={onFocus} />;
}

function WorkspaceSession({ storageKey, pathname, search, navigate, focused, onFocus }: { storageKey: string; pathname: string; search: string; navigate: (href: string) => void; focused: boolean; onFocus: (value: boolean) => void }) {
  const [state, setState] = useState(() => read(storageKey));
  const [previous] = useState(() => read(storageKey).last);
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
  const toggleFavorite = (value: string) => setState(current => ({ ...current, favorites: current.favorites.includes(value) ? current.favorites.filter(item => item !== value) : [...current.favorites, value].slice(-12) }));
  const reorder = (index: number, direction: number) => setState(current => {
    const tabs = [...current.tabs];
    const target = index + direction;
    if (target < 0 || target >= tabs.length) return current;
    [tabs[index], tabs[target]] = [tabs[target], tabs[index]];
    return { ...current, tabs };
  });
  if (focused) return <button type="button" className="hub-panel fixed right-3 top-3 z-40 flex items-center gap-2 px-3 py-2 text-xs" onClick={() => onFocus(false)}><Focus size={14} />Sair do modo foco</button>;
  return <div className="shrink-0 border-b border-white/10 px-3 py-1 text-xs" data-workspace-navigation>
    <div className="flex min-w-0 items-center gap-2">
      <button type="button" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5" aria-expanded={state.expanded} onClick={() => setState(current => ({ ...current, expanded: !current.expanded }))}><PanelTop size={14} />Meu espaço<span className="text-text-muted">{state.tabs.length}</span></button>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">{state.favorites.map(value => <button key={value} type="button" className="max-w-48 shrink-0 truncate rounded-lg px-2 py-1.5 text-primary-400 hover:bg-white/5" onClick={() => navigate(value)} title={label(value)}>★ {label(value)}</button>)}</div>
      <button type="button" className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-white/5" onClick={() => onFocus(true)}><Focus size={14} />Foco</button>
    </div>
    {state.expanded && <div className="space-y-2 py-2">
      <p className="text-text-muted">Atalhos recentes neste dispositivo. Formulários em edição seguem as regras de cada tela.</p>
      {previous !== href && <button type="button" className="text-primary-400" onClick={() => navigate(previous)}>Retomar última tela · {label(previous)}</button>}
      <nav aria-label="Telas recentes" className="flex gap-2 overflow-x-auto pb-1">{state.tabs.map((value, index) => <div key={value} className={`flex shrink-0 items-center rounded-xl border p-1 ${value === href ? 'border-primary-400/50 bg-white/5' : 'border-white/10'}`}>
        <button type="button" onClick={() => toggleFavorite(value)} aria-label={`${state.favorites.includes(value) ? 'Remover' : 'Adicionar'} favorito ${label(value)}`} aria-pressed={state.favorites.includes(value)} className="rounded-lg p-2 hover:bg-white/5"><Star size={12} fill={state.favorites.includes(value) ? 'currentColor' : 'none'} /></button>
        <button type="button" className="max-w-56 truncate px-2 py-1.5" aria-current={value === href ? 'page' : undefined} onClick={() => navigate(value)}>{label(value)}</button>
        <button type="button" disabled={index === 0} aria-label={`Mover ${label(value)} para a esquerda`} className="p-1 disabled:opacity-25" onClick={() => reorder(index, -1)}><ArrowLeft size={12}/></button>
        <button type="button" disabled={index === state.tabs.length - 1} aria-label={`Mover ${label(value)} para a direita`} className="p-1 disabled:opacity-25" onClick={() => reorder(index, 1)}><ArrowRight size={12}/></button>
        <button type="button" className="rounded-lg p-2 hover:bg-white/5" aria-label={`Fechar atalho ${label(value)}`} onClick={() => setState(current => ({ ...current, tabs: current.tabs.filter(item => item !== value) }))}><X size={12}/></button>
      </div>)}</nav>
    </div>}
  </div>;
}

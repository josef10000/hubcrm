import { useEffect, useState } from 'react';

export const titles = {
  revenue: 'Receitas pagas no mês',
  cash: 'Fluxo de caixa mensal',
  agent: 'Davinci e equipe',
  links: 'Produção',
};
export type Widget = keyof typeof titles;
export type Panel = { id: Widget; expanded: boolean; large: boolean; visible: boolean };
const ids = Object.keys(titles) as Widget[];
const profiles = ['Geral', 'Operação', 'Produção'];
const initial = (profile: number) => ids.map(id => ({
  id, expanded: true, large: profile === 1 && id === 'cash',
  visible: profile !== 2 || id === 'agent' || id === 'links',
})).sort((a, b) => profile === 1 ? Number(b.large) - Number(a.large) : 0);

function read(key: string) {
  const fallback = () => ({ active: 0, layouts: profiles.map((_, i) => initial(i)), focus: localStorage.getItem('hub-executive-orbit-panels') === 'hidden' });
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null') as ReturnType<typeof fallback> | null;
    if (!saved || !Number.isInteger(saved.active) || !profiles[saved.active] || typeof saved.focus !== 'boolean' ||
        saved.layouts.length !== profiles.length || !saved.layouts.every(layout => layout.length === ids.length &&
          ids.every(id => layout.some(panel => panel.id === id && typeof panel.large === 'boolean' &&
            typeof panel.expanded === 'boolean' && typeof panel.visible === 'boolean')))) return fallback();
    return saved;
  } catch {
    return { active: 0, layouts: profiles.map((_, i) => initial(i)), focus: false };
  }
}

export function useOrbitLayout(key: string) {
  const [settings, setSettings] = useState(() => {
    const saved = read(key);
    const columns = 'columns' in saved && Array.isArray(saved.columns) ? saved.columns : [];
    return { ...saved, columns: profiles.map((_,i) => [1,2,3].includes(columns[i]) ? Number(columns[i]) : 0) };
  });
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(settings)); setSaveError(false); }
    catch { setSaveError(true); }
  }, [settings, key]);
  const panels = settings.layouts[settings.active];
  const edit = (next: Panel[]) => setSettings(prev => ({
    ...prev, layouts: prev.layouts.map((layout, i) => prev.active === i ? next : layout),
  }));
  const toggle = (id: Widget, field: 'visible' | 'expanded' | 'large') =>
    edit(panels.map(panel => panel.id === id ? { ...panel, [field]: !panel[field] } : panel));
  const move = (id: Widget, to: number) => {
    if (to < 0 || to >= ids.length) return;
    const next = [...panels];
    next.splice(to, 0, ...next.splice(next.findIndex(p => p.id === id), 1));
    edit(next);
  };
  return {
    profiles, panels, toggle, move, saveError,
    active: settings.active, focus: settings.focus,
    left: settings.columns[settings.active],
    setLeft: (value: number) => setSettings(prev => ({
      ...prev, columns: prev.columns.map((n,i) => i === prev.active ? value : n),
    })),
    reset: () => setSettings(prev => ({
      ...prev,
      columns: prev.columns.map((n,i) => i === prev.active ? 0 : n),
      layouts: prev.layouts.map((layout,i) => i === prev.active ? initial(i) : layout),
    })),
    activate: (active: number) => setSettings(prev => ({ ...prev, active, focus: false })),
    flipFocus: () => setSettings(prev => ({ ...prev, focus: !prev.focus })),
  };
}

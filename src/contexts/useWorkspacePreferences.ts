import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/core/auth/contexts/AuthContext';

export const workspaceProfiles = {
  general: 'Geral', operations: 'Operação', creation: 'Produção', finance: 'Financeiro', planning: 'Estratégia',
  director: 'Executivo', commercial: 'Comercial', personal:'Pessoal', ambient:'Ambiental',
} as const;
export type WorkspaceProfile = keyof typeof workspaceProfiles;
export const starterPaths: Record<WorkspaceProfile, string[]> = {
  general: [], operations: ['/ecommerce','/support','/monitoring','/finance'],
  personal:['/workspace','/personal-finance','/media'],ambient:['/workspace/office','/'],director: ['/','/business','/analytics','/finance'], commercial: ['/business','/products','/funnels','/growth'],
  creation: ['/products','/offers','/funnels','/hub-ads'],
  finance: ['/finance','/personal-finance','/billing','/analytics'],
  planning: ['/business','/analytics','/funnels','/growth'],
};
function readProfile(key: string): WorkspaceProfile {
  try {
    const value = localStorage.getItem(key);
    if (value && Object.hasOwn(workspaceProfiles, value)) return value as WorkspaceProfile;
  } catch { /* Device storage is optional. */ }
  return 'general';
}
function readPaths(key: string, fallback: string[]) {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(saved)) return [...new Set(saved.filter((path): path is string => typeof path === 'string' && /^\/[a-z0-9/-]*$/.test(path)))].slice(0, 60);
  } catch { /* Recover corrupt preferences. */ }
  return fallback;
}

export function useWorkspacePreferences() {
  const { user, userProfile } = useAuth();
  const scope = 'hub-workspace-v1:' + (user?.uid || 'anonymous') + ':' + (userProfile?.orgId || '');
  const profileKey = scope + ':profile';
  const [choice, setChoice] = useState(() => ({ scope, id: readProfile(profileKey) }));
  const profile = choice.scope === scope ? choice.id : readProfile(profileKey);
  const workspaceKey = profile === 'general' ? scope : scope + ':' + profile;
  const [pins, setPins] = useState<{ key: string; items: string[] }>();
  const pinnedItems = useMemo(() => pins?.key === workspaceKey ? pins.items : readPaths(workspaceKey + ':pins',
    profile === 'general' ? readPaths('hubcrm-pinned-items', []) : starterPaths[profile]), [workspaceKey, profile, pins]);
  useEffect(() => {
    if (pins && pins.key === workspaceKey) {
      try { localStorage.setItem(workspaceKey + ':pins', JSON.stringify(pins.items)); } catch { /* Memory only. */ }
    }
  }, [workspaceKey, pins]);
  function selectProfile(id: WorkspaceProfile) {
    setChoice({ scope, id });
    try { localStorage.setItem(profileKey, id); } catch { /* Memory only. */ }
  }
  function togglePinItem(path: string) {
    setPins(current => {
      const items = current?.key === workspaceKey ? current.items : pinnedItems;
      return { key: workspaceKey, items: items.includes(path) ? items.filter(item => item !== path) : [...items, path] };
    });
  }
  return { workspaceKey, profile, selectProfile, pinnedItems, togglePinItem };
}

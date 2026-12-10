import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFunnelHistory } from './useFunnelHistory';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { funnelService, type FunnelVersion } from '@/services/funnelService';
import type { FunnelBlueprint } from '@/types';

/** Document lifecycle and persistence, independent of canvas selection and gestures. */
export function useFunnelDocument(orgId: string | null | undefined, id: string | undefined, isNew: boolean) {
  const navigate = useNavigate();
  // Estado do Funil
  const {
    funnel, setFunnel, resetHistory, undo, redo, canUndo, canRedo,
    beginHistoryGroup, endHistoryGroup, revision,
  } = useFunnelHistory();
  const scopeVersion = useRef(0);
  const savedDocument = useRef<FunnelBlueprint | null>(null);
  const currentDocument = useRef(funnel);
  currentDocument.current = funnel;
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearAutoSave = useCallback(() => {
    if (autoSaveTimer.current !== null) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = null;
  }, []);
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve());
  const enqueuePersistence = useCallback((action: () => Promise<void>) => {
    const next = persistenceQueue.current.catch(() => {}).then(action);
    persistenceQueue.current = next;
    return next;
  }, []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [versions, setVersions] = useState<FunnelVersion[]>([]);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionsLoading, setVersionsLoading] = useState(false);

  // Modal de Confirmação para Salvar Rascunho ao Sair
  const [showExitModal, setShowExitModal] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  // Sub-funis & Funis Vinculados
  const [availableFunnels, setAvailableFunnels] = useState<FunnelBlueprint[]>([]);
  const [previewSubFunnel, setPreviewSubFunnel] = useState<FunnelBlueprint | null>(null);
  const [loadingSubFunnel, setLoadingSubFunnel] = useState(false);

  // Routing belongs to the history document, so undo restores its previous style.
  const routingStyle = funnel?.routingStyle || 'bezier';
  const setRoutingStyle = useCallback((style: 'bezier' | 'orthogonal') => {
    setFunnel(previous => previous && previous.routingStyle !== style ? { ...previous, routingStyle: style } : previous);
  }, [setFunnel]);

  const [initialTrafficInput, setInitialTrafficInput] = useState(3000);
  useEffect(() => {
    setInitialTrafficInput(funnel?.metrics?.initialTraffic ?? 3000);
  }, [funnel?.metrics?.initialTraffic]);

  useEffect(() => {
    let active = true;
    scopeVersion.current++;
    savedDocument.current = null;
    resetHistory(null);
    setIsDirty(false);
    setVersions([]);
    setVersionsOpen(false);
    setVersionsLoading(false);
    setLoadingSubFunnel(false);
    setPreviewSubFunnel(null);
    setShowExitModal(false);
    setSaving(false);
    setLoading(Boolean(orgId && id));
    if (orgId && id) {
      void funnelService.getFunnel(orgId, id).then(data => {
        if (!active) return;
        if (!data) {
          toast.error('Funil não encontrado.');
          navigate('/funnels');
          return;
        }
        savedDocument.current = data;
        resetHistory(data);
      }).catch(error => {
        if (!active) return;
        console.error('Erro ao carregar funil:', error);
        toast.error('Erro ao carregar o funil.');
      }).finally(() => { if (active) setLoading(false); });
    }
    return () => { active = false; scopeVersion.current++; };
  }, [orgId, id, navigate, resetHistory]);

  useEffect(() => {
    setAvailableFunnels([]);
    if (!orgId) return;
    return onSnapshot(query(collection(db, 'organizations', orgId, 'funnels'), orderBy('createdAt', 'desc'), limit(500)), snapshot => {
      setAvailableFunnels(snapshot.docs.filter(item => item.id !== id).map(item => ({...item.data(),id:item.id} as FunnelBlueprint)));
    }, error => {
      console.error('Erro ao carregar funis vinculáveis:', error);
      toast.error('Não foi possível atualizar os funis vinculáveis.');
    });
  }, [orgId, id]);

  const handleInspectSubFunnel = async (targetFunnelId?: string) => {
    if (!orgId || !targetFunnelId) {
      toast.info('Nenhum funil operacional vinculado a este bloco ainda. Selecione um no painel de configurações.');
      return;
    }
    const scope = scopeVersion.current;
    setLoadingSubFunnel(true);
    try {
      const data = await funnelService.getFunnel(orgId, targetFunnelId);
      if (scope !== scopeVersion.current) return;
      if (data) {
        setPreviewSubFunnel(data);
      } else {
        toast.error('Sub-funil não encontrado.');
      }
    } catch (error) {
      console.error('Erro ao buscar sub-funil:', error);
      toast.error('Erro ao carregar o raio-x do sub-funil.');
    } finally {
      if (scope === scopeVersion.current) setLoadingSubFunnel(false);
    }
  };

  // Serialize writes so a slow earlier save cannot overwrite a later edit or undo.
  useEffect(() => {
    if (!funnel || loading || revision === 0 || !orgId || !id) return;
    setIsDirty(funnel !== savedDocument.current);
    const snapshot = funnel;
    const timer = setTimeout(() => {
      autoSaveTimer.current = null;
      void enqueuePersistence(() => funnelService.updateFunnel(orgId, id, snapshot)).catch(error => {
        console.error('Erro no auto-save do funil:', error);
      });
    }, 2000);
    autoSaveTimer.current = timer;
    return () => {
      clearTimeout(timer);
      if (autoSaveTimer.current === timer) autoSaveTimer.current = null;
    };
  }, [funnel, loading, revision, orgId, id, enqueuePersistence]);

  const handleManualSave = async (andExit = false) => {
    if (!orgId || !id || !funnel) {
      toast.error('Dados incompletos para salvar.');
      return;
    }
    clearAutoSave();
    const scope = scopeVersion.current;
    const snapshot = funnel;
    setSaving(true);
    try {
      await enqueuePersistence(async () => {
        await funnelService.createFunnelVersion(orgId, id, snapshot);
        await funnelService.updateFunnel(orgId, id, snapshot);
      });
      if (scope !== scopeVersion.current) return;
      savedDocument.current = snapshot;
      setIsDirty(currentDocument.current !== snapshot);
      toast.success('Funil salvo com sucesso!');
      if (andExit) navigate('/funnels');
    } catch (error: unknown) {
      console.error('Erro ao salvar funil:', error);
      toast.error(`Erro ao salvar funil: ${error instanceof Error ? error.message : 'Falha de comunicação'}`);
    } finally {
      if (scope === scopeVersion.current) setSaving(false);
    }
  };

  const handleOpenVersions = async () => {
    if (!orgId || !id) return;
    const scope = scopeVersion.current;
    setVersionsOpen(true);
    setVersionsLoading(true);
    try {
      const nextVersions = await funnelService.getFunnelVersions(orgId, id);
      if (scope === scopeVersion.current) setVersions(nextVersions);
    } catch (error) {
      console.error('Erro ao carregar versões do funil:', error);
      toast.error('Não foi possível carregar o histórico do funil.');
    } finally {
      if (scope === scopeVersion.current) setVersionsLoading(false);
    }
  };

  const handleRestoreVersion = async (version: FunnelVersion) => {
    if (!orgId || !id || !funnel) return;
    clearAutoSave();
    const scope = scopeVersion.current;
    const previous = funnel;
    const restored = { ...version.snapshot, id, orgId, routingStyle: version.snapshot.routingStyle || routingStyle } as FunnelBlueprint;
    setSaving(true);
    try {
      await enqueuePersistence(async () => {
        await funnelService.createFunnelVersion(orgId, id, previous);
        await funnelService.updateFunnel(orgId, id, restored);
      });
      if (scope !== scopeVersion.current) return;
      savedDocument.current = restored;
      endHistoryGroup();
      setFunnel(restored);
      setIsDirty(false);
      setVersionsOpen(false);
      toast.success('Versão restaurada. A versão atual foi guardada no histórico.');
    } catch (error) {
      console.error('Erro ao restaurar versão do funil:', error);
      toast.error('Não foi possível restaurar essa versão.');
    } finally {
      if (scope === scopeVersion.current) setSaving(false);
    }
  };

  const handleBackNavigation = () => {
    if (isDirty || isNew) {
      setShowExitModal(true);
    } else {
      navigate('/funnels');
    }
  };

  const handleDiscardAndExit = async () => {
    clearAutoSave();
    setDiscarding(true);
    try {
      if (isNew && orgId && id) {
        await enqueuePersistence(() => funnelService.deleteFunnel(orgId, id));
        toast.info('Rascunho descartado e não criado.');
      }
      navigate('/funnels');
    } catch {
      navigate('/funnels');
    } finally {
      setDiscarding(false);
    }
  };

  return { funnel, setFunnel, undo, redo, canUndo, canRedo, beginHistoryGroup, endHistoryGroup, loading, saving, isDirty, setIsDirty, versions, versionsOpen, setVersionsOpen, versionsLoading, showExitModal, setShowExitModal, discarding, availableFunnels, previewSubFunnel, setPreviewSubFunnel, loadingSubFunnel, routingStyle, setRoutingStyle, initialTrafficInput, setInitialTrafficInput, handleInspectSubFunnel, handleManualSave, handleOpenVersions, handleRestoreVersion, handleBackNavigation, handleDiscardAndExit };
}

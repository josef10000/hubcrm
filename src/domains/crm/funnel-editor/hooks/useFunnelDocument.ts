import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { funnelService, type FunnelVersion } from '@/services/funnelService';
import type { FunnelBlueprint } from '@/types';

/** Document lifecycle and persistence, independent of canvas selection and gestures. */
export function useFunnelDocument(orgId: string | null | undefined, id: string | undefined, isNew: boolean) {
  const navigate = useNavigate();
  // Estado do Funil
  const [funnel, setFunnel] = useState<FunnelBlueprint | null>(null);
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

  // Roteamento de Linhas (Bézier vs Ortogonal)
  const [routingStyle, setRoutingStyle] = useState<'bezier' | 'orthogonal'>('bezier');

  const [initialTrafficInput, setInitialTrafficInput] = useState<number>(3000);
  useEffect(() => {
    if (orgId && id) {
      loadFunnel();
    }
  }, [orgId, id]);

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

  const loadFunnel = async () => {
    if (!orgId || !id) return;
    setLoading(true);
    try {
      const data = await funnelService.getFunnel(orgId, id);
      if (data) {
        setFunnel(data);
        if (data.routingStyle) {
          setRoutingStyle(data.routingStyle);
        }
        if (data.metrics?.initialTraffic) {
          setInitialTrafficInput(data.metrics.initialTraffic);
        }
      } else {
        toast.error('Funil não encontrado.');
        navigate('/funnels');
      }

    } catch (error) {
      console.error('Erro ao carregar funil:', error);
      toast.error('Erro ao carregar o funil.');
    } finally {
      setLoading(false);
    }
  };

  const handleInspectSubFunnel = async (targetFunnelId?: string) => {
    if (!orgId || !targetFunnelId) {
      toast.info('Nenhum funil operacional vinculado a este bloco ainda. Selecione um no painel de configurações.');
      return;
    }
    setLoadingSubFunnel(true);
    try {
      const data = await funnelService.getFunnel(orgId, targetFunnelId);
      if (data) {
        setPreviewSubFunnel(data);
      } else {
        toast.error('Sub-funil não encontrado.');
      }
    } catch (error) {
      console.error('Erro ao buscar sub-funil:', error);
      toast.error('Erro ao carregar o raio-x do sub-funil.');
    } finally {
      setLoadingSubFunnel(false);
    }
  };

  // Auto-Save Silencioso Debounced
  const autoSave = async () => {
    if (!orgId || !id || !funnel) return;
    try {
      await funnelService.updateFunnel(orgId, id, { ...funnel, routingStyle });
    } catch (err) {
      console.error('Erro no auto-save do funil:', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (funnel && !loading) {
        setIsDirty(true);
        autoSave();
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [funnel, routingStyle]);

  const handleManualSave = async (andExit = false) => {
    if (!orgId || !id || !funnel) {
      toast.error('Dados incompletos para salvar.');
      return;
    }
    setSaving(true);
    try {
      const snapshot = { ...funnel, routingStyle };
      await funnelService.createFunnelVersion(orgId, id, snapshot);
      await funnelService.updateFunnel(orgId, id, snapshot);
      setIsDirty(false);
      toast.success('Funil salvo com sucesso!');
      if (andExit) navigate('/funnels');
    } catch (error: unknown) {
      console.error('Erro ao salvar funil:', error);
      toast.error(`Erro ao salvar funil: ${error instanceof Error ? error.message : 'Falha de comunicação'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenVersions = async () => {
    if (!orgId || !id) return;
    setVersionsOpen(true);
    setVersionsLoading(true);
    try {
      setVersions(await funnelService.getFunnelVersions(orgId, id));
    } catch (error) {
      console.error('Erro ao carregar versões do funil:', error);
      toast.error('Não foi possível carregar o histórico do funil.');
    } finally {
      setVersionsLoading(false);
    }
  };

  const handleRestoreVersion = async (version: FunnelVersion) => {
    if (!orgId || !id || !funnel) return;
    setSaving(true);
    try {
      await funnelService.createFunnelVersion(orgId, id, { ...funnel, routingStyle });
      const restored = { ...version.snapshot, id, orgId } as FunnelBlueprint;
      await funnelService.updateFunnel(orgId, id, { ...restored, routingStyle: restored.routingStyle || routingStyle });
      setFunnel(restored);
      if (restored.routingStyle) setRoutingStyle(restored.routingStyle);
      setIsDirty(false);
      setVersionsOpen(false);
      toast.success('Versão restaurada. A versão atual foi guardada no histórico.');
    } catch (error) {
      console.error('Erro ao restaurar versão do funil:', error);
      toast.error('Não foi possível restaurar essa versão.');
    } finally {
      setSaving(false);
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
    setDiscarding(true);
    try {
      if (isNew && orgId && id) {
        await funnelService.deleteFunnel(orgId, id);
        toast.info('Rascunho descartado e não criado.');
      }
      navigate('/funnels');
    } catch {
      navigate('/funnels');
    } finally {
      setDiscarding(false);
    }
  };

  return { funnel, setFunnel, loading, saving, isDirty, setIsDirty, versions, versionsOpen, setVersionsOpen, versionsLoading, showExitModal, setShowExitModal, discarding, availableFunnels, previewSubFunnel, setPreviewSubFunnel, loadingSubFunnel, routingStyle, setRoutingStyle, initialTrafficInput, setInitialTrafficInput, handleInspectSubFunnel, handleManualSave, handleOpenVersions, handleRestoreVersion, handleBackNavigation, handleDiscardAndExit };
}

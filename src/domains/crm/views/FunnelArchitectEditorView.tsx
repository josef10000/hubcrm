import {frameProjection} from '../funnel-editor/frameProjection';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { FunnelLab } from '../funnel-editor/components/FunnelLab';
import { ProductionPlan } from '../funnel-editor/components/ProductionPlan';
import { useFunnelGestures } from '../funnel-editor/hooks/useFunnelGestures';
import { useFunnelSelectionController } from '../funnel-editor/hooks/useFunnelSelectionController';
import { useFunnelFullscreen } from '../funnel-editor/hooks/useFunnelFullscreen';
import { FunnelSelectionToolbar } from '../funnel-editor/components/FunnelSelectionToolbar';
import { FunnelExitDialog } from '../funnel-editor/components/FunnelExitDialog';
import { useFunnelDocument } from '../funnel-editor/hooks/useFunnelDocument';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Activity, BarChart3, ClipboardCheck, ExternalLink, Sparkles, Target, Trash2 } from 'lucide-react';
import { useAuth } from '@auth';
import { useCRM } from '@crm';
import { useICPs } from '../hooks/useICPs';
import { funnelService } from '@/services/funnelService';
import type {
  FunnelBlueprint, FunnelNode, FunnelConnection, FunnelFrame,
  FunnelNodeType, FunnelNodeSubType,
} from '@/types';
import type { BlockMeta } from '../constants/funnelTemplates';
import { toast } from 'sonner';
import { FunnelBlockLibrary } from '../funnel-editor/components/FunnelBlockLibrary';
import { FunnelCanvasNode } from '../funnel-editor/components/FunnelCanvasNode';
import { FunnelConnectionLayer } from '../funnel-editor/components/FunnelConnectionLayer';
import { FunnelFullscreenControls } from '../funnel-editor/components/FunnelFullscreenControls';
import { FunnelEditorHeader } from '../funnel-editor/components/FunnelEditorHeader';
import { FunnelMinimap } from '../funnel-editor/components/FunnelMinimap';
import { SubFunnelPreview } from '../funnel-editor/components/SubFunnelPreview';
import { FunnelNodeInspector, type FunnelInspectorTab } from '../funnel-editor/components/FunnelNodeInspector';
import { FunnelFramesLayer } from '../funnel-editor/components/FunnelFramesLayer';
import { FunnelCanvasToolbar } from '../funnel-editor/components/FunnelCanvasToolbar';
import { FunnelVersionsDialog } from '../funnel-editor/components/FunnelVersionsDialog';
import { FunnelEditorLoadingState } from '../funnel-editor/components/FunnelEditorLoadingState';
import { getNodeDimensions } from '../funnel-editor/geometry';
import { FunnelSearchPanel } from '../funnel-editor/components/FunnelSearchPanel';
import { FunnelConnectionInspector } from '../funnel-editor/components/FunnelConnectionInspector';
import { organizeFunnelPhases } from '../funnel-editor/phases';
import { arrangeFunnelNodes } from '../funnel-editor/layout';
import { simulateFunnelTraffic } from '../funnel-editor/simulation';
import { FunnelContextDialog } from '../funnel-editor/components/FunnelContextDialog';
import { FunnelObservedMetricsDialog } from '../funnel-editor/components/FunnelObservedMetricsDialog';
import { FunnelLiveMetricsDialog } from '../funnel-editor/components/FunnelLiveMetricsDialog';
import { FunnelDiagnosticsDialog } from '../funnel-editor/components/FunnelDiagnosticsDialog';
import { useFunnelDataCatalog } from '../funnel-editor/hooks/useFunnelDataCatalog';
import { resolveFunnelNode } from '../funnel-editor/data/resolveFunnelData';
import { sourcesForNode } from '../funnel-editor/data/bindingOptions';
import type { FunnelDataSource, FunnelProductCategory, FunnelDataBinding } from '@/types';
import { diagnoseFunnel } from '../funnel-editor/diagnostics';
import { FunnelAssistantBriefDialog } from '../funnel-editor/components/FunnelAssistantBriefDialog';

export default function FunnelArchitectEditorView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('isNew') === 'true';
  const { userProfile } = useAuth();
  const { effectiveOrgId, offers } = useCRM();
  const { icps, isLoading: icpsLoading } = useICPs();
  const orgId = userProfile?.orgId || effectiveOrgId;
  const {
    funnel, setFunnel, loading, saving, undo, redo, canUndo, canRedo, beginHistoryGroup, endHistoryGroup,
    versions, versionsOpen, setVersionsOpen, versionsLoading,
    showExitModal, setShowExitModal, discarding, availableFunnels,
    previewSubFunnel, setPreviewSubFunnel, loadingSubFunnel, routingStyle,
    setRoutingStyle, initialTrafficInput, setInitialTrafficInput, handleInspectSubFunnel,
    handleManualSave, handleOpenVersions, handleRestoreVersion, handleBackNavigation,
    handleDiscardAndExit,
  } = useFunnelDocument(orgId, id, isNew);

  // Seleção e UI Múltipla
  const [nodeEditDraft, setNodeEditDraft] = useState<FunnelNode | null>(null);
  // Clipboard (Copiar e Colar)
  const [copiedNodesBuffer, setCopiedNodesBuffer] = useState<{
    nodes: FunnelNode[];
    connections: FunnelConnection[];
  } | null>(null);

  const [isLibraryOpen, setIsLibraryOpen] = useState(true);
  const [blockSearchQuery, setBlockSearchQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [inspectorTab, setInspectorTab] = useState<FunnelInspectorTab>('config');

  // Modo Foco & Destaque de Trilha Inteligente
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [folded, setFolded] = useState(new Set<string>());
  const projection = useMemo(()=>funnel ? frameProjection(funnel,folded) : null,[funnel,folded]);
  const [focusMode, setFocusMode] = useState(false);

  // Simulador de Tráfego
  const [animateFlow,setAnimateFlow] = useState(true);
  const masked = useHubPrivacy();
  const [showProjection, setIsSimulationActive] = useState(false);
  const isSimulationActive = showProjection && !masked;
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isConnectionOpen, setIsConnectionOpen] = useState(false);
  const fitAfterArrange = useRef(false);
  const [searchHighlight, setSearchHighlight] = useState<{id:string;stamp:number} | null>(null);
  const gestureHistory = useRef(false);
  useEffect(() => {
    const finishGesture = () => {
      if (!gestureHistory.current) return;
      gestureHistory.current = false;
      endHistoryGroup();
    };
    window.addEventListener('mouseup', finishGesture);
    window.addEventListener('blur', finishGesture);
    return () => { window.removeEventListener('mouseup', finishGesture); window.removeEventListener('blur', finishGesture); };
  }, [endHistoryGroup]);
  useEffect(() => {
    if (!searchHighlight) return;
    const timer = window.setTimeout(() => setSearchHighlight(null), 2400);
    return () => window.clearTimeout(timer);
  }, [searchHighlight]);

  const [isContextOpen, setIsContextOpen] = useState(false);
  const [isObservedMetricsOpen, setIsObservedMetricsOpen] = useState(false);
  const [isLiveMetricsOpen, setIsLiveMetricsOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [isAssistantBriefOpen, setIsAssistantBriefOpen] = useState(false);

  // Estados de Super Espaço & Navegação Avançada
  const { isFullscreen, toggleFullscreen } = useFunnelFullscreen();
  const [fullscreenPanel, setFullscreenPanel] = useState<'library' | 'inspector' | 'navigation' | 'selection' | 'projection' | 'search' | 'connection' | null>(null);
  const fullscreenPanelsVisible = fullscreenPanel !== null;
  const [isMinimapOpen, setIsMinimapOpen] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isHandMode, setIsHandMode] = useState(false);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const handleToggleFullscreen = () => {
    setFullscreenPanel(null);
    toggleFullscreen();
  };
  const handleToggleFullscreenPanels = () => {
    setFullscreenPanel(null);
    setIsSearchOpen(false);
    setIsConnectionOpen(false);
    setIsLibraryOpen(false);
    setIsInspectorOpen(false);
    setIsMinimapOpen(false);
    setIsSimulationActive(false);
    setIsContextOpen(false);
    setIsObservedMetricsOpen(false);
    setIsLiveMetricsOpen(false);
    setIsDiagnosticsOpen(false);
    setIsAssistantBriefOpen(false);
    setVersionsOpen(false);
    setPreviewSubFunnel(null);
    setFocusMode(false);
  };

  useEffect(() => {
    if (!isFullscreen) return;
    setFullscreenPanel(null);
    setIsSearchOpen(false);
    setIsConnectionOpen(false);
    setIsLibraryOpen(false);
    setIsInspectorOpen(false);
    setIsSimulationActive(false);
    setIsMinimapOpen(false);
    setFocusMode(false);
    setIsContextOpen(false);
    setIsObservedMetricsOpen(false);
    setIsLiveMetricsOpen(false);
    setIsDiagnosticsOpen(false);
    setIsAssistantBriefOpen(false);
    setPreviewSubFunnel(null);
  }, [isFullscreen]);


  // ── 📐 ENQUADRAR TUDO NO CANVAS (FIT TO SCREEN) ───────────────────────────
  const handleFitToScreen = () => {
    if (!funnel || funnel.nodes.length === 0 || !canvasRef.current) {
      setZoom(1);
      setPan({ x: 150, y: 100 });
      toast.info('Visualização padrão aplicada.');
      return;
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    funnel.nodes.forEach(n => {
      const { width, height } = getNodeDimensions(n.subType);
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + width);
      maxY = Math.max(maxY, n.y + height);
    });

    (funnel.frames || []).forEach(f => {
      minX = Math.min(minX, f.x);
      minY = Math.min(minY, f.y);
      maxX = Math.max(maxX, f.x + f.width);
      maxY = Math.max(maxY, f.y + f.height);
    });

    const rect = canvasRef.current.getBoundingClientRect();
    const padding = 120;
    const availableWidth = Math.max(200, rect.width - padding * 2);
    const availableHeight = Math.max(200, rect.height - padding * 2);

    const boundsWidth = Math.max(100, maxX - minX);
    const boundsHeight = Math.max(100, maxY - minY);

    const targetZoom = Math.max(0.15, Math.min(1.2, Math.min(availableWidth / boundsWidth, availableHeight / boundsHeight)));
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const newPanX = rect.width / 2 - centerX * targetZoom;
    const newPanY = rect.height / 2 - centerY * targetZoom;

    setZoom(Number(targetZoom.toFixed(2)));
    setPan({ x: Math.round(newPanX), y: Math.round(newPanY) });
    toast.success('Funil centralizado e enquadrado na tela!');
  };

  // ── 📍 CONVERSÃO DE COORDENADAS DE TELA PARA MUNDO DO CANVAS ────────────
  const { draggingFrameId, selectedNodeIds, setSelectedNodeIds, selectedConnectionId, setSelectedConnectionId, canvasTool, setCanvasTool, isSelectingArea, setIsSelectingArea, selectionBox, setSelectionBox, connectingFromNodeId, setConnectingFromNodeId, zoom, setZoom, pan, setPan, isDraggingCanvas, setIsDraggingCanvas, canvasRef, funnelRef, getCanvasCoordinates, handleWheel, handleMouseDown, handleCanvasDoubleClick, handleFrameMouseDown, handleFrameResizeMouseDown, handleStartConnection, handleNodeMouseDown } = useFunnelGestures({ hiddenNodes:projection?.owners, funnel, setFunnel, isHandMode, isSpacePressed, isInspectorOpen, nodeEditDraft, setIsInspectorOpen, handleFitToScreen });
  // O nó selecionado principal (para o inspetor lateral)
  const selectedNodeId = selectedNodeIds.length === 1 ? selectedNodeIds[0] : null;

  // ── 🔲 GESTÃO DE MOLDURAS / ÁREAS VISUAIS FLEXÍVEIS ──────────────────────
  const handleAddFrame = () => {
    const canvasW = canvasRef.current?.clientWidth || 800;
    const canvasH = canvasRef.current?.clientHeight || 600;
    const newFrame: FunnelFrame = {
      id: `frame_${Date.now()}`,
      title: 'Nova Área / Fase',
      color: 'indigo',
      x: Math.round((-pan.x + canvasW / 2 - 260) / zoom),
      y: Math.round((-pan.y + canvasH / 2 - 170) / zoom),
      width: 520,
      height: 340
    };
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        frames: [...(prev.frames || []), newFrame]
      };
    });
    toast.success('Moldura adicionada! Arraste, redimensione e altere o título livremente.');
  };

  const handleUpdateFrame = (frameId: string, updates: Partial<FunnelFrame>) => {
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        frames: (prev.frames || []).map(f => f.id === frameId ? { ...f, ...updates } : f)
      };
    });
  };

  const handleDeleteFrame = (frameId: string) => {
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        frames: (prev.frames || []).filter(f => f.id !== frameId)
      };
    });
    toast.success('Moldura removida.');
  };

  const handleAutoLayout = () => {
    if (!funnel || funnel.nodes.length === 0) return;
    setFunnel(previous => previous ? { ...previous, nodes: arrangeFunnelNodes(previous.nodes) } : null);
    toast.success('⚡ Funil auto-organizado por estágios da jornada (Tráfego ➡️ Vendas ➡️ Fechamento ➡️ Pós-Venda)!');
  };

  const {
    handleCopySelection, handlePasteSelection, handleDuplicateSelection,
    activeFocusId, connectedNodeIds, connectedConnectionIds,
    handleDeleteSelectedNodes, handleCreateFrameAroundSelection, handleAlignNodes,
  } = useFunnelSelectionController({
    funnel, setFunnel, selectedNodeIds, setSelectedNodeIds, hoveredNodeId,
    copiedNodesBuffer, setCopiedNodesBuffer, setNodeEditDraft, setIsInspectorOpen,
  });

  // ── 📝 EDIÇÃO DE NÓS (DRAFT BUFFER) ───────────────────────────────────────
  const updateCanvasNode = (nodeId: string, changes: Partial<FunnelNode>) => {
    setFunnel(previous => previous ? {
      ...previous,
      nodes: previous.nodes.map(node => node.id === nodeId ? { ...node, ...changes } : node),
    } : null);
  };

  const handleUndo = () => { setNodeEditDraft(null); setIsInspectorOpen(false); undo(); };
  const handleRedo = () => { setNodeEditDraft(null); setIsInspectorOpen(false); redo(); };
  const handleSearch = () => {
    handleToggleFullscreenPanels();
    setIsLibraryOpen(false);
    setIsSearchOpen(true);
    if (isFullscreen) setFullscreenPanel('search');
  };
  const handleSearchResult = (node: FunnelNode) => {
    if (projection?.owners.has(node.id)) setFolded(new Set());
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const size = getNodeDimensions(node.subType);
    const nextZoom = Math.max(0.85, Math.min(1.15, zoom));
    setZoom(nextZoom);
    setPan({x:rect.width/2-(node.x+size.width/2)*nextZoom,y:rect.height/2-(node.y+size.height/2)*nextZoom});
    setSelectedNodeIds([node.id]);
    setSelectedConnectionId(null);
    setSearchHighlight({id:node.id,stamp:Date.now()});
    setIsSearchOpen(false);
    if (isFullscreen) setFullscreenPanel(null);
  };
  const handleOrganizePhases = () => {
    fitAfterArrange.current = true;
    setFunnel(previous => previous ? organizeFunnelPhases(previous) : null);
    toast.success('Etapas organizadas. Você pode desfazer esta alteração.');
  };
  useEffect(() => {
    if (!fitAfterArrange.current) return;
    fitAfterArrange.current = false;
    handleFitToScreen();
  }, [funnel, handleFitToScreen]);
  const updateConnection = (connectionId: string, changes: Partial<FunnelConnection>) => {
    setFunnel(previous => previous ? {...previous,connections:previous.connections.map(item=>item.id === connectionId ? {...item,...changes} : item)} : null);
  };

  const removeCanvasNode = (nodeId: string) => {
    setFunnel(previous => previous ? {
      ...previous,
      nodes: previous.nodes.filter(node => node.id !== nodeId),
    } : null);
  };

  const handleOpenNodeEditor = (node: FunnelNode) => {
    setSelectedNodeIds([node.id]);
    setSelectedConnectionId(null);
    setNodeEditDraft(JSON.parse(JSON.stringify(funnel?.nodes.find(item => item.id === node.id) || node)));
    setIsInspectorOpen(true);
    if (isFullscreen) { setFullscreenPanel('inspector'); setIsLibraryOpen(false); setIsSimulationActive(false); setIsMinimapOpen(false); }
    setInspectorTab(sourcesForNode(node).length ? 'data' : 'config');
  };

  const handleSaveNodeDraft = () => {
    if (!nodeEditDraft || !funnel) return;
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        nodes: prev.nodes.map(n => n.id === nodeEditDraft.id ? nodeEditDraft : n)
      };
    });
    setNodeEditDraft(null);
    setIsInspectorOpen(false);
    toast.success('Alterações da etapa salvas!');
  };

  const handleCancelNodeDraft = () => {
    setNodeEditDraft(null);
    setIsInspectorOpen(false);
  };

  const updateDraftField = <Field extends keyof FunnelNode,>(field: Field, value: FunnelNode[Field]) => {
    setNodeEditDraft(prev => {
      const base = prev || funnel?.nodes.find(n => selectedNodeIds.includes(n.id));
      if (!base) return null;
      return {
        ...base,
        [field]: value
      };
    });
  };

  // ── ➕ ADICIONAR BLOCO DO CATÁLOGO ────────────────────────────────────────
  const handleAddBlock = (blockMeta: BlockMeta, productCategory?: FunnelProductCategory) => {
    const canvasWidth = canvasRef.current?.clientWidth || window.innerWidth;
    const canvasHeight = canvasRef.current?.clientHeight || window.innerHeight;
    const canvasCenterX = Math.round((-pan.x + canvasWidth / 2) / zoom);
    const canvasCenterY = Math.round((-pan.y + canvasHeight / 2) / zoom);

    const newNode: FunnelNode = {
      id: `node-${Date.now()}`,
      type: blockMeta.type,
      subType: blockMeta.subType,
      ...(productCategory ? {productCategory} : {}),
      label: blockMeta.name,
      subtitle: blockMeta.strategicGuide.description,
      x: canvasCenterX + Math.floor(Math.random() * 60) - 30,
      y: canvasCenterY + Math.floor(Math.random() * 60) - 30,
      conversionRate: blockMeta.defaultConversion,
      status: 'idea',
      noteColor: 'yellow',
      checklist: (blockMeta.checklist || blockMeta.strategicGuide.actionItems).map((task, i) => ({
        id: `chk-${Date.now()}-${i}`,
        text: task,
        done: false
      }))
    };

    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        nodes: [...prev.nodes, newNode]
      };
    });

    setSelectedNodeIds([newNode.id]);
    if (productCategory) handleOpenNodeEditor(newNode);
    toast.success(`Bloco "${blockMeta.name}" adicionado!`);
  };

  const handleDeleteSelectedConnection = () => {
    if (!selectedConnectionId || !funnel) return;
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        connections: prev.connections.filter(c => c.id !== selectedConnectionId)
      };
    });
    setSelectedConnectionId(null);
    toast.success('Conexão removida!');
  };

  const selectedNode = useMemo(() => {
    return funnel?.nodes.find(n => n.id === selectedNodeId) || null;
  }, [funnel?.nodes, selectedNodeId]);

  const enabledSources = useMemo(() => {
    const sources = new Set<FunnelDataSource>();
    for (const node of funnel?.nodes || []) {
      if (node.dataBinding) sources.add(node.dataBinding.source);
      if (node.creativeId) sources.add('creatives');
    }
    if (isInspectorOpen && (nodeEditDraft || selectedNode)) {
      sourcesForNode((nodeEditDraft || selectedNode)!).forEach(source => sources.add(source));
    }
    return [...sources];
  }, [funnel?.nodes, isInspectorOpen, nodeEditDraft, selectedNode]);
  const bindings = useMemo(() => {
    const nodes = [...(funnel?.nodes || []), ...(nodeEditDraft ? [nodeEditDraft] : [])];
    return nodes.flatMap((node): FunnelDataBinding[] => {
      if (node.dataBinding) return [node.dataBinding];
      if (node.offerId) return [{source:'offers',id:node.offerId}];
      if (node.icpId) return [{source:'icps',id:node.icpId}];
      if (node.creativeId) return [{source:'creatives',id:node.creativeId}];
      if (node.linkedFunnelId) return [{source:'funnels',id:node.linkedFunnelId}];
      return [];
    });
  }, [funnel?.nodes, nodeEditDraft]);
  const catalog = useFunnelDataCatalog({ orgId, offers, icps, funnels: availableFunnels, enabledSources, bindings, icpsReady: !icpsLoading, funnelsReady: !loading });
  const loadedSources = useMemo(() => new Set<FunnelDataSource>([...catalog.loadedSources, ...Object.keys(catalog.errors) as FunnelDataSource[]]), [catalog.loadedSources]);
  const projections = useMemo(() => new Map((funnel?.nodes || []).map(node => [node.id, resolveFunnelNode(node, catalog.records, loadedSources)])), [funnel?.nodes, catalog.records, loadedSources]);
  const resolvedFunnel = useMemo(() => funnel ? { ...funnel, nodes: funnel.nodes.map(node => projections.get(node.id)?.node || node) } : null, [funnel, projections]);

  const simulationResults = useMemo(
    () => simulateFunnelTraffic(resolvedFunnel, initialTrafficInput),
    [resolvedFunnel, initialTrafficInput],
  );
  const latestObservedPeriod = useMemo(
    () => [...(funnel?.observedPerformance || [])].sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0],
    [funnel?.observedPerformance],
  );
  const diagnostics = useMemo(() => [
    ...(resolvedFunnel ? diagnoseFunnel(resolvedFunnel) : []),
    ...[...projections.entries()].filter(([, projection]) => projection.bindingState === 'missing').map(([nodeId]) => ({
      id: 'binding:' + nodeId, severity: 'warning' as const, title: 'Cadastro vinculado indisponível',
      detail: 'Confira as permissões e o cadastro original ou selecione outro vínculo para esta etapa.', nodeId,
    })),
  ], [resolvedFunnel, projections]);
  const updateInitialTraffic = (value: string) => {
    const initialTraffic = Math.max(0, Math.floor(Number(value) || 0));
    setInitialTrafficInput(initialTraffic);
    setFunnel(previous => previous ? { ...previous, metrics: { initialTraffic, projectedRevenue: previous.metrics?.projectedRevenue || 0, projectedROI: previous.metrics?.projectedROI || 0 } } : null);
  };
  const saveObservedPeriod = (period: import('@/types').FunnelObservedPeriod) => {
    setFunnel(previous => {
      if (!previous) return null;
      const periods = (previous.observedPerformance || []).filter(item => item.periodStart !== period.periodStart || item.periodEnd !== period.periodEnd);
      return { ...previous, observedPerformance: [...periods, period].sort((a, b) => a.periodStart.localeCompare(b.periodStart)).slice(-36) };
    });
    toast.success('Dados observados salvos neste funil.');
  };

  // ── ⌨️ ATALHOS DE TECLADO & NAVEGAÇÃO ESPACIAL ──────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable="true"]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? handleRedo() : handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault(); handleRedo(); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault(); handleSearch(); return;
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setIsSpacePressed(true);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeIds.length > 0) {
          handleDeleteSelectedNodes();
        } else if (selectedConnectionId) {
          handleDeleteSelectedConnection();
        }
      } else if (e.key === 'Escape') {
        if (isFullscreen && (fullscreenPanelsVisible || isContextOpen || isObservedMetricsOpen || isLiveMetricsOpen || isDiagnosticsOpen || isAssistantBriefOpen || versionsOpen || previewSubFunnel || focusMode || isSearchOpen || isConnectionOpen)) {
          handleToggleFullscreenPanels();
        } else if (isFullscreen) {
          handleToggleFullscreen();
        }
        setIsSearchOpen(false);
        setIsConnectionOpen(false);
        setSelectedNodeIds([]);
        setSelectedConnectionId(null);
        setConnectingFromNodeId(null);
        setIsInspectorOpen(false);
        setIsSelectingArea(false);
        setSelectionBox(null);
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        if (selectedNodeIds.length > 0) {
          e.preventDefault();
          handleCopySelection();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        if (copiedNodesBuffer && copiedNodesBuffer.nodes.length > 0) {
          e.preventDefault();
          handlePasteSelection();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        if (selectedNodeIds.length > 0) {
          e.preventDefault();
          handleDuplicateSelection();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        if (funnel && funnel.nodes.length > 0) {
          setFolded(new Set()); setSelectedNodeIds(funnel.nodes.map(n => n.id));
          toast.info(`${funnel.nodes.length} blocos selecionados.`);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 150, y: 100 });
      } else if ((e.ctrlKey || e.metaKey || e.shiftKey) && (e.key === '1' || e.key === '!')) {
        e.preventDefault();
        handleFitToScreen();
      } else if (e.key === 'f' || e.key === 'F') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleToggleFullscreen();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedNodeIds, selectedConnectionId, funnel, isFullscreen, fullscreenPanelsVisible, isContextOpen, isObservedMetricsOpen, isLiveMetricsOpen, isDiagnosticsOpen, isAssistantBriefOpen, versionsOpen, previewSubFunnel, focusMode, copiedNodesBuffer, handleCopySelection, handlePasteSelection, handleDuplicateSelection, handleDeleteSelectedNodes, handleDeleteSelectedConnection, handleFitToScreen, handleToggleFullscreen, handleToggleFullscreenPanels, handleUndo, handleRedo, handleSearch, isSearchOpen, isConnectionOpen]);

  if (loading || !funnel || !projection) {
    return <FunnelEditorLoadingState />;
  }

  const editorContent = (
    <div 
      ref={editorContainerRef}
      onMouseDownCapture={event => {
        if ((event.target as HTMLElement).closest('input,textarea,select,button,a,summary,[contenteditable="true"]')) return;
        gestureHistory.current = true;
        beginHistoryGroup();
      }}
      onFocusCapture={event => { if ((event.target as HTMLElement).matches('input,textarea,select,[contenteditable="true"]')) beginHistoryGroup(); }}
      onBlurCapture={event => { if ((event.target as HTMLElement).matches('input,textarea,select,[contenteditable="true"]')) endHistoryGroup(); }}
      className={`flex flex-col bg-[#050914] text-white overflow-hidden select-none font-sans ${
        isFullscreen ? 'fixed inset-0 z-[999999] w-screen h-screen' : 'flex-1 h-full'
      }`}
    >
      
      {!isFullscreen && <FunnelEditorHeader
        funnel={funnel}
        canvasTool={canvasTool}
        routingStyle={routingStyle}
        focusMode={focusMode}
        isFullscreen={isFullscreen}
        fullscreenPanelsVisible={fullscreenPanelsVisible}
        hasSelectedConnection={selectedConnectionId !== null}
        saving={saving}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSearch={handleSearch}
        onOrganizePhases={handleOrganizePhases}
        onBack={handleBackNavigation}
        onTitleChange={title => setFunnel(prev => prev ? { ...prev, title } : null)}
        onCanvasToolChange={setCanvasTool}
        onRoutingStyleChange={setRoutingStyle}
        onToggleFocus={() => setFocusMode(previous => !previous)}
        onAutoLayout={handleAutoLayout}
        onAddFrame={handleAddFrame}
        onDeleteConnection={handleDeleteSelectedConnection}
        onOpenVersions={handleOpenVersions}
        onSave={() => handleManualSave()}
        onToggleFullscreenPanels={handleToggleFullscreenPanels}
      />}

      {!isFullscreen && !isInspectorOpen && <ProductionPlan
        funnel={funnel}
        onFocus={handleSearchResult}
        onEdit={(nodeId, changes) => setFunnel(previous => previous ? {
          ...previous,
          nodes: previous.nodes.map(node => node.id === nodeId ? { ...node, ...changes } : node),
        } : null)}
      />}

      {isFullscreen && <FunnelFullscreenControls onHideAll={handleToggleFullscreenPanels} onExit={handleToggleFullscreen} options={[
        { label: 'Buscar no funil', active: isSearchOpen, onSelect: handleSearch },
        { label: 'Desfazer', disabled: !canUndo, onSelect: handleUndo },
        { label: 'Refazer', disabled: !canRedo, onSelect: handleRedo },
        { label: 'Organizar por etapas', onSelect: handleOrganizePhases },
        { label: 'Configurar conexão selecionada', disabled: !selectedConnectionId, onSelect: () => { handleToggleFullscreenPanels(); setIsConnectionOpen(true); setFullscreenPanel('connection'); } },
        { label: 'Biblioteca de blocos', active: fullscreenPanel === 'library', onSelect: () => { handleToggleFullscreenPanels(); setFullscreenPanel('library'); setIsLibraryOpen(true); } },
        { label: 'Configurar etapa selecionada', disabled: !selectedNode, active: fullscreenPanel === 'inspector', onSelect: () => { handleToggleFullscreenPanels(); if (selectedNode) handleOpenNodeEditor(selectedNode); } },
        { label: 'Navegação e zoom', active: fullscreenPanel === 'navigation', onSelect: () => { handleToggleFullscreenPanels(); setFullscreenPanel('navigation'); } },
        { label: 'Ações da seleção', disabled: selectedNodeIds.length < 2, active: fullscreenPanel === 'selection', onSelect: () => { handleToggleFullscreenPanels(); setFullscreenPanel('selection'); } },
        { label: 'Contexto do funil', onSelect: () => { handleToggleFullscreenPanels(); setIsContextOpen(true); } },
        { label: 'Dados observados', disabled: masked, onSelect: () => { handleToggleFullscreenPanels(); setIsObservedMetricsOpen(true); } },
        { label: 'Métricas ao vivo', disabled: masked, onSelect: () => { handleToggleFullscreenPanels(); funnel.linkedProductId ? setIsLiveMetricsOpen(true) : setIsContextOpen(true); } },
        { label: 'Projeção de cenário', disabled: masked, active: isSimulationActive, onSelect: () => { handleToggleFullscreenPanels(); setFullscreenPanel('projection'); setIsSimulationActive(true); } },
        { label: 'Revisar funil', onSelect: () => { handleToggleFullscreenPanels(); setIsDiagnosticsOpen(true); } },
        { label: 'Preparar com DaVinci', onSelect: () => { handleToggleFullscreenPanels(); setIsAssistantBriefOpen(true); } },
        { label: 'Versões salvas', onSelect: () => { handleToggleFullscreenPanels(); void handleOpenVersions(); } },
        { label: 'Alternar curvas / linhas ortogonais', onSelect: () => setRoutingStyle(routingStyle === 'bezier' ? 'orthogonal' : 'bezier') },
        { label: focusMode ? 'Desativar foco' : 'Ativar foco', active: focusMode, onSelect: () => setFocusMode(value => !value) },
        { label: 'Organizar blocos automaticamente', onSelect: handleAutoLayout },
        { label: 'Adicionar moldura', onSelect: handleAddFrame },
        { label: saving ? 'Salvando…' : 'Salvar funil', disabled: saving, onSelect: () => { void handleManualSave(); } },
      ]}/>}

      {/* ── CORPO PRINCIPAL DO EDITOR ────────────────────────────────────────────── */}
      <FunnelVersionsDialog open={versionsOpen} versions={versions} loading={versionsLoading} saving={saving} onClose={() => setVersionsOpen(false)} onRestore={version => void handleRestoreVersion(version)} />

      <div className="flex-1 flex overflow-hidden relative">

        {isContextOpen && <FunnelContextDialog orgId={orgId || ''} funnel={funnel} icps={icps} onClose={() => setIsContextOpen(false)} onSave={context => setFunnel(previous => previous ? { ...previous, ...context } : null)}/>}
        {!masked && isObservedMetricsOpen && <FunnelObservedMetricsDialog funnel={funnel} onClose={() => setIsObservedMetricsOpen(false)} onSave={saveObservedPeriod}/>}
        {!masked && isLiveMetricsOpen && funnel.linkedProductId && orgId && <FunnelLiveMetricsDialog orgId={orgId} productId={funnel.linkedProductId} funnelTitle={funnel.title} onClose={() => setIsLiveMetricsOpen(false)}/>}
        <FunnelDiagnosticsDialog open={isDiagnosticsOpen} findings={diagnostics} onClose={() => setIsDiagnosticsOpen(false)} onSelectNode={nodeId => { setFolded(new Set()); setSelectedNodeIds([nodeId]); setIsInspectorOpen(true); setInspectorTab('config'); if (isFullscreen) setFullscreenPanel('inspector'); setIsDiagnosticsOpen(false); }}/>
        {isAssistantBriefOpen && <FunnelAssistantBriefDialog funnel={resolvedFunnel || funnel} onClose={() => setIsAssistantBriefOpen(false)}/>}

        {(!isFullscreen || fullscreenPanel === 'library') && <div className={isFullscreen ? 'absolute inset-x-0 bottom-0 top-16 z-20 pointer-events-none [&>*]:pointer-events-auto' : 'contents'}><FunnelBlockLibrary
          isOpen={isLibraryOpen}
          search={blockSearchQuery}
          openCategories={openCategories}
          onOpenChange={setIsLibraryOpen}
          onSearchChange={setBlockSearchQuery}
          onToggleCategory={category => setOpenCategories(previous => ({
            ...previous,
            [category]: previous[category] === false,
          }))}
          onAddBlock={handleAddBlock}
        /></div>}

        {/* ── ÁREA INFINITA DO CANVAS (GRID INTERATIVO) ────────────────────────── */}
        <div 
          ref={canvasRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onDoubleClick={handleCanvasDoubleClick}
          className={`flex-1 h-full relative overflow-hidden bg-[#050914] select-none ${
            (isHandMode || isSpacePressed) ? 'cursor-grab active:cursor-grabbing' : (
              canvasTool === 'select' ? 'cursor-crosshair' : (isDraggingCanvas ? 'cursor-grabbing' : 'cursor-grab')
            )
          }`}
          style={{
            backgroundImage: `
              radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.04) 0%, transparent 80%),
              radial-gradient(circle, rgba(255, 255, 255, 0.07) 1px, transparent 1px)
            `,
            backgroundSize: `${32 * zoom}px ${32 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`
          }}
        >
          {isSearchOpen && <FunnelSearchPanel nodes={resolvedFunnel?.nodes || []} onSelect={handleSearchResult} onClose={()=>{setIsSearchOpen(false);if(isFullscreen)setFullscreenPanel(null);}}/>}
          {isConnectionOpen && selectedConnectionId && (() => {
            const connection = funnel.connections.find(item=>item.id === selectedConnectionId);
            return connection ? <FunnelConnectionInspector connection={connection} onChange={changes=>updateConnection(connection.id,changes)} onClose={()=>setIsConnectionOpen(false)} onDelete={handleDeleteSelectedConnection}/> : null;
          })()}
          {(!isFullscreen || fullscreenPanel === 'projection') && <div className={`absolute right-4 ${isFullscreen ? 'top-16 max-h-[calc(100%-5rem)] overflow-y-auto' : 'top-4'} z-30 flex max-w-[min(90vw,25rem)] flex-col items-end gap-2`} onMouseDown={event => event.stopPropagation()}>
            {!isFullscreen && <div className="flex flex-wrap justify-end gap-2 rounded-2xl border border-white/10 bg-[#090e1c]/90 p-1.5 shadow-xl backdrop-blur-xl">
              <button type="button" onClick={() => setIsContextOpen(true)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"><Target size={14}/><span>Contexto</span></button>
              <button type="button" onClick={() => setIsAssistantBriefOpen(true)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-violet-200 hover:bg-violet-400/10"><Sparkles size={14}/><span>Preparar com DaVinci</span></button>
              <button type="button" onClick={() => setIsDiagnosticsOpen(true)} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${diagnostics.some(item => item.severity === 'error') ? 'text-rose-200 hover:bg-rose-400/10' : diagnostics.some(item => item.severity === 'warning') ? 'text-amber-100 hover:bg-amber-400/10' : 'text-emerald-200 hover:bg-emerald-400/10'}`}><ClipboardCheck size={14}/><span>Revisar{diagnostics.length ? ` · ${diagnostics.length}` : ''}</span></button>
              <button type="button" disabled={masked} onClick={() => setIsObservedMetricsOpen(true)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-teal-200 hover:bg-teal-400/10"><Activity size={14}/><span>Dados observados</span></button>
              <button type="button" disabled={masked} onClick={() => funnel.linkedProductId ? setIsLiveMetricsOpen(true) : setIsContextOpen(true)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-400/10"><Activity size={14}/><span>Métricas ao vivo</span></button>
              {funnel.linkedProductId && <button type="button" onClick={() => { const params = new URLSearchParams({ product: funnel.linkedProductId || '' }); if (funnel.businessNiche) params.set('niche', funnel.businessNiche); navigate(`/growth?${params.toString()}`); }} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10"><ExternalLink size={14}/><span>Crescimento</span></button>}
              <button type="button" disabled={masked} onClick={() => setIsSimulationActive(active => !active)} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${isSimulationActive ? 'bg-indigo-500/20 text-indigo-200' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}><BarChart3 size={14}/><span>{isSimulationActive ? 'Ocultar projeção' : 'Projeção'}</span></button>
            </div>}
            {isSimulationActive && <div className="w-full max-h-[58dvh] overflow-y-auto overscroll-contain rounded-2xl border border-indigo-400/20 bg-[#090e1c]/90 p-3 text-white shadow-xl backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between"><strong className="text-xs">Projeção de cenário</strong><span className="rounded-full bg-indigo-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-200">Estimativa</span></div>
              <label className="flex items-center justify-between gap-3 text-[11px] text-slate-400">Alcance / impressões iniciais<input type="number" min="0" step="100" value={initialTrafficInput} onChange={event => updateInitialTraffic(event.target.value)} className="w-28 rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-right text-xs text-white"/></label>
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-white/10 pt-2 text-center"><div><small className="block text-[9px] text-slate-500">Receita</small><b className="text-xs">R$ {simulationResults.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</b></div><div><small className="block text-[9px] text-slate-500">Mídia</small><b className="text-xs">R$ {simulationResults.estimatedCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</b></div><div><small className="block text-[9px] text-slate-500">ROAS</small><b className="text-xs">{simulationResults.roas >= 99 ? '—' : simulationResults.roas.toFixed(2) + 'x'}</b></div></div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <button type="button" aria-pressed={animateFlow} className="rounded-lg border border-current/20 px-2 py-1 text-teal-200 motion-reduce:hidden" onClick={()=>setAnimateFlow(value=>!value)}>{animateFlow?'Pausar fluxo':'Animar fluxo'}</button>
                <span className="text-rose-200">{simulationResults.bottleneckIds.length} gargalo(s) · taxa abaixo de 3%</span>
              </div>
              <p className="mt-2 text-[10px] text-slate-400">O calor nos blocos e a largura das linhas indicam volume estimado. O alcance é dividido entre canais e as conversões entre saídas. Configure as taxas para propagar o fluxo.{simulationResults.skippedEdges>0 && ' Retornos e conexões inválidas ficam fora da projeção.'}</p>
              {resolvedFunnel && <FunnelLab funnel={resolvedFunnel} reach={initialTrafficInput}/>}
            </div>}
          </div>}

          {/* Container transformado por Zoom e Pan */}
          <div
            className="absolute inset-0 origin-top-left pointer-events-none"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
            }}
          >

            <FunnelFramesLayer
              frames={funnel.frames || []}
              folded={folded}
              counts={projection.counts}
              onToggle={id=>{
                setSelectedNodeIds([]);
                setSelectedConnectionId(null);
                setFolded(previous=>{
                  const next=new Set(previous);
                  if(next.has(id))next.delete(id);else next.add(id);
                  return next;
                });
              }}
              draggingFrameId={draggingFrameId}
              onFrameMouseDown={handleFrameMouseDown}
              onFrameResizeMouseDown={handleFrameResizeMouseDown}
              onUpdateFrame={handleUpdateFrame}
              onDeleteFrame={handleDeleteFrame}
            />

            <FunnelConnectionLayer
              animate={animateFlow} flow={isSimulationActive ? simulationResults.edgeTraffic : undefined}
              funnel={projection.graph}
              routingStyle={routingStyle}
              selectedConnectionId={selectedConnectionId}
              highlightedConnections={connectedConnectionIds}
              dimUnrelated={Boolean(activeFocusId || focusMode)}
              onLabelChange={(connectionId,label) => updateConnection(connectionId,{label})}
              onSelect={connectionId => {
                handleToggleFullscreenPanels();
                setSelectedConnectionId(connectionId);
                setSelectedNodeIds([]);
                setIsConnectionOpen(true);
                if (isFullscreen) setFullscreenPanel('connection');
              }}
            />

            {/* ── 🧱 RENDERIZAÇÃO DOS NÓS (CARDS) ──────────────────────────────── */}
            {funnel.nodes.map(node => !projection.owners.has(node.id) && (
              <FunnelCanvasNode
                key={node.id}
                node={projections.get(node.id)?.node || node}
                zoom={zoom}
                focused={searchHighlight?.id === node.id}
                linkedRecord={projections.get(node.id)?.record}
                bindingState={projections.get(node.id)?.bindingState}
                isSelected={selectedNodeIds.includes(node.id)}
                isConnectingSource={connectingFromNodeId === node.id}
                isBottleneck={isSimulationActive && simulationResults.bottleneckIds.includes(node.id)}
                heat={isSimulationActive ? Math.min(1,(simulationResults.trafficMap[node.id] || 0)/Math.max(initialTrafficInput,1)) : 0}
                calculatedTraffic={simulationResults.trafficMap[node.id] || 0}
                observedMetrics={masked || isFullscreen && !fullscreenPanelsVisible ? undefined : latestObservedPeriod?.nodes[node.id]}
                shouldDim={Boolean((activeFocusId || focusMode) && !connectedNodeIds.has(node.id) && !selectedNodeIds.includes(node.id))}
                isSimulationActive={isSimulationActive}
                linkedICP={node.subType === 'icp_persona' ? projections.get(node.id)?.record?.icp : undefined}
                linkedTarget={node.subType === 'linked_funnel' && projections.get(node.id)?.bindingState === 'linked' ? availableFunnels.find(target => target.id === node.linkedFunnelId) : undefined}
                onHover={setHoveredNodeId}
                onMouseDown={handleNodeMouseDown}
                onOpenEditor={handleOpenNodeEditor}
                onStartConnection={handleStartConnection}
                onInspectSubFunnel={handleInspectSubFunnel}
                onUpdateNode={updateCanvasNode}
                onRemoveNode={removeCanvasNode}
              />
            ))}

            {/* ── 🟦 RETÂNGULO VISUAL DE SELEÇÃO POR ÁREA (MARQUEE BOX) ───────── */}
            {isSelectingArea && selectionBox && (() => {
              const minX = Math.min(selectionBox.startX, selectionBox.currentX);
              const maxX = Math.max(selectionBox.startX, selectionBox.currentX);
              const minY = Math.min(selectionBox.startY, selectionBox.currentY);
              const maxY = Math.max(selectionBox.startY, selectionBox.currentY);

              return (
                <div
                  style={{
                    left: `${minX}px`,
                    top: `${minY}px`,
                    width: `${maxX - minX}px`,
                    height: `${maxY - minY}px`
                  }}
                  className="absolute border-2 border-indigo-500 border-dashed bg-indigo-500/10 rounded-xl pointer-events-none z-40 backdrop-blur-[1px]"
                />
              );
            })()}

          </div>

          {/* ── ⚡ BARRA FLUTUANTE DE AÇÃO EM GRUPO (MULTI-SELECTION TOOLBAR) ────── */}
          {(!isFullscreen || fullscreenPanel === 'selection') && selectedNodeIds.length >= 2 && <FunnelSelectionToolbar selectedNodeIds={selectedNodeIds} handleCreateFrameAroundSelection={handleCreateFrameAroundSelection} handleDuplicateSelection={handleDuplicateSelection} handleCopySelection={handleCopySelection} handleAlignNodes={handleAlignNodes} handleDeleteSelectedNodes={handleDeleteSelectedNodes} setSelectedNodeIds={setSelectedNodeIds}/>}

          {(!isFullscreen || fullscreenPanel === 'navigation') && isMinimapOpen && (
            <FunnelMinimap funnel={funnel} canvasRef={canvasRef} pan={pan} zoom={zoom}
              onPan={setPan} onClose={() => setIsMinimapOpen(false)} />
          )}

          {(!isFullscreen || fullscreenPanel === 'navigation') && <FunnelCanvasToolbar
            canvasTool={canvasTool}
            setCanvasTool={setCanvasTool}
            isHandMode={isHandMode}
            setIsHandMode={setIsHandMode}
            zoom={zoom}
            setZoom={setZoom}
            handleFitToScreen={handleFitToScreen}
            isMinimapOpen={isMinimapOpen}
            setIsMinimapOpen={setIsMinimapOpen}
            isFullscreen={isFullscreen}
            toggleFullscreen={handleToggleFullscreen}
          />}

        </div>

        {(!isFullscreen || fullscreenPanel === 'inspector') && <div className={isFullscreen ? 'absolute inset-x-0 bottom-0 top-16 z-20 pointer-events-none [&>*]:pointer-events-auto' : 'contents'}><FunnelNodeInspector
          activeNode={nodeEditDraft || selectedNode}
          dataCatalog={catalog}
          loadedSources={loadedSources}
          availableFunnels={availableFunnels}
          icps={icps}
          isOpen={isInspectorOpen}
          tab={inspectorTab}
          newChecklistText={newChecklistText}
          onChecklistTextChange={setNewChecklistText}
          onTabChange={setInspectorTab}
          onDraftChange={setNodeEditDraft}
          onUpdateField={updateDraftField}
          onInspectSubFunnel={handleInspectSubFunnel}
          onSave={handleSaveNodeDraft}
          onCancel={handleCancelNodeDraft}
        /></div>}

        {(!isFullscreen || fullscreenPanelsVisible) && previewSubFunnel && (
          <SubFunnelPreview funnel={previewSubFunnel} onClose={() => setPreviewSubFunnel(null)} />
        )}

        {/* ── 💾 MODAL DE CONFIRMAÇÃO PARA SALVAR RASCUNHO AO SAIR ── */}
        {showExitModal && <FunnelExitDialog setShowExitModal={setShowExitModal} isNew={isNew} handleManualSave={handleManualSave} saving={saving} handleDiscardAndExit={handleDiscardAndExit} discarding={discarding}/>}

      </div>
    </div>
  );

  return isFullscreen ? createPortal(editorContent, document.body) : editorContent;
}

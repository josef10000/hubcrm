import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import type { FunnelBlueprint, FunnelConnection, FunnelFrame, FunnelNode } from '@/types';

interface CopiedFunnelSelection { nodes: FunnelNode[]; connections: FunnelConnection[] }
interface FunnelSelectionControllerParams {
  funnel: FunnelBlueprint | null;
  setFunnel: React.Dispatch<React.SetStateAction<FunnelBlueprint | null>>;
  selectedNodeIds: string[];
  setSelectedNodeIds: React.Dispatch<React.SetStateAction<string[]>>;
  hoveredNodeId: string | null;
  copiedNodesBuffer: CopiedFunnelSelection | null;
  setCopiedNodesBuffer: React.Dispatch<React.SetStateAction<CopiedFunnelSelection | null>>;
  setNodeEditDraft: React.Dispatch<React.SetStateAction<FunnelNode | null>>;
  setIsInspectorOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useFunnelSelectionController({
  funnel, setFunnel, selectedNodeIds, setSelectedNodeIds, hoveredNodeId,
  copiedNodesBuffer, setCopiedNodesBuffer, setNodeEditDraft, setIsInspectorOpen,
}: FunnelSelectionControllerParams) {
  // ── 📋 CLIPBOARD & DUPLICAÇÃO DE BLOCOS (CTRL+C / CTRL+V / CTRL+D) ─────────
  const handleCopySelection = useCallback(() => {
    if (!funnel || selectedNodeIds.length === 0) {
      toast.info('Selecione um ou mais blocos para copiar.');
      return;
    }
    const nodesToCopy = funnel.nodes.filter(n => selectedNodeIds.includes(n.id));
    const internalConnections = funnel.connections.filter(
      c => selectedNodeIds.includes(c.fromNodeId) && selectedNodeIds.includes(c.toNodeId)
    );
    setCopiedNodesBuffer({ nodes: nodesToCopy, connections: internalConnections });
    toast.info(`📋 ${nodesToCopy.length} ${nodesToCopy.length === 1 ? 'bloco copiado' : 'blocos copiados'}! Pressione Ctrl+V para colar.`);
  }, [funnel, selectedNodeIds]);

  const handlePasteSelection = useCallback((customOffset?: { x: number; y: number }) => {
    if (!funnel || !copiedNodesBuffer || copiedNodesBuffer.nodes.length === 0) {
      toast.info('Nenhum bloco copiado para colar.');
      return;
    }

    const idMap: Record<string, string> = {};
    const timestamp = Date.now();

    copiedNodesBuffer.nodes.forEach((node, idx) => {
      idMap[node.id] = `node_${timestamp}_${idx}_${Math.random().toString(36).substr(2, 5)}`;
    });

    const offsetX = customOffset?.x ?? 50;
    const offsetY = customOffset?.y ?? 50;

    const clonedNodes: FunnelNode[] = copiedNodesBuffer.nodes.map(n => ({
      ...n,
      id: idMap[n.id],
      x: n.x + offsetX,
      y: n.y + offsetY
    }));

    const clonedConnections: FunnelConnection[] = copiedNodesBuffer.connections.map((c, idx) => ({
      ...c,
      id: `conn_${timestamp}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
      fromNodeId: idMap[c.fromNodeId],
      toNodeId: idMap[c.toNodeId]
    }));

    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        nodes: [...prev.nodes, ...clonedNodes],
        connections: [...prev.connections, ...clonedConnections]
      };
    });

    // Selecionar os novos nós colados para facilitar o arraste imediato
    const newSelectedIds = Object.values(idMap);
    setSelectedNodeIds(newSelectedIds);
    toast.success(`📋 ${clonedNodes.length} ${clonedNodes.length === 1 ? 'bloco colado' : 'blocos colados'} com sucesso!`);
  }, [funnel, copiedNodesBuffer]);

  const handleDuplicateSelection = useCallback(() => {
    if (!funnel || selectedNodeIds.length === 0) return;
    const nodesToCopy = funnel.nodes.filter(n => selectedNodeIds.includes(n.id));
    if (nodesToCopy.length === 0) return;

    const internalConnections = funnel.connections.filter(
      c => selectedNodeIds.includes(c.fromNodeId) && selectedNodeIds.includes(c.toNodeId)
    );
    const idMap: Record<string, string> = {};
    const timestamp = Date.now();

    nodesToCopy.forEach((node, idx) => {
      idMap[node.id] = `node_${timestamp}_${idx}_${Math.random().toString(36).substr(2, 5)}`;
    });

    const clonedNodes: FunnelNode[] = nodesToCopy.map(n => ({
      ...n,
      id: idMap[n.id],
      x: n.x + 50,
      y: n.y + 50
    }));

    const clonedConnections: FunnelConnection[] = internalConnections.map((c, idx) => ({
      ...c,
      id: `conn_${timestamp}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
      fromNodeId: idMap[c.fromNodeId],
      toNodeId: idMap[c.toNodeId]
    }));

    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        nodes: [...prev.nodes, ...clonedNodes],
        connections: [...prev.connections, ...clonedConnections]
      };
    });

    setSelectedNodeIds(Object.values(idMap));
    toast.success(`✨ ${clonedNodes.length} ${clonedNodes.length === 1 ? 'bloco duplicado' : 'blocos duplicados'}!`);
  }, [funnel, selectedNodeIds]);

  // ── 🔍 DESTAQUE INTELIGENTE DE TRILHA (SMART DIMMING) ────────────────────
  const activeFocusId = hoveredNodeId || (selectedNodeIds.length === 1 ? selectedNodeIds[0] : null);

  const { connectedNodeIds, connectedConnectionIds } = useMemo(() => {
    if (!activeFocusId || !funnel) {
      return { connectedNodeIds: new Set<string>(), connectedConnectionIds: new Set<string>() };
    }
    const nodeSet = new Set<string>([activeFocusId]);
    const connSet = new Set<string>();

    funnel.connections.forEach(c => {
      if (c.fromNodeId === activeFocusId) {
        nodeSet.add(c.toNodeId);
        connSet.add(c.id);
      }
      if (c.toNodeId === activeFocusId) {
        nodeSet.add(c.fromNodeId);
        connSet.add(c.id);
      }
    });

    return { connectedNodeIds: nodeSet, connectedConnectionIds: connSet };
  }, [activeFocusId, funnel]);

  // ── 📦 GESTÃO DE GRUPOS & AÇÕES EM LOTE ───────────────────────────────────
  const handleDeleteSelectedNodes = () => {
    if (selectedNodeIds.length === 0 || !funnel) return;
    const count = selectedNodeIds.length;
    setFunnel(prev => {
      if (!prev) return null;
      return {
        ...prev,
        nodes: prev.nodes.filter(n => !selectedNodeIds.includes(n.id)),
        connections: prev.connections.filter(c => !selectedNodeIds.includes(c.fromNodeId) && !selectedNodeIds.includes(c.toNodeId))
      };
    });
    setSelectedNodeIds([]);
    setNodeEditDraft(null);
    setIsInspectorOpen(false);
    toast.success(`${count} ${count === 1 ? 'bloco removido' : 'blocos removidos'} com sucesso!`);
  };

  const handleCreateFrameAroundSelection = () => {
    if (!funnel || selectedNodeIds.length === 0) return;
    const selectedNodes = funnel.nodes.filter(n => selectedNodeIds.includes(n.id));
    if (selectedNodes.length === 0) return;

    const minX = Math.min(...selectedNodes.map(n => n.x)) - 30;
    const minY = Math.min(...selectedNodes.map(n => n.y)) - 55;
    const maxX = Math.max(...selectedNodes.map(n => n.x + (n.subType === 'sticky_note' ? 256 : 224))) + 30;
    const maxY = Math.max(...selectedNodes.map(n => n.y + (n.subType === 'sticky_note' ? 200 : 90))) + 30;

    const newFrame: FunnelFrame = {
      id: `frame_${Date.now()}`,
      title: `Área (${selectedNodes.length} blocos)`,
      color: 'indigo',
      x: Math.round(minX),
      y: Math.round(minY),
      width: Math.max(300, Math.round(maxX - minX)),
      height: Math.max(200, Math.round(maxY - minY))
    };

    setFunnel(prev => prev ? {
      ...prev,
      frames: [...(prev.frames || []), newFrame]
    } : null);

    toast.success('📦 Moldura criada automaticamente ao redor dos blocos selecionados!');
  };

  const handleAlignNodes = (type: 'horizontal' | 'vertical' | 'left' | 'top') => {
    if (!funnel || selectedNodeIds.length < 2) return;
    const selectedNodes = funnel.nodes.filter(n => selectedNodeIds.includes(n.id));
    if (selectedNodes.length < 2) return;

    const isHoriz = type === 'horizontal' || type === 'top';
    const sorted = [...selectedNodes].sort((a, b) => isHoriz ? a.x - b.x : a.y - b.y);
    const avgCross = Math.round(sorted.reduce((acc, n) => acc + (isHoriz ? n.y : n.x), 0) / sorted.length);
    let curPos = isHoriz ? sorted[0].x : sorted[0].y;
    const coords: Record<string, { x: number; y: number }> = {};

    sorted.forEach(n => {
      const size = isHoriz
        ? (n.subType === 'sticky_note' ? 256 : (n.subType === 'icp_persona' ? 240 : 224))
        : (n.subType === 'sticky_note' ? 200 : (n.subType === 'icp_persona' ? 120 : 90));
      coords[n.id] = isHoriz ? { x: curPos, y: avgCross } : { x: avgCross, y: curPos };
      curPos += size + (isHoriz ? 80 : 45);
    });

    setFunnel(prev => prev ? { ...prev, nodes: prev.nodes.map(n => coords[n.id] ? { ...n, ...coords[n.id] } : n) } : null);
    toast.success(`Blocos organizados em ${isHoriz ? 'linha horizontal' : 'coluna vertical'} com espaçamento harmônico!`);
  };

  return {
    handleCopySelection,
    handlePasteSelection,
    handleDuplicateSelection,
    activeFocusId,
    connectedNodeIds,
    connectedConnectionIds,
    handleDeleteSelectedNodes,
    handleCreateFrameAroundSelection,
    handleAlignNodes,
  };
}

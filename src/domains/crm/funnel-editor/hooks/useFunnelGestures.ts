import React, { useState, useRef, useEffect, useCallback, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import type { FunnelBlueprint, FunnelNode, FunnelFrame, FunnelConnection } from '@/types';
interface Options { hiddenNodes?:ReadonlyMap<string,FunnelFrame>; funnel: FunnelBlueprint | null; setFunnel: Dispatch<SetStateAction<FunnelBlueprint | null>>; isHandMode: boolean; isSpacePressed: boolean; isInspectorOpen: boolean; nodeEditDraft: FunnelNode | null; setIsInspectorOpen: (open: boolean) => void; handleFitToScreen: () => void }
export function useFunnelGestures({ hiddenNodes, funnel, setFunnel, isHandMode, isSpacePressed, isInspectorOpen, nodeEditDraft, setIsInspectorOpen, handleFitToScreen }: Options) {
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  // Ferramenta de Canvas (Pan vs Seleção por Área)
  const [canvasTool, setCanvasTool] = useState<'pan' | 'select'>('pan');
  const [isSelectingArea, setIsSelectingArea] = useState(false);
  const [selectionBox, setSelectionBox] = useState<{ startX: number; startY: number; currentX: number; currentY: number } | null>(null);

  // Modo de Conexão de Nós
  const [connectingFromNodeId, setConnectingFromNodeId] = useState<string | null>(null);

  // Zoom e Pan da Tela Infinita
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 150, y: 100 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Arraste em Lote / Grupo de Nós
  const [isDraggingGroup, setIsDraggingGroup] = useState(false);
  const [draggingGroupOffsets, setDraggingGroupOffsets] = useState<Record<string, { x: number; y: number }>>({});

  // Arraste e Redimensionamento de Molduras (Frames)
  const [draggingFrameId, setDraggingFrameId] = useState<string | null>(null);
  const [frameDragOffset, setFrameDragOffset] = useState({ x: 0, y: 0 });
  const [resizingFrameId, setResizingFrameId] = useState<string | null>(null);
  const [frameResizeStart, setFrameResizeStart] = useState<{ x: number; y: number; initialWidth: number; initialHeight: number }>({ x: 0, y: 0, initialWidth: 480, initialHeight: 320 });

  const canvasRef = useRef<HTMLDivElement>(null);
  const funnelRef = useRef<FunnelBlueprint | null>(null);
  useEffect(() => {
    funnelRef.current = funnel;
  }, [funnel]);

  const getCanvasCoordinates = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current) return { x: (clientX - pan.x) / zoom, y: (clientY - pan.y) / zoom };
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom
    };
  }, [pan.x, pan.y, zoom]);

  // ── 🖱️ CONTROLES DO CANVAS (SUPER ZOOM CENTRADO NO CURSOR & PAN) ─────────
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.ctrlKey || e.metaKey ? 1.15 : 1.08;
    const newZoom = Math.max(0.1, Math.min(3.0, e.deltaY < 0 ? zoom * zoomFactor : zoom / zoomFactor));

    if (Math.abs(newZoom - zoom) < 0.001) return;

    // Fórmula matemática de Ancoragem no Cursor (Figma / Miro)
    const worldX = (mouseX - pan.x) / zoom;
    const worldY = (mouseY - pan.y) / zoom;

    const newPanX = mouseX - worldX * newZoom;
    const newPanY = mouseY - worldY * newZoom;

    setZoom(Number(newZoom.toFixed(2)));
    setPan({ x: Math.round(newPanX), y: Math.round(newPanY) });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Apenas responde a cliques do botão esquerdo ou do meio
    if (e.button !== 0 && e.button !== 1) return;

    // Se estiver no modo mãozinha, segurar espaço, clicar com botão do meio ou clicar no fundo do canvas
    if (isHandMode || isSpacePressed || e.button === 1 || e.target === canvasRef.current || (e.target as HTMLElement).classList.contains('canvas-background')) {
      const coords = getCanvasCoordinates(e.clientX, e.clientY);
      const canvasX = coords.x;
      const canvasY = coords.y;

      if (!isHandMode && !isSpacePressed && e.button !== 1 && (e.shiftKey || canvasTool === 'select')) {
        // Iniciar Seleção por Retângulo (Marquee)
        setIsSelectingArea(true);
        setSelectionBox({
          startX: canvasX,
          startY: canvasY,
          currentX: canvasX,
          currentY: canvasY
        });
        if (!e.shiftKey) {
          setSelectedNodeIds([]);
        }
        setSelectedConnectionId(null);
      } else {
        // Pan do Canvas
        setIsDraggingCanvas(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        if (!isHandMode && !isSpacePressed && !e.ctrlKey && !e.metaKey && e.button !== 1) {
          setSelectedNodeIds([]);
          setSelectedConnectionId(null);
          setConnectingFromNodeId(null);
          if (isInspectorOpen && !nodeEditDraft) {
            setIsInspectorOpen(false);
          }
        }
      }
    }
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).classList.contains('canvas-background')) {
      handleFitToScreen();
    }
  };

  // Listener global de mouse para movimentação, seleção em área e arraste a 60fps fluido
  useEffect(() => {
    if (!isDraggingGroup && !isDraggingCanvas && !draggingFrameId && !resizingFrameId && !isSelectingArea) return;

    let animFrameId: number;

    const handleWindowMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(animFrameId);
      animFrameId = requestAnimationFrame(() => {
        const coords = getCanvasCoordinates(e.clientX, e.clientY);
        const canvasX = coords.x;
        const canvasY = coords.y;

        if (isSelectingArea && selectionBox) {
          setSelectionBox(prev => prev ? { ...prev, currentX: canvasX, currentY: canvasY } : null);

          const minX = Math.min(selectionBox.startX, canvasX);
          const maxX = Math.max(selectionBox.startX, canvasX);
          const minY = Math.min(selectionBox.startY, canvasY);
          const maxY = Math.max(selectionBox.startY, canvasY);

          const currentFunnel = funnelRef.current;
          if (currentFunnel) {
            const boxedIds = currentFunnel.nodes.filter(n => {
              if(hiddenNodes?.has(n.id))return false;
              const w = n.subType === 'sticky_note' ? 256 : (n.subType === 'icp_persona' ? 240 : 224);
              const h = n.subType === 'sticky_note' ? 200 : (n.subType === 'icp_persona' ? 140 : 100);
              return n.x + w >= minX && n.x <= maxX && n.y + h >= minY && n.y <= maxY;
            }).map(n => n.id);

            setSelectedNodeIds(boxedIds);
          }
        } else if (isDraggingCanvas) {
          setPan({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
          });
        } else if (isDraggingGroup && Object.keys(draggingGroupOffsets).length > 0) {
          setFunnel(prev => {
            if (!prev) return null;
            return {
              ...prev,
              nodes: prev.nodes.map(n => {
                const offset = draggingGroupOffsets[n.id];
                if (offset) {
                  return {
                    ...n,
                    x: Math.round(canvasX - offset.x),
                    y: Math.round(canvasY - offset.y)
                  };
                }
                return n;
              })
            };
          });
        } else if (draggingFrameId) {
          const currentX = Math.round(canvasX - frameDragOffset.x);
          const currentY = Math.round(canvasY - frameDragOffset.y);

          setFunnel(prev => {
            if (!prev) return null;
            return {
              ...prev,
              frames: (prev.frames || []).map(f => f.id === draggingFrameId ? { ...f, x: currentX, y: currentY } : f)
            };
          });
        } else if (resizingFrameId) {
          const newWidth = Math.max(220, Math.round(frameResizeStart.initialWidth + (canvasX - frameResizeStart.x)));
          const newHeight = Math.max(140, Math.round(frameResizeStart.initialHeight + (canvasY - frameResizeStart.y)));

          setFunnel(prev => {
            if (!prev) return null;
            return {
              ...prev,
              frames: (prev.frames || []).map(f => f.id === resizingFrameId ? { ...f, width: newWidth, height: newHeight } : f)
            };
          });
        }
      });
    };

    const handleWindowMouseUp = () => {
      setIsDraggingCanvas(false);
      setIsDraggingGroup(false);
      setDraggingGroupOffsets({});
      setDraggingFrameId(null);
      setResizingFrameId(null);
      setIsSelectingArea(false);
      setSelectionBox(null);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [isDraggingGroup, isDraggingCanvas, draggingFrameId, resizingFrameId, isSelectingArea, selectionBox, dragStart, pan, zoom, draggingGroupOffsets, frameDragOffset, frameResizeStart, getCanvasCoordinates, hiddenNodes]);

  const handleFrameMouseDown = (e: React.MouseEvent, frame: FunnelFrame) => {
    e.stopPropagation();
    if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).closest('button')) return;
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    setFrameDragOffset({
      x: coords.x - frame.x,
      y: coords.y - frame.y
    });
    setDraggingFrameId(frame.id);
  };

  const handleFrameResizeMouseDown = (e: React.MouseEvent, frame: FunnelFrame) => {
    e.stopPropagation();
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    setFrameResizeStart({
      x: coords.x,
      y: coords.y,
      initialWidth: frame.width,
      initialHeight: frame.height
    });
    setResizingFrameId(frame.id);
  };

  const handleStartConnection = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (!connectingFromNodeId) {
      setConnectingFromNodeId(nodeId);
      toast.info('Clique no bloco de destino para conectar.');
    } else if (connectingFromNodeId === nodeId) {
      setConnectingFromNodeId(null);
    } else {
      // Cria a conexão
      const exists = funnel?.connections.some(
        c => c.fromNodeId === connectingFromNodeId && c.toNodeId === nodeId
      );
      if (!exists && funnel) {
        const fromNode = funnel.nodes.find(n => n.id === connectingFromNodeId);
        const toNode = funnel.nodes.find(n => n.id === nodeId);
        
        let defaultIntent: 'conversion' | 'recovery' | 'loop' | 'upsell' | 'neutral' = 'neutral';
        if (fromNode?.type === 'traffic' || toNode?.type === 'offer') defaultIntent = 'conversion';
        if (fromNode?.subType === 'email_seq' || fromNode?.subType === 'remarketing') defaultIntent = 'recovery';
        if (toNode?.subType === 'upsell' || toNode?.subType === 'order_bump') defaultIntent = 'upsell';

        const newConn: FunnelConnection = {
          id: `conn-${Date.now()}`,
          fromNodeId: connectingFromNodeId,
          toNodeId: nodeId,
          style: 'solid',
          intent: defaultIntent
        };
        setFunnel(prev => prev ? { ...prev, connections: [...prev.connections, newConn] } : null);
        toast.success('Blocos conectados!');
      }
      setConnectingFromNodeId(null);
    }
  };

  const handleNodeMouseDown = (e: React.MouseEvent, node: FunnelNode) => {
    e.stopPropagation();
    if (connectingFromNodeId && connectingFromNodeId !== node.id) {
      handleStartConnection(e, node.id);
      return;
    }

    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    const canvasX = coords.x;
    const canvasY = coords.y;

    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      // Multi-seleção com clique
      setSelectedNodeIds(prev => 
        prev.includes(node.id) ? prev.filter(id => id !== node.id) : [...prev, node.id]
      );
    } else {
      // Se clicou num nó já selecionado no grupo, preserva o grupo para permitir o arraste conjunto!
      let currentSelection = selectedNodeIds;
      if (!selectedNodeIds.includes(node.id)) {
        currentSelection = [node.id];
        setSelectedNodeIds([node.id]);
      }
      setSelectedConnectionId(null);

      // Prepara offsets de arraste do grupo
      if (funnel) {
        const offsets: Record<string, { x: number; y: number }> = {};
        currentSelection.forEach(nId => {
          const target = funnel.nodes.find(n => n.id === nId);
          if (target) {
            offsets[nId] = {
              x: canvasX - target.x,
              y: canvasY - target.y
            };
          }
        });
        setDraggingGroupOffsets(offsets);
        setIsDraggingGroup(true);
      }
    }
  };

  return { draggingFrameId, selectedNodeIds, setSelectedNodeIds, selectedConnectionId, setSelectedConnectionId, canvasTool, setCanvasTool, isSelectingArea, setIsSelectingArea, selectionBox, setSelectionBox, connectingFromNodeId, setConnectingFromNodeId, zoom, setZoom, pan, setPan, isDraggingCanvas, setIsDraggingCanvas, canvasRef, funnelRef, getCanvasCoordinates, handleWheel, handleMouseDown, handleCanvasDoubleClick, handleFrameMouseDown, handleFrameResizeMouseDown, handleStartConnection, handleNodeMouseDown };
}

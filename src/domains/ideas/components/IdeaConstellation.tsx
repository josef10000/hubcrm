import { useEffect, useRef } from 'react';
import type { StudioGraphNode } from '../studioGraph';

const colors = ['#64e6d1', '#8da7ff', '#efa8d7', '#ffc978', '#a9e48d', '#b5a0ff'];
type Node = { id: string; x: number; y: number; vx: number; vy: number; radius: number; color: string };
const kindColors: Record<string, string> = { idea: '#64e6d1', product: '#f7b955', icp: '#70a4ff', 'offer-blueprint': '#be9cff', funnel: '#ff8a75', creative: '#f18bc8', canvas: '#73d6bd', checkout: '#a6db73' };
export type GraphBackdrop = 'deep' | 'black' | 'paper';

export function IdeaConstellation({ ideas, selectedId, onSelect, backdrop = 'deep' }: { ideas: StudioGraphNode[]; selectedId: string; onSelect: (id: string) => void; backdrop?: GraphBackdrop }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ideasRef = useRef(ideas); const selectedRef = useRef(selectedId); const callbackRef = useRef(onSelect);
  const backdropRef = useRef(backdrop);
  const nodesRef = useRef<Node[]>([]); const viewRef = useRef({ scale: 1, x: 0, y: 0 });
  useEffect(() => { ideasRef.current = ideas; }, [ideas]); useEffect(() => { selectedRef.current = selectedId; }, [selectedId]); useEffect(() => { callbackRef.current = onSelect; }, [onSelect]); useEffect(() => { backdropRef.current = backdrop; }, [backdrop]);
  useEffect(() => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d'); if (!canvas || !ctx) return;
    let width = 0, height = 0, frame = 0, dragging: string | 'pan' | null = null, last = { x: 0, y: 0 };
    const resize = () => { const rect = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2); width = rect.width; height = rect.height; canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    const seed = (id: string) => [...id].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
    const tick = () => {
      const current = ideasRef.current; const existing = new Map(nodesRef.current.map(n => [n.id, n]));
      nodesRef.current = current.map((idea, i) => existing.get(idea.id) ?? (() => { const a = seed(idea.id) / 4294967295 * Math.PI * 2; const r = Math.max(42, Math.min(width, height) * .39) * Math.sqrt((i + .5) / Math.max(current.length, 1)); return { id: idea.id, x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, radius: idea.id === selectedRef.current ? 17 : 12, color: kindColors[(idea as StudioGraphNode).nodeKind] || colors[seed(idea.id) % colors.length] }; })());
      const nodes = nodesRef.current; const byId = new Map(nodes.map(n => [n.id, n])); const ideaById = new Map(current.map(idea => [idea.id, idea]));
      const cellSize = 190;
      const buckets = new Map<string, Node[]>();
      for (const currentNode of nodes) {
        const cellX = Math.floor(currentNode.x / cellSize), cellY = Math.floor(currentNode.y / cellSize), cellKey = `${cellX}:${cellY}`;
        const bucket = buckets.get(cellKey) || []; bucket.push(currentNode); buckets.set(cellKey, bucket);
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]; a.vx += -a.x * .00045; a.vy += -a.y * .00045;
        const cellX = Math.floor(a.x / cellSize), cellY = Math.floor(a.y / cellSize);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
          for (const b of buckets.get(`${cellX + ox}:${cellY + oy}`) || []) {
            if (b.id <= a.id) continue;
            const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy || .1, d = Math.sqrt(d2);
            if (d < cellSize) { const f = 3000 / d2; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
          }
        }
      }
      for (const idea of current) for (const relation of idea.relations) { const a = byId.get(idea.id), b = byId.get(relation.id); if (!a || !b || idea.id > relation.id) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, rest = Math.max(115, Math.min(width, height) * .28), f = (d - rest) * .0024; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
      for (const node of nodes) { if (node.id !== dragging) { node.vx *= .88; node.vy *= .88; node.x += node.vx; node.y += node.vy; } node.radius = node.id === selectedRef.current ? 17 : 12; }
      ctx.clearRect(0, 0, width, height); const view = viewRef.current;
      const theme = backdropRef.current;
      if (theme === 'paper') {
        ctx.fillStyle = '#e9e2d2'; ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(73,83,84,.09)'; ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
        for (let y = 0; y < height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
        const wash = ctx.createRadialGradient(width * .5, height * .45, 20, width * .5, height * .5, Math.max(width, height) * .7); wash.addColorStop(0, 'rgba(255,255,255,.42)'); wash.addColorStop(1, 'rgba(130,112,82,.08)'); ctx.fillStyle = wash; ctx.fillRect(0, 0, width, height);
      } else if (theme === 'black') {
        ctx.fillStyle = '#030405'; ctx.fillRect(0, 0, width, height);
        for (let i = 0; i < 86; i++) { const x = (i * 127.7) % width, y = (i * 79.3) % height; ctx.fillStyle = `rgba(193,218,230,${i % 4 === 0 ? .22 : .08})`; ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1); }
        const halo = ctx.createRadialGradient(width * .5, height * .48, 4, width * .5, height * .48, Math.max(width, height) * .6); halo.addColorStop(0, 'rgba(33,86,87,.2)'); halo.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = halo; ctx.fillRect(0, 0, width, height);
      } else {
        const bg = ctx.createRadialGradient(width * .5, height * .46, 10, width * .5, height * .5, Math.max(width, height) * .72); bg.addColorStop(0, '#13263b'); bg.addColorStop(1, '#080f1b'); ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
      }
      ctx.save(); ctx.translate(width / 2 + view.x, height / 2 + view.y); ctx.scale(view.scale, view.scale);
      for (const idea of current) for (const relation of idea.relations) { const a = byId.get(idea.id), b = byId.get(relation.id); if (!a || !b || idea.id > relation.id) continue; const focus = idea.id === selectedRef.current || relation.id === selectedRef.current; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = focus ? 'rgba(58,196,177,.82)' : theme === 'paper' ? 'rgba(45,61,70,.2)' : 'rgba(139,166,199,.2)'; ctx.lineWidth = focus ? 2 : 1; ctx.stroke(); }
      for (const node of nodes) { const idea = ideaById.get(node.id); if (!idea) continue; ctx.shadowBlur = node.id === selectedRef.current ? 28 : 15; ctx.shadowColor = node.color; ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fillStyle = node.id === selectedRef.current ? node.color : `${node.color}b8`; ctx.fill(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(node.x, node.y, node.radius + 4, 0, Math.PI * 2); ctx.strokeStyle = node.id === selectedRef.current ? `${node.color}88` : `${node.color}24`; ctx.stroke(); ctx.font = `${node.id === selectedRef.current ? '600 13px' : '500 11px'} Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = theme === 'paper' ? '#23313a' : '#eef5ff'; const label = idea.title.length > 24 ? idea.title.slice(0, 23) + '…' : idea.title; ctx.fillText(label || 'Ideia sem título', node.x, node.y + node.radius + 18); }
      ctx.restore(); frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), v = viewRef.current; return { x: (e.clientX - r.left - width / 2 - v.x) / v.scale, y: (e.clientY - r.top - height / 2 - v.y) / v.scale }; };
    const down = (e: PointerEvent) => { const p = point(e); const n = [...nodesRef.current].reverse().find(node => Math.hypot(node.x - p.x, node.y - p.y) < node.radius + 10); dragging = n?.id ?? 'pan'; if (n) callbackRef.current(n.id); last = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!dragging) return; if (dragging === 'pan') { viewRef.current.x += e.clientX - last.x; viewRef.current.y += e.clientY - last.y; } else { const n = nodesRef.current.find(node => node.id === dragging); if (n) { const p = point(e); n.x = p.x; n.y = p.y; n.vx = n.vy = 0; } } last = { x: e.clientX, y: e.clientY }; };
    const up = () => { dragging = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); viewRef.current.scale = Math.max(.45, Math.min(2.5, viewRef.current.scale * (e.deltaY < 0 ? 1.08 : .92))); };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); };
  }, []);
  return <canvas ref={canvasRef} className="h-full w-full touch-none cursor-grab active:cursor-grabbing" aria-label="Grafo de ideias: arraste os nós para explorar, clique para abrir e arraste o fundo para mover o mapa" />;
}

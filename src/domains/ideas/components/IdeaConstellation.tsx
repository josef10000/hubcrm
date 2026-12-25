import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type { StudioGraphNode } from '../studioGraph';

const colors = ['#64e6d1', '#8da7ff', '#efa8d7', '#ffc978', '#a9e48d', '#b5a0ff'];
type Node = { id: string; x: number; y: number; vx: number; vy: number; radius: number; color: string };
const kindColors: Record<string, string> = { idea: '#64e6d1', product: '#f7b955', icp: '#70a4ff', 'offer-blueprint': '#be9cff', funnel: '#ff8a75', creative: '#f18bc8', canvas: '#73d6bd', checkout: '#a6db73' };
export type GraphBackdrop = 'deep' | 'black' | 'paper';
const MIN_GRAPH_ZOOM = 0.12;
const MAX_GRAPH_ZOOM = 2.5;

export function IdeaConstellation({ scope,ideas, selectedId, onSelect, backdrop = 'deep', clustered = false }: { scope:string;ideas: StudioGraphNode[]; selectedId: string; onSelect: (id: string) => void; backdrop?: GraphBackdrop; clustered?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const key='ideas-viewport-'+scope
  const [camera]=useState(()=>{
    try{
      const v=JSON.parse(sessionStorage.getItem(key)||'null')
      if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.scale)&&v.scale>=MIN_GRAPH_ZOOM&&v.scale<=MAX_GRAPH_ZOOM)return {x:Number(v.x),y:Number(v.y),scale:Number(v.scale)}
    }catch{/* session storage disabled */}
    return {scale:1,x:0,y:0}
  })
  const [zoomLevel, setZoomLevel] = useState(camera.scale);
  const ideasRef = useRef(ideas); const selectedRef = useRef(selectedId); const callbackRef = useRef(onSelect);
  const backdropRef = useRef(backdrop);
  const clusteredRef = useRef(clustered);
  const nodesRef = useRef<Node[]>([]); const viewRef = useRef(camera);
  useEffect(()=>{
    const remember=()=>{try{sessionStorage.setItem(key,JSON.stringify(viewRef.current))}catch{/* session storage disabled */}}
    window.addEventListener('pagehide',remember)
    return ()=>{remember();window.removeEventListener('pagehide',remember)}
  },[key]);
  useEffect(() => { ideasRef.current = ideas; }, [ideas]); useEffect(() => { selectedRef.current = selectedId; }, [selectedId]); useEffect(() => { callbackRef.current = onSelect; }, [onSelect]); useEffect(() => { backdropRef.current = backdrop; }, [backdrop]); useEffect(() => { clusteredRef.current = clustered; }, [clustered]);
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
      if (clusteredRef.current) {
        const kinds = [...new Set(current.map(item => (item as StudioGraphNode).nodeKind))].sort();
        const clusterRadius = Math.max(90, Math.min(width, height) * .28);
        for (const item of current) {
          const node = byId.get(item.id); if (!node) continue;
          const kind = (item as StudioGraphNode).nodeKind;
          const index = kinds.indexOf(kind);
          const angle = (Math.PI * 2 * index / Math.max(kinds.length, 1)) - Math.PI / 2;
          const targetX = Math.cos(angle) * clusterRadius, targetY = Math.sin(angle) * clusterRadius;
          node.vx += (targetX - node.x) * .0014;
          node.vy += (targetY - node.y) * .0014;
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
      for (const node of nodes) { const idea = ideaById.get(node.id); if (!idea) continue; ctx.shadowBlur = node.id === selectedRef.current ? 28 : 15; ctx.shadowColor = node.color; ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fillStyle = node.id === selectedRef.current ? node.color : `${node.color}b8`; ctx.fill(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(node.x, node.y, node.radius + 4, 0, Math.PI * 2); ctx.strokeStyle = node.id === selectedRef.current ? `${node.color}88` : `${node.color}24`; ctx.stroke(); if (view.scale < .52 && node.id !== selectedRef.current) continue; ctx.font = `${node.id === selectedRef.current ? '600 13px' : '500 11px'} Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = theme === 'paper' ? '#23313a' : '#eef5ff'; const label = idea.title.length > 24 ? idea.title.slice(0, 23) + '…' : idea.title; ctx.fillText(label || 'Ideia sem título', node.x, node.y + node.radius + 18); }
      ctx.restore();
      // Compact overview minimap: keeps the overall constellation visible while zoomed in.
      if (height >= 360 && width >= 420) {
        const mapWidth = Math.min(148, Math.max(104, width * .22)), mapHeight = 78, mapX = 14, mapY = height - mapHeight - 62;
        ctx.save(); ctx.fillStyle = 'rgba(5,10,17,.72)'; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(mapX, mapY, mapWidth, mapHeight, 10); ctx.fill(); ctx.stroke();
        if (nodes.length) {
          const minX = Math.min(...nodes.map(node => node.x)), maxX = Math.max(...nodes.map(node => node.x));
          const minY = Math.min(...nodes.map(node => node.y)), maxY = Math.max(...nodes.map(node => node.y));
          const scale = Math.min((mapWidth - 18) / Math.max(maxX - minX, 1), (mapHeight - 18) / Math.max(maxY - minY, 1));
          const offsetX = mapX + (mapWidth - (maxX - minX) * scale) / 2, offsetY = mapY + (mapHeight - (maxY - minY) * scale) / 2;
          for (const node of nodes) { ctx.beginPath(); ctx.arc(offsetX + (node.x - minX) * scale, offsetY + (node.y - minY) * scale, node.id === selectedRef.current ? 2.8 : 1.7, 0, Math.PI * 2); ctx.fillStyle = node.color; ctx.fill(); }
          const worldLeft = (-width / 2 - view.x) / view.scale, worldRight = (width / 2 - view.x) / view.scale;
          const worldTop = (-height / 2 - view.y) / view.scale, worldBottom = (height / 2 - view.y) / view.scale;
          const left = offsetX + (worldLeft - minX) * scale, right = offsetX + (worldRight - minX) * scale;
          const top = offsetY + (worldTop - minY) * scale, bottom = offsetY + (worldBottom - minY) * scale;
          ctx.strokeStyle = 'rgba(94,234,212,.8)'; ctx.lineWidth = 1; ctx.strokeRect(Math.max(mapX, left), Math.max(mapY, top), Math.max(0, Math.min(mapX + mapWidth, right) - Math.max(mapX, left)), Math.max(0, Math.min(mapY + mapHeight, bottom) - Math.max(mapY, top)));
        }
        ctx.restore();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), v = viewRef.current; return { x: (e.clientX - r.left - width / 2 - v.x) / v.scale, y: (e.clientY - r.top - height / 2 - v.y) / v.scale }; };
    const down = (e: PointerEvent) => { const p = point(e), scale = viewRef.current.scale; const n = [...nodesRef.current].reverse().find(node => Math.hypot(node.x - p.x, node.y - p.y) < Math.max(node.radius + 10, 18 / scale)); dragging = n?.id ?? 'pan'; if (n) callbackRef.current(n.id); last = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!dragging) return; if (dragging === 'pan') { viewRef.current.x += e.clientX - last.x; viewRef.current.y += e.clientY - last.y; } else { const n = nodesRef.current.find(node => node.id === dragging); if (n) { const p = point(e); n.x = p.x; n.y = p.y; n.vx = n.vy = 0; } } last = { x: e.clientX, y: e.clientY }; };
    const up = () => { dragging = null; };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const view = viewRef.current;
      const cursorX = e.clientX - rect.left - width / 2;
      const cursorY = e.clientY - rect.top - height / 2;
      const worldX = (cursorX - view.x) / view.scale;
      const worldY = (cursorY - view.y) / view.scale;
      const nextScale = Math.max(MIN_GRAPH_ZOOM, Math.min(MAX_GRAPH_ZOOM, view.scale * (e.deltaY < 0 ? 1.12 : .89)));
      view.scale = nextScale;
      view.x = cursorX - worldX * nextScale;
      view.y = cursorY - worldY * nextScale;
      setZoomLevel(nextScale);
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); };
  }, []);

  function changeZoom(factor: number) {
    const view = viewRef.current;
    view.scale = Math.max(MIN_GRAPH_ZOOM, Math.min(MAX_GRAPH_ZOOM, view.scale * factor));
    setZoomLevel(view.scale);
  }

  function fitGraph() {
    const canvas = canvasRef.current;
    const nodes = nodesRef.current;
    if (!canvas || nodes.length === 0) {
      viewRef.current = { scale: 1, x: 0, y: 0 };
      setZoomLevel(1);
      return;
    }
    const { width, height } = canvas.getBoundingClientRect();
    const minX = Math.min(...nodes.map(node => node.x - node.radius));
    const maxX = Math.max(...nodes.map(node => node.x + node.radius));
    const minY = Math.min(...nodes.map(node => node.y - node.radius));
    const maxY = Math.max(...nodes.map(node => node.y + node.radius + 26));
    const contentWidth = Math.max(maxX - minX, 1);
    const contentHeight = Math.max(maxY - minY, 1);
    const scale = Math.max(MIN_GRAPH_ZOOM, Math.min(MAX_GRAPH_ZOOM, Math.min((width - 88) / contentWidth, (height - 112) / contentHeight)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    viewRef.current = { scale, x: -centerX * scale, y: -centerY * scale };
    setZoomLevel(scale);
  }

  return <div className="relative h-full w-full">
    <canvas ref={canvasRef} className="h-full w-full touch-none cursor-grab active:cursor-grabbing" aria-label="Grafo de ideias: arraste os nós para explorar, clique para abrir e arraste o fundo para mover o mapa" />
    <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-xl border border-white/10 bg-[#080d16]/80 p-1 shadow-lg backdrop-blur-xl" role="group" aria-label="Controles de zoom do grafo">
      <button type="button" onClick={() => changeZoom(.8)} disabled={zoomLevel <= MIN_GRAPH_ZOOM} title="Afastar" aria-label="Afastar o grafo" className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35"><Minus size={15}/></button>
      <span className="min-w-[3.25rem] text-center text-[10px] tabular-nums text-slate-400" aria-live="polite">{Math.round(zoomLevel * 100)}%</span>
      <button type="button" onClick={() => changeZoom(1.25)} disabled={zoomLevel >= MAX_GRAPH_ZOOM} title="Aproximar" aria-label="Aproximar o grafo" className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35"><Plus size={15}/></button>
      <span className="mx-0.5 h-5 w-px bg-white/10" aria-hidden="true" />
      <button type="button" onClick={fitGraph} title="Enquadrar todos os nós" aria-label="Enquadrar todos os nós" className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-teal-200"><Maximize2 size={14}/></button>
    </div>
  </div>;
}

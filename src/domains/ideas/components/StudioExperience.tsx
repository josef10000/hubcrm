import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import type { StudioGraphNode } from '../studioGraph';
import { HubSelect } from '@/shared/components/HubSelect';
import './studioExperience.css';

export function useInspector(scope: string) {
  const key = 'ideas-inspector-' + scope;
  const [width, resize] = useState(() => {
    try {
      const size = Number(localStorage.getItem(key));
      if (size >= 260 && size <= 520) return size;
    } catch {
      /* Browser preferences unavailable */
    }
    return 320;
  });
  const [collapsed, collapse] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, String(width));
      } catch {
        /* Continue without persistence */
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [width, key]);
  const adjust = (next: number) => resize(Math.round(Math.max(260, Math.min(520, next))));
  const toggle = (
    <button
      type="button"
      aria-expanded={!collapsed}
      aria-controls="studio-inspector"
      aria-label={collapsed ? 'Mostrar detalhes' : 'Recolher detalhes'}
      title={collapsed ? 'Mostrar detalhes' : 'Recolher detalhes'}
      onClick={() => collapse(!collapsed)}
      className="grid place-items-center rounded-xl p-2 hover:bg-white/10"
    >
      {collapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
    </button>
  );
  const handle = !collapsed && (
    <div
      className="studio19-handle"
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura dos detalhes"
      aria-valuenow={width}
      aria-valuemin={260}
      aria-valuemax={520}
      tabIndex={0}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          adjust(e.currentTarget.parentElement!.getBoundingClientRect().right - e.clientX);
      }}
      onDoubleClick={() => resize(320)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          adjust(width + (e.key === 'ArrowLeft' ? 20 : -20));
        }
      }}
    />
  );
  return { width, collapsed, toggle, handle };
}

export function DocumentView({
  nodes,
  selected,
  select,
  edit,
}: {
  nodes: StudioGraphNode[];
  selected: string;
  select: (id: string) => void;
  edit: (id: string) => void;
}) {
  const node = nodes.find((n) => n.id === selected) ?? nodes[0];
  return (
    <article className="studio19-doc">
      <div className="flex flex-wrap items-center gap-3">
        <HubSelect aria-label="Abrir documento" value={node.id} onChange={(e) => select(e.target.value)}>
          {nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </HubSelect>
        {node.nodeKind === 'idea' && (
          <button onClick={() => edit(node.sourceId)} className="text-primary-400">
            Escrever
          </button>
        )}
      </div>
      <h2 className="mt-5 text-2xl font-semibold">{node.title}</h2>
      {node.imageUrl && (
        <img
          src={node.imageUrl}
          className="my-5 max-h-72 max-w-full rounded-xl object-contain"
          alt="Referência da ideia"
        />
      )}
      <p className="mt-4 whitespace-pre-wrap">{node.body || 'Sem anotações.'}</p>
      {!!node.tags.length && (
        <p className="mt-4 text-sm text-text-muted">{node.tags.map((t) => '#' + t).join(' ')}</p>
      )}
    </article>
  );
}

export function usePosition(key: string, ready: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!ready) return;
    const el = ref.current;
    if (!el) return;
    try {
      el.scrollTop = Number(sessionStorage.getItem(key)) || 0;
    } catch {
      /* Browser preferences unavailable */
    }
    function save() {
      try {
        sessionStorage.setItem(key, String(el?.scrollTop ?? 0));
      } catch {
        /* No persistence */
      }
    }
    window.addEventListener('pagehide', save);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
    };
  }, [key, ready]);
  return ref;
}

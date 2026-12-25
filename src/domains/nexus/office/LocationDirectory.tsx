import { useState } from 'react';
import { Star, X } from 'lucide-react';
import { useOfficeDialog } from './useOfficeDialog';
import type { OfficeAgent, OfficeFloor } from './officeModel';
import './directory.css';

const normal = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export function LocationDirectory({
  floors,
  agents,
  current,
  scope,
  onVisit,
  onClose,
}: {
  floors: OfficeFloor[];
  agents: OfficeAgent[];
  current?: string;
  scope: string;
  onVisit: (floor: string, agent?: OfficeAgent) => void;
  onClose: () => void;
}) {
  const root = useOfficeDialog(onClose);
  const [query, setQuery] = useState('');
  const key = 'office.floors.19.' + scope;
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      return new Set(scope ? JSON.parse(localStorage.getItem(key) || '[]') : []);
    } catch {
      return new Set();
    }
  });
  function star(id: string) {
    const next = new Set(favorites);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavorites(next);
    if (scope)
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
      } catch {
        /* session only */
      }
  }
  const term = normal(query);
  const available = floors
    .map((f) => ({ ...f, cast: agents.filter((a) => a.floorId === f.id) }))
    .filter((f) =>
      normal(
        [f.name, f.purpose, ...f.areas.map((a) => a.name), ...f.cast.flatMap((a) => [a.name, a.role])].join(
          ' ',
        ),
      ).includes(term),
    )
    .sort((a, b) => Number(favorites.has(b.id)) - Number(favorites.has(a.id)));
  return (
    <div
      ref={root}
      className="office-modal-backdrop"
      data-dock-suppress="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="office-space-editor directory19"
        role="dialog"
        aria-modal
        aria-label="Explorar ambientes"
      >
        <div className="office-editor-heading">
          <h2>Explorar ambientes</h2>
          <button type="button" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <input
          aria-label="Buscar agente ou ambiente"
          placeholder="Buscar agente, função ou ambiente"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="directory19-grid">
          {available.map((f) => (
            <article key={f.id} data-active={current === f.id}>
              <button type="button" onClick={() => onVisit(f.id)}>
                <svg aria-hidden viewBox="0 0 100 55">
                  <rect x="1" y="1" width="98" height="53" rx="5" fill={f.floorColor} opacity=".2" />
                  {f.areas.map((a) => (
                    <g key={a.id} transform={`translate(${a.x},${a.y * 0.55})`}>
                      <rect x="-10" y="-6" width="20" height="12" rx="2" fill={a.color} opacity=".55" />
                      <rect x="-6" y="-3" width="12" height="3" fill="currentColor" opacity=".6" />
                    </g>
                  ))}
                  {f.props
                    ?.filter((p) => !p.hidden)
                    .map((p) => (
                      <rect
                        key={p.id}
                        x={p.x - 2}
                        y={p.y * 0.55 - 1}
                        width="4"
                        height="2"
                        fill="currentColor"
                        opacity=".48"
                      />
                    ))}
                  {f.cast.map((a, i) => {
                    const area = f.areas.find((item) => item.id === a.areaId);
                    return area ? (
                      <circle
                        key={a.id}
                        cx={area.x + ((i % 3) - 1) * 5}
                        cy={area.y * 0.55 + 3}
                        r="2"
                        fill={a.color}
                        stroke="currentColor"
                        strokeWidth=".5"
                      />
                    ) : null;
                  })}
                </svg>
                <strong>{f.name}</strong>
              </button>
              <button
                type="button"
                className="directory19-star"
                aria-label={`Favoritar ${f.name}`}
                aria-pressed={favorites.has(f.id)}
                onClick={() => star(f.id)}
              >
                <Star size={16} fill={favorites.has(f.id) ? 'currentColor' : 'none'} />
              </button>
              <div>
                {f.cast.map((a) => (
                  <button key={a.id} type="button" onClick={() => onVisit(f.id, a)}>
                    {a.name}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
        {!available.length && <p role="status">Nenhum ambiente encontrado.</p>}
      </section>
    </div>
  );
}

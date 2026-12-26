import { useEffect, useMemo, useState } from 'react';
import {
  activeLandmarks,
  landmarks,
  observeChronicle,
  restoreChronicle,
  type Chronicle,
  type Landmark,
} from './cityChronicle';
import type { Snapshot60 } from './progression60';
function load(key: string) {
  try {
    if (key) return restoreChronicle(JSON.parse(localStorage.getItem(key) || 'null'));
  } catch {
    /* use memory */
  }
  return restoreChronicle(null);
}
export function useChronicle(scope: string, history: Snapshot60[], day: string, niches: number, team: number) {
  const key = scope ? 'city-chronicle-26:' + scope : '';
  const [saved, set] = useState(() => ({ key, c: load(key) }));
  const [temporary, mark] = useState(false);
  const previous = saved.key === key ? saved.c : load(key);
  const c = useMemo(
    () => (key ? observeChronicle(previous, history, day, niches, team) : previous),
    [key, previous, history, day, niches, team],
  );
  useEffect(() => {
    if (saved.key !== key || JSON.stringify(saved.c) !== JSON.stringify(c)) set({ key, c });
  }, [key, c, saved]);
  useEffect(() => {
    if (!saved.key || saved.key !== key) return;
    try {
      localStorage.setItem(key, JSON.stringify(saved.c));
      mark(false);
    } catch {
      mark(true);
    }
  }, [saved, key]);
  return {
    c,
    day,
    temporary,
    change: (patch: Partial<Chronicle>) => set({ key, c: { ...c, ...patch } }),
    visible: key ? activeLandmarks(c, day) : [],
  };
}
export function ChroniclePanel({ record }: { record: ReturnType<typeof useChronicle> }) {
  const { day, c, change, temporary } = record;
  return (
    <details className="border-y border-current/10 py-2">
      <summary>Marcos da Hub City · {Object.keys(c.dates).length} de 7</summary>
      <p>
        Observações deste navegador. As vendas somam os dias registrados. Desmarcar oculta a construção e
        preserva o histórico.
      </p>
      <label>
        <input type="checkbox" checked={c.enabled} onChange={(e) => change({ enabled: e.target.checked })} />{' '}
        Exibir marcos na cidade
      </label>
      <div className="space-y-2 py-2">
        {(Object.keys(landmarks) as Landmark[]).map((k) => (
          <label className="text-xs" key={k}>
            <input
              type="checkbox"
              disabled={!c.enabled}
              checked={!c.blocked.includes(k)}
              onChange={(e) =>
                change({ blocked: e.target.checked ? c.blocked.filter((it) => it !== k) : [...c.blocked, k] })
              }
            />
            <span>
              {landmarks[k]}
              <small className="block">
                {c.dates[k]?.split('-').reverse().join('/') || 'Aguardando marco'}
              </small>
            </span>
          </label>
        ))}
      </div>
      <form
        className="grid gap-2"
        key={c.foundation + '/' + c.dates.port}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const port = String(data.get('port') || '');
          const foundation = String(data.get('foundation') || '');
          const dates = { ...c.dates };
          if (port) dates.port = port;
          else delete dates.port;
          if (c.foundation !== foundation) delete dates.festival;
          change({ foundation, dates });
        }}
      >
        <small>Datas informadas por você. O festival acontece apenas no aniversário.</small>
        <label>
          Fundação
          <input type="date" name="foundation" defaultValue={c.foundation} max={day} />
        </label>
        <label>
          Primeiro produto internacional
          <input type="date" name="port" defaultValue={c.dates.port || ''} max={day} />
        </label>
        <button type="submit" className="text-primary-400">
          Salvar datas
        </button>
      </form>
      {temporary && <p role="status">Histórico temporário. Armazenamento local indisponível.</p>}
    </details>
  );
}

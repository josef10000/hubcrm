import { useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { marketFeed, type Observation } from '@/shared/marketFeed17';
export function Research({ orgId, onSelectRow }: { orgId: string; onSelectRow: (r: Observation) => void }) {
  const [items, show] = useState<Observation[]>([]),
    [notice, tell] = useState(''),
    [busy, wait] = useState(false);
  async function collect(file?: File) {
    wait(true);
    try {
      let rows: unknown;
      if (file) {
        if (file.size > 524288) throw Error();
        rows = JSON.parse(await file.text());
      } else {
        const res = await authFetch('/api/system_handler?action=operations&op=market-signals', {
          method: 'POST',
          body: JSON.stringify({ orgId }),
        });
        if (!res.ok) {
          tell(
            res.status === 503
              ? 'Configure o provedor na VPS ou importe a pesquisa em JSON.'
              : 'Fonte indisponível.',
          );
          return;
        }
        rows = (await res.json()).items;
      }
      const parsed = marketFeed.parse(rows);
      show(parsed.sort((a, b) => b.date.localeCompare(a.date)));
      tell(parsed.length + ' observações. Revise antes de criar a pesquisa.');
    } catch {
      tell('Use uma lista JSON de até 75 observações e 512 KB. Confira o exemplo.');
    } finally {
      wait(false);
    }
  }
  return (
    <details className="my-4">
      <summary className="cursor-pointer">Importar sinais de mercado</summary>
      <div className="li-row">
        <button disabled={busy} onClick={() => void collect()}>
          Consultar provedor
        </button>
        <label>
          Arquivo JSON
          <input
            type="file"
            accept=".json"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void collect(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <code>
        {JSON.stringify([
          {
            title: 'Curso',
            source: 'Pesquisa própria',
            date: '2026-12-01',
            category: 'Preço',
            price: 99,
            summary: 'Preço de lançamento',
          },
        ])}
      </code>
      <p role="status">{notice}</p>
      <div className="li-scroll">
        {items.map((r, i) => (
          <button key={i} onClick={() => onSelectRow(r)}>
            {r.date} · {r.category} · {r.title} · {r.source}
            <p>{r.summary}</p>
          </button>
        ))}
      </div>
    </details>
  );
}

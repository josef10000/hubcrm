import { useState } from 'react';
import type { Ctx, Item } from '../contract';
import { parse, csv } from './csv';
import { download } from './model';
import { Membership } from './fields';
export default function Import({ ctx, contacts, lists }: { ctx: Ctx; contacts: Item[]; lists: Item[] }) {
  const [rows, preview] = useState<ReturnType<typeof parse>>([]);
  const [busy, set] = useState(false);
  const [message, tell] = useState('');
  const accepted = rows.filter((r) => !r.reason);
  return (
    <details className="hub-panel p-4">
      <summary className="cursor-pointer">Importar CSV</summary>
      <form
        className="grid gap-3 pt-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          set(true);
          try {
            await ctx.batch(
              accepted.map((r) => ({
                kind: 'contact',
                name: r.name || r.email,
                email: r.email,
                status: 'pending',
                listIds: data.getAll('list'),
                source: 'CSV',
                tags: [],
                history: [],
              })),
            );
            tell(accepted.length + ' contatos importados, aguardando confirmação.');
            preview([]);
          } catch {
            tell('Carga incompleta. Atualize a base antes de repetir a prévia.');
            preview([]);
          } finally {
            set(false);
          }
        }}
      >
        <p>
          Use as colunas nome e email, separadas por vírgula ou ponto e vírgula. Nenhuma autorização é
          presumida.
        </p>
        <input
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          aria-label="Arquivo CSV"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            preview([]);
            tell('');
            if (!file) return;
            if (file.size > 2000000) return tell('Limite de 2 MB por arquivo.');
            try {
              const data = parse(
                await file.text(),
                contacts.map((c) => c.email),
              );
              if (data.length > 1000) return tell('Separe o arquivo em lotes de até mil linhas.');
              preview(data);
            } catch (err) {
              tell(String(err));
            }
          }}
        />
        <span role="status">{message}</span>
        {!!rows.length && (
          <>
            <p>
              {accepted.length} pendentes · {rows.length - accepted.length} ignorados
            </p>
            <div className="overflow-auto max-h-52 text-sm">
              {rows.map((r) => (
                <div key={r.line}>
                  {r.line} · {r.email} · {r.reason || 'Sem confirmação'}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                download(
                  csv([
                    ['Registro', 'E-mail', 'Resultado'],
                    ...rows.map((r) => [String(r.line), r.email, r.reason || 'Pendente']),
                  ]),
                  'revisao',
                )
              }
            >
              Baixar relatório
            </button>
            <Membership lists={lists} />
            <button disabled={busy || !accepted.length}>{busy ? 'Importando…' : 'Importar pendentes'}</button>
          </>
        )}
      </form>
    </details>
  );
}

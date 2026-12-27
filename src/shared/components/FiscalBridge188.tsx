import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { authFetch } from '@/lib/authFetch';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Summary188 } from '@/shared/fiscalBridge188';

type Props = { ids?: string[] };
const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export default function FiscalBridge188({ ids }: Props) {
  const { uid, orgId, isOwner, can } = useOrgQueryScope();
  const masked = useHubPrivacy();
  const [shown, setShown] = useState(false);
  if (!uid || !orgId || !isOwner || !can('MANAGE_FINANCE') || masked || ids?.length === 0) return null;
  const month = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
  return (
    <div className="min-w-0 my-2 text-xs leading-relaxed">
      <button
        type="button"
        aria-expanded={shown}
        className="text-primary-400 font-semibold"
        onClick={() => setShown(!shown)}
      >
        {shown ? '−' : '+'} Fiscal · {ids ? 'Margem e pendências' : 'Resultado e pendências'} do mês
      </button>
      {shown && <Ledger key={JSON.stringify([uid, orgId, month])} ids={ids} month={month} />}
    </div>
  );
}

function Ledger({ ids, month }: Props & { month: string }) {
  const [data, setData] = useState<Summary188 | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void authFetch('/api/system_handler?action=books58', {
      method: 'POST',
      body: JSON.stringify({ op: 'summary188', month }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const result = await response.json();
        if (result?.month !== month || !Array.isArray(result.products) || !Array.isArray(result.classified))
          throw Error();
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [month]);
  const selected = new Set(ids);
  const rows = data?.products.filter((p) => selected.has(p.name)) ?? [];
  const gross = rows.reduce((sum, p) => sum + p.gross, 0);
  const profit = rows.reduce((sum, p) => sum + p.profit, 0);
  const missing = data ? [...selected].filter((id) => !data.classified.includes(id)) : [];
  const first = missing[0] || ids?.[0];
  return (
    <div className="space-y-1 pt-2">
      <p className="text-text-muted">
        Competência {month.slice(5)}/{month.slice(0, 4)} · Todos os canais e campanhas
      </p>
      {!data ? (
        <p role="status">
          {failed ? 'Consulta indisponível. Reabra para tentar novamente.' : 'Consultando lançamentos…'}
        </p>
      ) : (
        <>
          {ids && (
            <>
              <p>
                {rows.length} de {selected.size} produtos com movimento pelo ID ou SKU exato.
              </p>
              {rows.length > 0 && (
                <p>
                  Resultado vinculado {money(profit)} ·{' '}
                  {gross > 0
                    ? (profit / gross).toLocaleString('pt-BR', {
                        style: 'percent',
                        maximumFractionDigits: 1,
                      }) + ' da receita bruta'
                    : 'Margem sem base positiva'}
                </p>
              )}
              <p className="text-text-muted">
                Só inclui custos e deduções registrados nesses produtos. Não indica lucro final.
              </p>
              {missing.length > 0 && <p>Sem classificação no período · {missing.length}</p>}
            </>
          )}
          <p>
            Empresa · {data.blockers} pendências de fechamento · {data.unlinked} receitas sem nota vinculada ·{' '}
            {data.open} obrigações em aberto
          </p>
          {!ids && (
            <p>
              Resultado contábil {money(data.profit)} · Reserva para obrigações {money(data.reserve)}
            </p>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-3 text-primary-400">
        <Link to="/finance?fiscal=auditoria">Ver auditoria →</Link>
        {first && (
          <Link className="break-all" to={'/finance?fiscal=produto&product=' + encodeURIComponent(first)}>
            Classificação · {first} →
          </Link>
        )}
        {selected.size === 1 && first && (
          <Link to={'/finance?fiscal=cenarios&product=' + encodeURIComponent(first)}>Simular cenários →</Link>
        )}
      </div>
    </div>
  );
}

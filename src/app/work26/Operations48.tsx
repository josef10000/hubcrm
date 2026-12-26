import { useState } from 'react';
import { authFetch } from '@/lib/authFetch';
import { HubSelect } from '@/shared/components/HubSelect';
import {
  areas48,
  fields48,
  type Entry48,
  type Area48,
  summary48,
  test48,
  active48,
} from '@/shared/operations48';
const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const input = 'p-2 rounded-lg w-full border border-current/20 bg-transparent';
type Order = { amount: number; status: string; refundCents?: number; paidAt: number; currency?: string };
export default function Operations48({ productId }: { productId: string }) {
  const [rows, set] = useState<Entry48[]>([]),
    [area, select] = useState<Area48>('license'),
    [draft, edit] = useState<Partial<Entry48>>({}),
    [busy, wait] = useState(false),
    [message, tell] = useState(''),
    [loaded, ready] = useState(false),
    [more, page] = useState(false),
    [orders, show] = useState<Order[]>();
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const [month, changeMonth] = useState(today.slice(0, 7)),
    [periods, report] = useState<{ period: string; gross: number; refund: number; orders: number }[]>();
  const totals = summary48(rows, today);
  const items = rows.filter((r) => r.area === area);
  const kind = draft.kind || areas48[area][1];
  async function request(body: object = {}) {
    wait(true);
    tell('');
    show(undefined);
    try {
      const response = await authFetch('/api/system_handler?action=mail28', {
        method: 'POST',
        body: JSON.stringify({ op: 'operations48', productId, ...body }),
      });
      if (!response.ok) {
        tell(
          response.status === 403
            ? 'Acesso exclusivo do proprietário.'
            : 'Confira os dados e a versão. Reabra o passaporte se outra pessoa editou o registro.',
        );
        return;
      }
      const result = await response.json();
      if (result.periods) {
        report(result.periods);
        return;
      }
      if (result.orders) {
        show(result.orders);
        tell(result.partial ? 'Amostra de até 50 pedidos.' : 'Pedidos deste cliente no produto');
        return;
      }
      if (result.saved) {
        set([result.saved, ...rows.filter((r) => r.id !== result.saved.id)]);
        edit({});
        tell('Registro salvo.');
        return;
      }
      set([...rows, ...result.rows]);
      page(result.more);
      ready(true);
    } catch {
      tell('Conexão indisponível. Tente novamente.');
    } finally {
      wait(false);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && !loaded && !busy) void request();
      }}
    >
      <summary className="cursor-pointer font-semibold py-2">Operação do produto</summary>
      <p role="status">{busy ? 'Consultando…' : message}</p>
      {loaded && (
        <fieldset disabled={busy} className="space-y-3 min-w-0">
          <p className="text-xs opacity-80">
            Planejamento interno · revisar não envia mensagens, libera acesso externo ou publica conteúdo. Não
            inclua senhas ou dados sensíveis.
          </p>
          <details>
            <summary className="cursor-pointer">Movimento Asaas por mês</summary>
            <p className="text-xs">
              Somente eventos processados desde a atualização, por data do pagamento. Estornos corrigem o mês
              original. A primeira linha é o total do mês.
            </p>
            <input
              className={input}
              aria-label="Mês de apuração"
              type="month"
              value={month}
              onChange={(e) => {
                changeMonth(e.target.value);
                report(undefined);
              }}
            />
            <button disabled={!month} onClick={() => request({ month })}>
              Consultar movimento
            </button>
            {periods && (
              <div className="max-h-52 overflow-auto">
                {!periods.length
                  ? 'Sem registros no período.'
                  : periods.map((p) => (
                      <p key={p.period}>
                        {p.period} · {p.orders} pedidos · {money((p.gross - p.refund) / 100)} após{' '}
                        {money(p.refund / 100)} em estornos
                      </p>
                    ))}
                {!!periods.length && (
                  <a
                    className="underline"
                    download={'asaas-' + month + '.csv'}
                    href={
                      'data:text/csv;charset=utf-8,' +
                      encodeURIComponent(
                        [
                          'Periodo;Pedidos;Bruto_centavos;Estornos_centavos',
                          ...periods
                            .filter((p) => p.period !== month)
                            .map((p) => [p.period, p.orders, p.gross, p.refund].join(';')),
                        ].join('\n'),
                      )
                    }
                  >
                    Exportar dias em CSV
                  </a>
                )}
              </div>
            )}
          </details>
          {more && (
            <button onClick={() => request({ after: rows.at(-1)?.id })}>
              Totais parciais · carregar próximos 100
            </button>
          )}
          <HubSelect
            aria-label="Área da operação"
            value={area}
            onChange={(e) => {
              select(e.target.value as Area48);
              edit({});
              show(undefined);
              tell('');
            }}
            className={input}
          >
            {Object.entries(areas48).map(([key, [label]]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </HubSelect>
          {area === 'license' && (
            <p>
              {totals.active} acessos vigentes · MRR {money(totals.mrr)} · ARR {money(totals.arr)} · Perda da
              base pagante no mês{' '}
              {totals.churn === null ? 'sem base inicial' : (totals.churn * 100).toFixed(1) + '%'}
            </p>
          )}
          {area === 'tax' && <p>Reserva estimada {money(totals.reserve)}</p>}
          {area === 'infra' && <p>Orçamento mensal {money(totals.budget)}</p>}
          {area === 'recovery' && (
            <p>Confira a finalidade, o consentimento e os bloqueios em Público antes de qualquer contato.</p>
          )}
          <div className="max-h-64 overflow-y-auto overscroll-contain divide-y divide-current/10">
            {items.map((r) => (
              <div key={r.id} className="py-2 break-words">
                <button
                  className="text-left w-full"
                  onClick={() => {
                    edit(r);
                    tell('');
                    show(undefined);
                  }}
                >
                  <strong>{r.values[0]}</strong> · {r.kind} · {r.stage} · Editar
                </button>
                {area === 'experiment' && <p>{test48(r.values)}</p>}
                {area === 'license' && active48(r, today) && <p>Vigente até {r.values[3]}</p>}
                {area === 'infra' &&
                  items.filter((x) => x.values[0].toLowerCase() === r.values[0].toLowerCase()).length > 1 && (
                    <p>Fornecedor compartilhado</p>
                  )}
                {/^\d{4}-\d\d-\d\d$/.test(r.values.at(-1) || '') && String(r.values.at(-1)) < today && (
                  <p>Prazo encerrado</p>
                )}
                {['license', 'privacy', 'recovery'].includes(area) && (
                  <button onClick={() => request({ client: r.values[0] })}>
                    Consultar pedidos de {r.values[0]}
                  </button>
                )}
              </div>
            ))}
          </div>
          {orders && (
            <div className="max-h-40 overflow-auto">
              {!orders.length
                ? 'Nenhum pedido.'
                : orders.map((o, i) => (
                    <p key={i}>
                      {o.paidAt ? new Date(o.paidAt).toLocaleDateString('pt-BR') : 'Sem data'} · {o.status} ·{' '}
                      {(!o.currency || o.currency === 'BRL') && Number.isFinite(o.amount)
                        ? money(o.amount - (o.refundCents || 0) / 100)
                        : '—'}
                    </p>
                  ))}
            </div>
          )}
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              void request({
                entry: {
                  ...draft,
                  id: draft.id || crypto.randomUUID(),
                  area,
                  kind,
                  version: draft.version || 0,
                  stage: draft.stage || 'Rascunho',
                  values: fields48[area].map((l, i) => {
                    const x = draft.values?.[i] || '';
                    return /R\$|%/.test(l) ? x.replace(',', '.') : x;
                  }),
                },
              });
            }}
          >
            <strong>{draft.id ? 'Editar registro' : 'Novo registro'}</strong>
            <HubSelect
              className={input}
              aria-label="Tipo"
              value={kind}
              onChange={(e) => edit({ ...draft, kind: e.target.value, stage: 'Rascunho' })}
            >
              {areas48[area].slice(1).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </HubSelect>
            {fields48[area].map((l, i) => (
              <label key={l} className="block">
                {l}
                <input
                  type={
                    /^(Último|Revisar|Válida|Publicar|Vencimento|Prazo|Renovação)/.test(l) ? 'date' : 'text'
                  }
                  className={input}
                  required
                  maxLength={600}
                  readOnly={!!draft.id && l === 'Cliente (ID)'}
                  value={draft.values?.[i] || ''}
                  onChange={(e) => {
                    const values = [...(draft.values || [])];
                    values[i] = e.target.value;
                    edit({ ...draft, values, stage: 'Rascunho' });
                  }}
                />
              </label>
            ))}
            <label className="block">
              <input
                type="checkbox"
                checked={draft.stage === 'Revisado'}
                onChange={(e) => edit({ ...draft, stage: e.target.checked ? 'Revisado' : 'Rascunho' })}
              />{' '}
              Revisei os dados e critérios
            </label>
            <button className={input}>Salvar registro</button>
            {draft.id && (
              <button type="button" onClick={() => edit({})}>
                Cancelar edição
              </button>
            )}
          </form>
        </fieldset>
      )}
    </details>
  );
}

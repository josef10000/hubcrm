import { ideaSteps, stages } from '../milestones';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { brDay, currency } from '@/shared/intelligence';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';
import type { IdeaRecord } from '../ideasService';
import type { StudioGraphNode } from '../studioGraph';

type Report = {
  sales: { id: string; productId: string; origin: string; cents: number; at: number; estimated: boolean }[];
  partial: boolean;
  invalid: number;
};
type Props = {
  idea: IdeaRecord;
  nodes: StudioGraphNode[];
  onMark: (note: string) => Promise<void>;
  onLink: (id: string) => Promise<void>;
};
const field = 'w-full rounded-lg border border-current/15 bg-transparent p-2';
export function IdeaJourney({ idea, nodes, onLink, onMark }: Props) {
  const [mark, setMark] = useState<string>(stages[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const { orgId, uid, isOwner } = useOrgQueryScope();
  const masked = useHubPrivacy();
  const [cost, setCost] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [lifetime, setLifetime] = useState(false);
  const [end, setEnd] = useState(() => brDay(Date.now()));
  const endTime = Date.parse(end + 'T12:00:00-03:00');
  const start =
    lifetime && idea.createdAt
      ? brDay(idea.createdAt.getTime())
      : Number.isFinite(endTime)
        ? brDay(endTime - 29 * 86400000)
        : '';
  const products = nodes.filter((n) => n.nodeKind === 'product');
  const related = nodes.filter((n) => idea.relations.some((r) => r.id === n.id));
  const linked = related.filter((n) => n.nodeKind === 'product');
  const sales = useQuery({
    queryKey: ['idea-sales', orgId, uid, start, end],
    queryFn: async ({ signal }) => {
      const combined: Report = { sales: [], invalid: 0, partial: false };
      const seen = new Set<string>();
      for (let from = start; from <= end;) {
        const last = brDay(Date.parse(from + 'T12:00:00-03:00') + 89 * 86400000);
        const to = last > end ? end : last;
        const page = await growthRequest<Report>(orgId!, 'business', undefined, { from, to }, signal);
        combined.partial ||= page.partial;
        combined.invalid += page.invalid;
        for (const sale of page.sales) {
          const key = sale.origin + '/' + sale.id;
          if (seen.has(key)) continue;
          combined.sales.push(sale);
          seen.add(key);
        }
        from = brDay(Date.parse(to + 'T12:00:00-03:00') + 86400000);
      }
      return combined;
    },
    refetchOnWindowFocus: false,
    enabled: !!(
      open &&
      orgId &&
      isOwner &&
      !masked &&
      linked.length &&
      start &&
      end &&
      end <= brDay(Date.now())
    ),
    retry: false,
    staleTime: 90000,
  });
  if (masked) return <p className="text-xs">Linha do tempo oculta no modo privacidade.</p>;
  const paid =
    sales.data?.sales.filter(
      (s) =>
        s.origin === 'Digital' &&
        linked.some((n) => n.sourceId === s.productId) &&
        s.cents > 0 &&
        s.at >= (idea.createdAt?.getTime() ?? 0),
    ) ?? [];
  const complete = Boolean(
    lifetime && sales.data && !sales.data.partial && !sales.data.invalid && !paid.some((s) => s.estimated),
  );
  const steps = ideaSteps(idea.research ?? [], linked.length > 0, paid.length > 0, complete);
  const revenue = paid.reduce((total, s) => total + s.cents, 0);
  const costs = /^\d{1,10}([.,]\d{1,2})?$/.test(cost) ? Math.round(Number(cost.replace(',', '.')) * 100) : null;
  const first = complete && paid.length ? paid.reduce((a, b) => (a.at <= b.at ? a : b)) : null;
  const events = [
    ...(idea.createdAt ? [{ at: idea.createdAt.getTime(), label: 'Ideia registrada' }] : []),
    ...(idea.research ?? []).map((item) => ({ at: item.at, label: item.source + ' · ' + item.note })),
    ...related.flatMap((n) =>
      n.createdAt ? [{ at: n.createdAt.getTime(), label: 'Criação de item vinculado · ' + n.title }] : [],
    ),
    ...(idea.updatedAt ? [{ at: idea.updatedAt.getTime(), label: 'Última edição da ideia' }] : []),
    ...paid.map((s) => ({
      at: s.at,
      label:
        (s.estimated ? 'Venda com data estimada' : complete && s === first ? 'Primeira venda' : 'Venda') +
        ' · ' +
        currency(s.cents),
    })),
  ].sort((a, b) => a.at - b.at);
  return (
    <details className="my-3 space-y-3 text-xs" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold text-primary-400">Da ideia ao resultado</summary>
      <ol className="studio19-steps" aria-label="Etapas com registros">
        {steps.map((s) => (
          <li key={s.name} data-done={s.done}>
            {s.done ? '✓ ' : '○ '}
            {s.name}
          </li>
        ))}
      </ol>
      <details className="space-y-2">
        <summary className="cursor-pointer">Registrar marco</summary>
        <HubSelect aria-label="Marco da ideia" value={mark} onChange={(e) => setMark(e.target.value)}>
          {stages.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </HubSelect>
        <textarea
          className={field}
          aria-label="Evidência do marco"
          placeholder="O que aconteceu?"
          maxLength={650}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
        />
        <button
          type="button"
          className="text-primary-400"
          disabled={busy || !note.trim()}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              await onMark('Marco · ' + mark + ' · ' + note.trim());
              setNote('');
            } catch {
              setError('Falha ao registrar. Confira sua conexão e o limite de 100 registros por ideia.');
            } finally {
              setBusy(false);
            }
          }}
        >
          Registrar na linha do tempo
        </button>
        {error && <p role="alert">{error}</p>}
      </details>
      <ol className="space-y-3 border-l border-current/15 pl-3 max-h-56 overflow-auto">
        {events.map((e, i) => (
          <li className="break-words" key={e.at + '-' + i}>
            <time className="block text-text-muted">
              {new Date(e.at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
            </time>
            {e.label}
          </li>
        ))}
      </ol>
      {linked.map((n) => (
        <p key={n.id}>Produto · {n.title}</p>
      ))}
      {products.some((n) => !linked.includes(n)) && (
        <>
          <HubSelect
            aria-label="Vincular produto à ideia"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          >
            <option value="">Escolha um produto</option>
            {products
              .filter((n) => !linked.includes(n))
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
          </HubSelect>
          <button
            type="button"
            className="text-primary-400"
            disabled={!link || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onLink(link);
                setLink('');
              } finally {
                setBusy(false);
              }
            }}
          >
            Vincular produto à ideia
          </button>
        </>
      )}
      {!linked.length ? (
        <p>Vincule um produto para consultar as vendas digitais.</p>
      ) : !isOwner ? (
        <p>Vendas disponíveis para o proprietário.</p>
      ) : (
        <>
          {idea.createdAt && (
            <button
              type="button"
              className="text-primary-400"
              onClick={() => {
                setLifetime(!lifetime);
                setEnd(brDay(Date.now()));
                setCost('');
              }}
            >
              {lifetime ? 'Ver últimos 30 dias' : 'Calcular desde a criação'}
            </button>
          )}
          {lifetime ? (
            <p>Desde {idea.createdAt?.toLocaleDateString('pt-BR')} até hoje</p>
          ) : (
            <label className="grid gap-1">
              Últimos 30 dias até
              <input
                type="date"
                className={field}
                max={brDay(Date.now())}
                value={end}
                onChange={(e) => {
                  setCost('');
                  setEnd(e.target.value);
                }}
              />
            </label>
          )}
          {!end || end > brDay(Date.now()) ? (
            <p>Selecione uma data até hoje.</p>
          ) : sales.isError ? (
            <p>Falha ao consultar vendas.</p>
          ) : !sales.data ? (
            <p>Consultando…</p>
          ) : (
            <>
              <p>
                {paid.length} vendas · {currency(revenue)}
              </p>
              <p className="text-text-muted">
                Pedidos digitais dos produtos vinculados no período, a partir da criação da ideia. Uma venda
                pode aparecer em mais de uma ideia.
              </p>
              {sales.data.partial || sales.data.invalid > 0 ? (
                <p>Leitura parcial. Resultado indisponível.</p>
              ) : (
                <>
                  <label className="grid gap-1">
                    Todos os custos do recorte (R$)
                    <input
                      className={field}
                      value={cost}
                      onChange={(e) => setCost(e.target.value)}
                      inputMode="decimal"
                      placeholder="Inclua taxas, impostos e anúncios"
                    />
                  </label>
                  {costs !== null ? (
                    <strong className="block text-sm">
                      {revenue > costs
                        ? 'Lucro estimado'
                        : revenue === costs
                          ? 'Equilíbrio'
                          : 'Prejuízo estimado'}{' '}
                      · {currency(revenue - costs)}
                    </strong>
                  ) : (
                    <p>Informe os custos para calcular o resultado.</p>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </details>
  );
}

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Transaction, Offer } from '@/types';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { HubSelect } from '@/shared/components/HubSelect';
import { brDay } from '@/shared/intelligence';
import type { Insight, CostRow } from '@/shared/financeInsight';
import { money, parseMoney } from '../personal/ledger';
import { ledger16, model16, roi16 } from './financeModel16';
type Props = { transactions: Transaction[]; offers: Offer[] };
const control = 'mt-1 block w-full rounded-xl border border-current/10 p-2';
function cents(value: string) {
  const n = parseMoney(value);
  return n !== null && n >= 0 ? n : null;
}
function decimal(value: string) {
  const v = cents(value);
  return v === null ? null : v / 100;
}
function fmt(v: number | null) {
  return v !== null && Number.isFinite(v) ? money(Math.round(v)) : '—';
}
function pct(v: number | null) {
  return v === null ? '—' : v.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
}
function Entry({
  label,
  value,
  edit,
  placeholder,
}: {
  label: string;
  value: string;
  edit: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label>
      {label}
      <input
        className={control}
        placeholder={placeholder || 'Informar'}
        inputMode="decimal"
        value={value}
        aria-invalid={!!value && cents(value) === null}
        onChange={(e) => edit(e.target.value)}
      />
    </label>
  );
}
function Outcome({ item, agent }: { item: CostRow; agent: boolean }) {
  const [cost, setCost] = useState(''),
    [benefit, setBenefit] = useState('');
  const actual = agent && !item.unknown ? item.cost : null;
  const basis = cost ? cents(cost) : actual;
  return (
    <details className="border-t border-current/10 py-3">
      <summary className="cursor-pointer">
        {item.name} · {item.completed}/{item.count} concluídas ·{' '}
        {agent ? 'Custo registrado ' + fmt(item.cost) : 'Automação'}{' '}
        {item.estimates > 0 && ' · inclui estimativas'}{' '}
        {agent && !!item.unknown && ' · custos ausentes em ' + item.unknown}
      </summary>
      <div className="my-3 grid gap-3 sm:grid-cols-3">
        <Entry label="Custo total (R$)" placeholder={fmt(actual)} value={cost} edit={setCost} />
        <Entry label="Benefício atribuído (R$)" value={benefit} edit={setBenefit} />
        <p>
          ROI {cost ? 'simulado' : 'estimado'}
          <strong className="block text-lg">{pct(roi16(cents(benefit), basis))}</strong>
        </p>
      </div>
    </details>
  );
}
function Operational({ data }: { data: Insight }) {
  const total = data.suppliers.reduce((sum, r) => sum + r.value, 0);
  return (
    <div className="space-y-3">
      {(data.partial || data.invalid > 0) && (
        <p role="alert" className="text-amber-400">
          Amostra parcial ou inconsistente. Confira os registros de origem antes de decidir.
        </p>
      )}
      <h4 className="font-semibold">Dependência de fornecedores</h4>
      <p className="text-text-muted">
        Participação no custo das unidades recebidas em pedidos de compra criados no período, sem frete.
      </p>
      {!total ? (
        <p>Sem compras recebidas com custo.</p>
      ) : (
        data.suppliers.map((r, i) => (
          <div key={i}>
            <p>
              {r.name} · {fmt(r.value)} · {pct(r.value / total)}
            </p>
            <div className="mt-1 h-1.5 rounded bg-current/10">
              <div
                className={'h-full rounded ' + (r.value / total > 0.5 ? 'bg-amber-400' : 'bg-primary-400')}
                style={{ width: (r.value * 100) / total + '%' }}
              />
            </div>
          </div>
        ))
      )}
      <h4 className="pt-4 font-semibold">Retorno de agentes e automações</h4>
      <p className="text-text-muted">
        Execuções criadas no período. Informe receita incremental ou economia já verificada e o custo integral
        quando houver lacunas. O cálculo desconta o custo e divide pelo investimento positivo. Evite atribuir o
        mesmo benefício ao agente e à automação.
      </p>
      {data.agents.map((r) => (
        <Outcome key={'a' + r.id} item={r} agent />
      ))}
      {data.flows.map((r) => (
        <Outcome key={'f' + r.id} item={r} agent={false} />
      ))}
      {!data.agents.length && !data.flows.length && <p>Nenhuma execução registrada no período.</p>}
      <Outcome
        item={{
          id: 'local',
          name: 'Ensaiar investimento antes da VPS',
          count: 0,
          completed: 0,
          cost: 0,
          estimates: 0,
          unknown: 0,
        }}
        agent={false}
      />
    </div>
  );
}
function Acquisition({ offers, income }: { offers: Offer[]; income: number }) {
  const [ad, setAd] = useState(''),
    [clients, setClients] = useState('');
  const spend = cents(ad),
    n = decimal(clients);
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <p className="sm:col-span-3">
        Receita recebida na seleção · {fmt(income)}. Informe os gastos e clientes desta seleção.
      </p>
      <Entry label="Investimento de aquisição (R$)" value={ad} edit={setAd} />
      <Entry label="Clientes novos confirmados" value={clients} edit={setClients} />
      <div>
        Custo por cliente
        <strong className="block text-lg">
          {fmt(spend !== null && n && Number.isInteger(n) ? spend / n : null)}
        </strong>
      </div>
      {offers.length === 0 && <p>Sem ofertas vinculadas. O cálculo abrange a empresa.</p>}
    </div>
  );
}
const fields = {
  variable: 'Custos variáveis pagos (R$)',
  hours: 'Horas trabalhadas',
  months: 'Meses de reserva',
  renewal: 'Renovação esperada (%)',
};
function Report({ offers, transactions, month }: { month: string } & Props) {
  const { isOwner, uid, orgId } = useOrgQueryScope();
  const from = month + '-01';
  const start = Date.parse(from + 'T00:00:00-03:00');
  const end = Math.min(Date.now(), Date.UTC(+month.slice(0, 4), +month.slice(5), 1, 3) - 1);
  const to = brDay(end);
  const [show, setShow] = useState(false);
  const [id, select] = useState('');
  const [values, set] = useState({ variable: '', hours: '', months: '3', renewal: '90' });
  const query = useQuery({
    queryKey: ['finance-insight', orgId, uid, from, to],
    enabled: !!orgId && isOwner && show,
    queryFn: ({ signal }) => growthRequest<Insight>(orgId!, 'finance-insight', undefined, { from, to }, signal),
    staleTime: 180000,
    retry: false,
  });
  const result = useMemo(() => ledger16(transactions, offers, start, end), [transactions, offers, start, end]);
  const { all } = result;
  const costs = cents(values.variable),
    renewal = decimal(values.renewal);
  const sim = model16(all, costs, decimal(values.hours), decimal(values.months), renewal);
  return (
    <div className="space-y-4">
      <p className="text-text-muted">
        Pagamentos de {from} a {to} em Brasília. Os campos são temporários. Não alteram o caixa. Com o mês
        aberto, os valores são parciais.
      </p>
      {!!result.invalid && <p role="alert">Lançamentos inválidos ficaram fora da análise.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
          <Entry key={k} label={fields[k]} value={values[k]} edit={(value) => set({ ...values, [k]: value })} />
        ))}
      </div>
      {((costs !== null && costs > all.expense) ||
        (renewal !== null && renewal > 100) ||
        Object.values(values).some((v) => v && cents(v) === null)) && (
        <p role="alert">
          Confira os valores positivos. Custos variáveis fazem parte dos {fmt(all.expense)} pagos e a renovação
          vai até 100%.
        </p>
      )}
      <div className="hub-metric-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(
          [
            ['Equilíbrio', sim.breakEven, 'Custos fixos ÷ margem de contribuição positiva'],
            ['Resultado por hora', sim.perHour, 'Entradas menos saídas ÷ horas trabalhadas'],
            ['Reserva desejada', sim.reserve, 'Despesas observadas × meses'],
            ['Próxima recorrência', sim.next, 'Base paga recorrente de ' + fmt(all.recurring)],
          ] as const
        ).map(([label, v, note]) => (
          <div className="hub-metric-tile" key={label}>
            <span data-hub-metric-label>{label}</span>
            <strong data-hub-metric-value>{all.entries ? fmt(v) : '—'}</strong>
            <small data-hub-metric-note>{note}</small>
          </div>
        ))}
      </div>
      <details>
        <summary className="cursor-pointer font-semibold">
          Resultado por nicho · {fmt(all.income - all.expense)}
        </summary>
        <p className="py-2 text-text-muted">
          Caixa pago por nicho da oferta atual. Despesas gerais permanecem sem rateio. O saldo por nicho não
          representa lucro contábil.
        </p>
        {result.sectors.map(([sector, row]) => (
          <div className="flex flex-wrap justify-between gap-2 border-t border-current/10 py-2" key={sector}>
            <strong>{sector}</strong>
            <span>
              Entradas {fmt(row.income)} · Saídas {fmt(row.expense)}
            </span>
            <span>{fmt(row.income - row.expense)}</span>
          </div>
        ))}
        {!all.entries && <p>Sem pagamentos registrados.</p>}
      </details>
      <details>
        <summary className="cursor-pointer font-semibold">Custo de aquisição por produto</summary>
        <label className="my-3 block">
          Oferta do período
          <HubSelect className={control} value={id} onChange={(e) => select(e.target.value)}>
            <option value="">Empresa inteira</option>
            {offers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </HubSelect>
        </label>
        <Acquisition
          key={id}
          offers={offers}
          income={
            id
              ? ledger16(
                  transactions.filter((t) => t.offerId === id),
                  offers,
                  start,
                  end,
                ).all.income
              : all.income
          }
        />
      </details>
      {isOwner && (
        <>
          <button
            className="rounded-lg bg-primary-500/10 p-3 text-primary-400"
            aria-expanded={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Recolher' : 'Consultar'} fornecedores, agentes e automações
          </button>
          {show &&
            (query.isError ? (
              <button className="block" onClick={() => void query.refetch()}>
                Consulta indisponível. Tentar novamente
              </button>
            ) : query.data ? (
              <Operational data={query.data} />
            ) : (
              <p role="status">Consultando registros…</p>
            ))}
        </>
      )}
    </div>
  );
}
export default function Intelligence16(props: Props) {
  const current = brDay(Date.now()).slice(0, 7);
  const [month, change] = useState(current);
  const { orgId, uid } = useOrgQueryScope();
  const hidden = useHubPrivacy();
  if (hidden) return <p>Inteligência financeira · ****</p>;
  return (
    <section className="hub-panel mb-6 space-y-4 p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold">Inteligência financeira</h3>
        <label>
          Mês de referência
          <input
            type="month"
            className={control}
            value={month}
            min="2000-01"
            max={current}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      </div>
      {month >= '2000-01' && month <= current ? (
        <Report key={JSON.stringify([orgId, uid, month])} month={month} {...props} />
      ) : (
        <p>Escolha um mês válido até o mês atual.</p>
      )}
    </section>
  );
}

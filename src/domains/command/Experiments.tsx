import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';
import { growthRequest } from '@/shared/growth/growthApi';
import type { GrowthOverview } from '@/shared/growth/contracts';
import { LabRecords, field, action, MetricTile } from './LabRecords';
import {
  brl,
  quantity,
  percentage,
  metrics,
  variant,
  validGroup,
  evaluate,
  fromGrowth,
  todayBR,
  type Metric,
  type Variant,
} from './laboratory';

const categories = [
  'Título',
  'Preço',
  'Página',
  'Criativo',
  'Oferta',
  'Checkout',
  'Público',
  'Sequência de mensagens',
  'Horário',
  'Outro',
];
const phases = ['Planejado', 'Em andamento', 'Pausado', 'Concluído'];
const defaults = () => ({
  category: categories[0],
  phase: phases[0],
  hypothesis: '',
  metric: 'Compra' as Metric,
  minimum: 200,
  from: todayBR(),
  to: todayBR(),
  a: variant('Controle'),
  b: variant('Alternativa'),
  notes: '',
  source: 'Manual',
});
type Test = ReturnType<typeof defaults>;
function valid(x: Test) {
  return (
    !!x.a &&
    !!x.b &&
    typeof x.a.label === 'string' &&
    typeof x.b.label === 'string' &&
    [x.a.publication, x.b.publication, x.hypothesis, x.notes, x.source, x.from, x.to].every(
      (v) => typeof v === 'string',
    ) &&
    categories.includes(x.category) &&
    phases.includes(x.phase) &&
    validGroup(x.a) &&
    validGroup(x.b) &&
    Number.isSafeInteger(x.minimum) &&
    x.minimum >= 1 &&
    !!x.from &&
    !!x.to &&
    x.from <= x.to &&
    metrics.includes(x.metric)
  );
}
const labels = {
  visitors: 'Visitantes únicos',
  conversions: 'Convertidos únicos',
  revenue: 'Receita (R$)',
  cost: 'Gastos (R$)',
};

function Editor({ x, edit, orgId }: { x: Test; edit: (v: Test) => void; orgId: string }) {
  const [message, setMessage] = useState('');
  const [importing, setImporting] = useState(false);
  const { from, to } = x;
  const ok = !!from && !!to && from <= to && to <= todayBR() && Date.parse(to) - Date.parse(from) < 90 * 86400000;
  const query = useQuery({
    queryKey: ['experiment-sources', orgId, from, to],
    enabled: importing && ok,
    queryFn: ({ signal }) => growthRequest<GrowthOverview>(orgId, 'overview', undefined, { from, to }, signal),
    staleTime: 60000,
    retry: 1,
  });
  const report = query.data;
  const stats = evaluate(x.a, x.b, x.minimum);
  const update = (partial: Partial<Test>, reset = false) => {
    setMessage('');
    edit({
      ...x,
      ...partial,
      ...(reset && x.source !== 'Manual' ? { source: 'Editado após importação. Revise os totais.' } : {}),
    });
  };
  function read() {
    if (!report) return;
    try {
      const {
        groups: [a, b],
        excluded,
      } = fromGrowth(report, x.a, x.b, x.metric);
      if (!a.visitors || !b.visitors)
        throw new Error('As duas publicações precisam de visitantes identificados e exclusivos.');
      edit({
        ...x,
        a,
        b,
        source:
          'Crescimento · ' +
          new Date().toLocaleString('pt-BR') +
          ' · ' +
          quantity(excluded) +
          ' visitantes em ambas as variantes excluídos',
      });
      setMessage('Totais importados. Confira os gastos e salve o registro.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Falha ao importar.');
    }
  }
  const sources = Array.from(new Set(report?.sessions.map((s) => s.publicationId).filter(Boolean)));
  const names = new Map(report?.publications.map((p) => [p.id, p.creative]));
  return (
    <>
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {(
          [
            ['category', 'Objeto', categories],
            ['phase', 'Situação', phases],
            ['metric', 'Conversão', metrics],
          ] as const
        ).map(([key, label, values]) => (
          <label key={key}>
            {label}
            <HubSelect
              className={field}
              value={x[key]}
              onChange={(e) => update({ [key]: e.target.value }, key === 'metric')}
            >
              {values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </HubSelect>
          </label>
        ))}
        <label>
          Início
          <input
            type="date"
            value={from}
            className={field}
            onChange={(e) => update({ from: e.target.value }, true)}
          />
        </label>
        <label>
          Fim
          <input type="date" value={to} className={field} onChange={(e) => update({ to: e.target.value }, true)} />
        </label>
        <label>
          Amostra mínima por grupo
          <input
            type="number"
            min={1}
            value={Number.isFinite(x.minimum) ? x.minimum : ''}
            className={field}
            onChange={(e) => update({ minimum: e.target.valueAsNumber })}
          />
        </label>
        <label className="sm:col-span-2 lg:col-span-3">
          Hipótese
          <input
            className={field}
            maxLength={500}
            placeholder="A mudança na página B aumenta as compras?"
            value={x.hypothesis}
            onChange={(e) => update({ hypothesis: e.target.value })}
          />
        </label>
      </div>
      <details className="my-4 text-sm">
        <summary className="cursor-pointer text-primary-400">
          Distribuir visitantes entre duas versões do site
        </summary>
        <p className="my-3">
          Na página que usa o Hub Journey, adicione a opção abaixo em HubJourney.init após consentimento. Use dois
          IDs de publicação diferentes. O navegador mantém o grupo pelo cookie do visitante. A opção substitui a
          atribuição de conteúdo durante o teste.
        </p>
        <div className="my-2 grid gap-3 sm:grid-cols-2">
          {(['a', 'b'] as const).map((k) => (
            <label key={k}>
              ID de publicação {k.toUpperCase()}
              <input
                className={field}
                maxLength={100}
                value={x[k].publication}
                onChange={(e) => update({ [k]: { ...x[k], publication: e.target.value } }, true)}
              />
            </label>
          ))}
        </div>
        {x.a.publication !== x.b.publication &&
        [x.a.publication, x.b.publication].every((id) => /^[A-Za-z0-9_-]{1,100}$/.test(id)) ? (
          <code className="block break-all">experiment: {JSON.stringify([x.a.publication, x.b.publication])}</code>
        ) : (
          <p>Escolha as duas publicações em Usar dados do Crescimento para gerar a configuração.</p>
        )}
        <p className="mt-3">
          Mostre o conteúdo A com o seletor html[data-hub-variant="a"] e B com html[data-hub-variant="b"]. Mantenha
          uma versão padrão sem consentimento. A divisão é aproximadamente 50/50. Remova a opção no site para
          encerrar a distribuição. A fase salva aqui serve para organização.
        </p>
      </details>
      <div className="my-5 text-sm">
        <button className={action} aria-expanded={importing} onClick={() => setImporting(!importing)}>
          {importing ? 'Fechar importação' : 'Usar dados do Crescimento'}
        </button>
        {importing &&
          (!ok ? (
            <p>Use até 90 dias, sem datas futuras.</p>
          ) : query.isError ? (
            <button className={action} onClick={() => void query.refetch()}>
              Falha na consulta · Tentar novamente
            </button>
          ) : query.isFetching ? (
            <p>Consultando…</p>
          ) : (
            <>
              <p className="my-2 text-text-muted">
                A importação substitui os totais das duas variantes. Usamos visitantes exclusivos de cada
                publicação e pedidos próprios pagos vinculados ao visitante e à mesma UTM de conteúdo. Gastos sem
                registro entram como zero.
              </p>
              {sources.length < 2 ? (
                <p>Faltam duas publicações com sessões neste período.</p>
              ) : (
                <button className={action} onClick={read}>
                  Substituir totais pelas publicações selecionadas
                </button>
              )}
            </>
          ))}
        <p role="status" className="my-2">
          {message}
        </p>
        <small>Origem dos totais · {x.source}</small>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {(['a', 'b'] as const).map((k) => {
          const v = x[k];
          const change = (patch: Partial<Variant>) => update({ [k]: { ...v, ...patch } }, true);
          return (
            <fieldset
              key={k}
              className="grid min-w-0 grid-cols-2 gap-3 border-t border-text-muted/20 py-3 text-sm"
            >
              <legend className="pr-3 font-semibold">Variante {k.toUpperCase()}</legend>
              <label className="col-span-2">
                Descrição
                <input
                  className={field}
                  maxLength={160}
                  value={v.label}
                  onChange={(e) => update({ [k]: { ...v, label: e.target.value } })}
                />
              </label>
              {importing && (
                <label className="col-span-2">
                  Publicação
                  <HubSelect
                    className={field}
                    value={v.publication}
                    onChange={(e) => change({ publication: e.target.value })}
                  >
                    <option value="">Escolha a publicação</option>
                    {v.publication && !sources.includes(v.publication) && (
                      <option value={v.publication}>{v.publication}</option>
                    )}
                    {sources.map((id) => (
                      <option key={id} value={id}>
                        {names.get(id) || 'Publicação'} · {id}
                      </option>
                    ))}
                  </HubSelect>
                </label>
              )}
              {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
                <label key={key}>
                  {labels[key]}
                  <input
                    type="number"
                    min={0}
                    step={key === 'cost' || key === 'revenue' ? 0.01 : 1}
                    className={field}
                    value={Number.isFinite(v[key]) ? v[key] : ''}
                    onChange={(e) => change({ [key]: e.target.valueAsNumber })}
                  />
                </label>
              ))}
              {validGroup(v) && v.visitors > 0 && (
                <div className="col-span-2">
                  <div className="mb-2 flex flex-wrap justify-between gap-2">
                    <strong>{percentage(v.conversions / v.visitors)} de conversão</strong>
                    <span>{brl(v.revenue - v.cost)} após gastos</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-text-muted/15">
                    <div
                      className={k === 'a' ? 'h-full bg-primary-400' : 'h-full bg-emerald-400'}
                      style={{ width: (100 * v.conversions) / v.visitors + '%' }}
                    />
                  </div>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>
      <div aria-live="polite" className="my-5 text-sm">
        {!valid(x) ? (
          <p role="alert">
            Confira datas, descrições, valores e contagens. Convertidos não podem superar visitantes.
          </p>
        ) : !stats ? (
          <p>Adicione visitantes aos dois grupos para avaliar os resultados.</p>
        ) : (
          <>
            <h3 className="text-lg font-semibold">
              {!stats.enough
                ? 'Amostra insuficiente'
                : stats.winner
                  ? 'Maior conversão observada em ' + stats.winner
                  : 'Sem diferença estatística clara'}
            </h3>
            <div className="hub-metric-grid my-3 sm:grid-cols-3">
              <MetricTile
                label="Variação de B sobre A"
                value={stats.lift === null ? '—' : percentage(stats.lift)}
              />
              <MetricTile
                label="Diferença de conversão"
                value={quantity(stats.diff * 100) + ' p.p.'}
                note={
                  stats.enough
                    ? 'IC 95% de ' + quantity(stats.low * 100) + ' a ' + quantity(stats.high * 100) + ' p.p.'
                    : 'Aguardando amostra'
                }
              />
              <MetricTile
                label="Impacto por mil visitantes"
                value={brl(stats.impact)}
                note="B menos A, após gastos"
              />
            </div>
          </>
        )}
        <p className="text-text-muted">
          Distribua o tráfego aleatoriamente fora do Hub e respeite o prazo combinado. O intervalo normal
          aproximado exige a amostra mínima e ao menos dez conversões e dez não conversões por grupo. Comparações
          observacionais não provam causalidade.
        </p>
      </div>
      <label className="text-sm">
        Decisão e aprendizados
        <textarea
          value={x.notes}
          maxLength={2000}
          onChange={(e) => update({ notes: e.target.value })}
          className={field}
        />
      </label>
    </>
  );
}

export default function Experiments({ orgId }: { orgId: string }) {
  const masked = useHubPrivacy();
  if (masked) return <p>Experimentos ocultos no modo privacidade.</p>;
  return (
    <section className="hub-panel p-5">
      <h2 className="text-lg font-semibold">Laboratório de experimentos A/B</h2>
      <p className="text-sm text-text-muted">
        Compare grupos independentes com dados manuais ou importe duas publicações do Crescimento.
      </p>
      <LabRecords key={orgId} orgId={orgId} bucket="enterpriseExperiments" create={defaults} valid={valid}>
        {(x, edit) => <Editor x={x} edit={edit} orgId={orgId} />}
      </LabRecords>
    </section>
  );
}

import {useProductContext} from '@/shared/context26';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { HubSelect } from '@/shared/components/HubSelect';
import { growthRequest } from '@/shared/growth/growthApi';
import { brDay, windowFor, periods, currency, type Activity, type Intelligence, type PeriodKey } from '@/shared/intelligence';
import { ArchivePanel } from './ArchivePanel';
import { HistoryChart } from './HistoryChart';
import PulseDelivery from './PulseDelivery';

const fmt = (n: number) =>
  new Date(n).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
function Timeline({ orgId, events, data }: { orgId:string; events: Activity[]; data: Intelligence }) {
  const {productId}=useProductContext();
  const [term, setTerm] = useState('');
  const [limit, setLimit] = useState(40);
  const [day, setDay] = useState('');
  const [filters, set] = useState<Record<string, string>>({});
  const fields = ['module', 'agent', 'product', 'niche'] as const;
  const rows = events.filter(
    (e) =>
      (!productId || e.productId===productId) &&
      (!day || new Date(e.at - 10800000).toISOString().slice(0, 10) === day) &&
      fields.every((k) => !filters[k] || filters[k] === e[k]) &&
      Object.values(e).join(' ').toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <section className="space-y-4">
      {productId&&<p className="text-sm text-text-muted">Eventos do produto selecionado. As capturas, o gráfico e os totais abaixo abrangem a empresa.</p>}
      <ArchivePanel key={day||data.to} org={orgId} day={day||data.to}/>
      <HistoryChart data={data} selected={day} select={value=>{setDay(value);setLimit(40)}}/>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <input
          type="search"
          aria-label="Pesquisar atividade"
          placeholder="Buscar atividade…"
          className="rounded-xl border border-current/15 p-2"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <label className="text-xs text-text-muted">Dia em Brasília
          <input type="date" value={day} min={data.from} max={data.to} onChange={(e) => setDay(e.target.value)} className="mt-1 block w-full rounded-xl border border-current/15 bg-transparent p-2" />
        </label>
        {fields.map((k, i) => {
          const label = ['Módulos', 'Agentes ou autores', 'Produtos', 'Nichos ou categorias'][i];
          return (
            <HubSelect
              key={k}
              aria-label={label}
              value={filters[k] || ''}
              onChange={(e) => set({ ...filters, [k]: e.target.value })}
            >
              <option value="">{label}</option>
              {[...new Set(events.filter(e=>!productId||e.productId===productId).map((e) => e[k]).filter(Boolean))].sort().map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </HubSelect>
          );
        })}
      </div>
      <section className="hub-panel space-y-2 p-4" aria-label="Comparação do período">
        <p className="text-xs text-text-muted">{data.from} a {data.to} · Período anterior equivalente {data.previousMetrics ? 'disponível' : 'indisponível'} · {data.partial.length ? 'Leitura parcial' : 'Leitura completa'} · Consulta em {fmt(data.readAt)}</p>
        <div className="hub-metric-grid sm:grid-cols-3">
          {[
            ['Vendas', data.metrics.orders, data.previousMetrics?.orders],
            ['Receita comercial', currency(data.metrics.cents), data.previousMetrics && currency(data.previousMetrics.cents)],
            ['Sessões', data.metrics.sessions, data.previousMetrics?.sessions],
          ].map(([label, value, before]) => <div className="hub-metric-tile" key={label}>
            <span data-hub-metric-label>{label}</span><strong data-hub-metric-value>{value}</strong>
            <span data-hub-metric-note>Anterior {before ?? '—'}</span>
          </div>)}
        </div>
        <p className="text-xs text-text-muted">Valores de vendas e tráfego registrados. Os eventos abaixo usam o cadastro atual. Consulte a captura acima para ver o estado registrado na data.</p>
      </section>
      <p className="text-xs text-text-muted">
        {rows.length} registros · Horário de Brasília. Eventos limitados a 100 por fonte no intervalo. Fonte exibida em cada registro.
      </p>
      <ol className="border-l border-current/15 pl-4">
        {rows.slice(0, limit).map((e) => (
          <li key={e.id} className="relative border-b border-current/10">
            <span className="absolute -left-[21px] top-6 h-2 w-2 rounded-full bg-primary-400" />
            <Link
              to={e.link}
              target={e.link === '/ideas-studio' ? '_blank' : undefined}
              rel="noopener noreferrer"
              className="grid gap-1 py-4 hover:text-primary-400 md:grid-cols-[9rem_1fr_auto]"
            >
              <time className="text-xs text-text-muted">{fmt(e.at)}</time>
              <div className="min-w-0 break-words">
                <b>{e.title}</b>
                <p className="text-sm text-text-muted">
                  {[e.module, e.agent, e.product !== e.title && e.product, e.niche, e.dateKind || 'Data registrada'].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="text-xs">{e.status} ↗</span>
            </Link>
          </li>
        ))}
      </ol>
      {!rows.length && <p>Nenhum evento neste recorte.</p>}
      {limit < rows.length && <button onClick={() => setLimit(limit + 40)}>Carregar mais</button>}
    </section>
  );
}
export default function Insights({ orgId, mode, masked }: { orgId: string; mode: string; masked: boolean }) {
  const [windowKey, setKey] = useState<PeriodKey>(mode === 'historico' ? 'today' : 'daily');
  const [historyRange, setHistoryRange] = useState<{ from: string; to: string } | null>(null);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [rangeError, setRangeError] = useState('');
  const [agent, setAgent] = useState('');
  const [requestKey, setRequest] = useState(() => crypto.randomUUID());
  const query = useQuery({
    queryKey: ['intelligence', orgId, windowKey, mode === 'historico' ? historyRange : null],
    queryFn: ({ signal }) =>
      historyRange && mode === 'historico'
        ? growthRequest<Intelligence>(orgId, 'intelligence-range', undefined, historyRange, signal)
        : growthRequest<Intelligence>(orgId, 'intelligence', undefined, { window: windowKey }, signal),
    staleTime: 90000,
    retry: 1,
    enabled: !masked,
  });
  const task = useMutation({
    mutationFn: () =>
      growthRequest<{ status: string }>(orgId, 'insight-action', {
        agentId: agent,
        window: windowKey,
        requestKey,
      }),
  });
  const data = query.data;
  const pulse = mode === 'pulse';
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [masked, mode, windowKey],
  );
  if (masked) return <p className="hub-panel p-6">**** · Relatório oculto pelo modo privacidade.</p>;
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            {pulse ? 'Hub Pulse' : mode === 'historico' ? 'Linha do tempo' : 'Inteligência comercial'}
          </h2>
          <p className="text-sm text-text-muted">
            {data && data.from + ' a ' + data.to + ' · Consulta em ' + fmt(data.readAt)}
          </p>
        </div>
        {mode === 'historico' && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const start = Date.parse(fromInput + 'T00:00:00-03:00');
          const end = Date.parse(toInput + 'T23:59:59.999-03:00');
          if (Number.isFinite(start) && Number.isFinite(end) && start <= end && end - start <= 31 * 86400000 && toInput <= brDay(Date.now())) { setRangeError(''); setHistoryRange({ from: fromInput, to: toInput }); }
          else setRangeError('Escolha um intervalo passado de até 31 dias.');
        }}>
          <label className="text-xs">De<input className="block rounded-xl border border-current/15 bg-transparent p-2" type="date" max={brDay(Date.now())} required value={fromInput} onChange={(event) => setFromInput(event.target.value)} /></label>
          <label className="text-xs">Até<input className="block rounded-xl border border-current/15 bg-transparent p-2" type="date" max={brDay(Date.now())} required value={toInput} onChange={(event) => setToInput(event.target.value)} /></label>
          <button type="submit" className="hub-button">Explorar período</button>
          {historyRange && <button type="button" onClick={() => setHistoryRange(null)}>Voltar ao período rápido</button>}
          <p className="w-full text-xs text-text-muted">Selecione até 31 dias por consulta.</p>
          {rangeError && <p role="alert" className="w-full text-xs text-amber-500">{rangeError}</p>}
        </form>}
        <div className="w-64">
          <HubSelect
            aria-label="Janela de análise"
            value={windowKey}
            onChange={(e) => {
              setKey(e.target.value as PeriodKey);
              setHistoryRange(null);
              task.reset();
              setRequest(crypto.randomUUID());
            }}
          >
            {Object.entries(periods).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </HubSelect>
        </div>
      </header>
      {query.isError ? (
        <>
          {mode==='historico' && <ArchivePanel org={orgId} day={historyRange?.to??windowFor(windowKey,Date.now()).to}/>}
          <button onClick={() => void query.refetch()}>Indicadores indisponíveis · Tentar novamente</button>
        </>
      ) : !data ? (
        <p role="status">Consultando indicadores…</p>
      ) : (
        <>
          {!!data.partial.length && (
            <p role="alert" className="text-amber-500">
              Leitura parcial · {data.partial.join(' · ')}
            </p>
          )}
          {mode === 'historico' ? (
            <Timeline orgId={orgId} key={data.from + data.to} events={data.activity} data={data} />
          ) : (
            <>
              <section className="hub-panel space-y-4 p-5">
                <p className="max-w-3xl text-lg leading-relaxed">{data.summary}</p>
                <p className="text-xs text-text-muted">
                  Regras locais · Valores comerciais após estornos registrados, antes de custos. Afiliados entram
                  pela comissão.{' '}
                  {windowKey === 'today'
                    ? 'O dia em andamento não é comparado.'
                    : 'Comparação com o período anterior completo quando há dados suficientes.'}
                </p>
                {pulse && 'speechSynthesis' in window && (
                  <div className="flex gap-4 text-primary-400">
                    <button
                      onClick={() => {
                        speechSynthesis.cancel();
                        const speech = new SpeechSynthesisUtterance(data.summary);
                        speech.lang = 'pt-BR';
                        speechSynthesis.speak(speech);
                      }}
                    >
                      Ouvir resumo
                    </button>
                    <button onClick={() => speechSynthesis.cancel()}>Parar</button>
                  </div>
                )}
                {!pulse && (
                  <div className="hub-metric-grid sm:grid-cols-3">
                    {[
                      ['Vendas', data.metrics.orders],
                      ['Receita comercial', currency(data.metrics.cents)],
                      ['Sessões', data.metrics.sessions],
                    ].map(([label, value]) => (
                      <div className="hub-metric-tile" key={label}>
                        <span data-hub-metric-label>{label}</span>
                        <strong data-hub-metric-value>{value}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <div className="grid gap-3 md:grid-cols-2">
                <h3 className="font-semibold md:col-span-2">Oportunidades e alertas</h3>
                {data.signals.map((s) => (
                  <article key={s.title+s.link} className="hub-panel space-y-2 p-5">
                    <b
                      className={
                        s.priority === 'attention'
                          ? 'text-amber-500'
                          : s.priority === 'good'
                            ? 'text-emerald-500'
                            : ''
                      }
                    >
                      {s.title}
                    </b>
                    <p className="text-sm text-text-muted">{s.evidence}</p>
                    <Link className="text-sm text-primary-400" to={s.link}>
                      {s.action} →
                    </Link>
                  </article>
                ))}
              </div>
              <section className="hub-panel space-y-3 p-5">
                <h3>Análise por agente</h3>
                <p className="text-sm text-text-muted">
                  Envia apenas os indicadores agregados para a fila. A execução depende da VPS, do agente e das
                  aprovações de Operações.
                </p>
                {data.agents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    <HubSelect
                      aria-label="Agente responsável"
                      value={agent}
                      onChange={(e) => {
                        setAgent(e.target.value);
                        task.reset();
                        setRequest(crypto.randomUUID());
                      }}
                    >
                      <option value="">Escolha um agente</option>
                      {data.agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </HubSelect>
                    <button
                      disabled={!agent || task.isPending || task.isSuccess}
                      onClick={() => task.mutate()}
                      className="text-primary-400 disabled:opacity-50"
                    >
                      Solicitar análise
                    </button>
                  </div>
                )}
                {task.isError && <p role="alert">{task.error.message}</p>}
                {task.isSuccess && <p role="status">Pedido registrado · {task.data.status}</p>}
                <Link to="/operations">Abrir Operações →</Link>
              </section>
            </>
          )}
        </>
      )}
      {pulse && <PulseDelivery orgId={orgId} />}
    </div>
  );
}

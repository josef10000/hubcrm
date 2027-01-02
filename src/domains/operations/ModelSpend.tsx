import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleDollarSign, Timer, Boxes, ChartColumn } from 'lucide-react';
import type { Overview } from '@/shared/operations/contracts';
import { HubSelect } from '@/shared/components/HubSelect';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { Button } from '@shared/design-system';
import { Field } from './components/OperationsElements';
import { brlInput, formatMoney, parseCents, providerMeta } from './operationsMeta';
import { allocation, costGroups, dimensions, type Dimension } from './modelAccounting';

export function ModelSpend({ data, storageKey }: { data: Overview; storageKey: string }) {
  const masked = useHubPrivacy();
  const [group, setGroup] = useState<Dimension>('agentId');
  const [period, setPeriod] = useState('month');
  const [fixed, setFixed] = useState(() => {
    try {
      return parseCents(localStorage.getItem(storageKey) ?? '') ?? 0;
    } catch {
      return 0;
    }
  });
  const [draft, setDraft] = useState(brlInput(fixed));
  const [feedback, setFeedback] = useState('');
  const { usage, executions } = data;
  const selected = executions.filter(
    (e) =>
      period === 'all' ||
      new Date(e.startedAtMs ?? e.createdAtMs)
        .toISOString()
        .startsWith(period === 'day' ? usage.day : usage.month),
  );
  const rows = costGroups(selected, group, executions);
  const split = allocation(data, fixed);
  const show = (value: string | number) => (masked ? '****' : value);
  const metrics = [
    {
      label: 'Execuções do mês',
      value: formatMoney(usage.monthlySpentCents),
      note: 'Inclui estimativas do servidor',
      icon: ChartColumn,
    },
    {
      label: 'Reservado',
      value: formatMoney(usage.monthlyReservedCents),
      note: 'Ainda em processamento',
      icon: Timer,
    },
    { label: 'Custos fixos', value: formatMoney(fixed), note: 'VPS e assinaturas mensais', icon: Boxes },
    {
      label: 'Total do mês',
      value: formatMoney(fixed + usage.monthlySpentCents),
      note: 'Exclui reservas em aberto',
      icon: CircleDollarSign,
    },
  ];
  function title(key: string) {
    if (!key) return 'Sem registro histórico';
    if (group === 'agentId') return data.agents.find((a) => a.id === key)?.name ?? key;
    if (group === 'runProvider') return key === 'opencode-go' ? 'OpenCode Go' : 'Auxiliar';
    if (group === 'parentExecutionId' || group === 'id')
      return executions.find((e) => e.id === key)?.title ?? 'Origem fora da amostra';
    return (
      (
        {
          coding: 'Programação',
          content: 'Conteúdo',
          general: 'Geral',
          chat: 'Chat',
          hub: 'Hub',
          whatsapp: 'WhatsApp',
          telegram: 'Telegram',
        } as Record<string, string>
      )[key] ?? key
    );
  }
  return (
    <>
      <div className="ops-section-heading">
        <div>
          <h2>Modelos e custos</h2>
          <p>JEV Hub · Orçamento em dólares americanos · {show(usage.month)}</p>
        </div>
        <Link to="/operations?tab=policies" className="ops-text-button">
          Definir limites →
        </Link>
      </div>
      <div className="hub-metric-grid grid grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, note, icon: Icon }) => (
          <div key={label} className="hub-metric-tile" data-hub-metric-tone="neutral">
            <Icon data-hub-metric-icon size={16} />
            <span data-hub-metric-label>{label}</span>
            <strong data-hub-metric-value>{show(value)}</strong>
            <small data-hub-metric-note>{note}</small>
          </div>
        ))}
      </div>
      <section className="ops-divider">
        <h3>Consumo por execução</h3>
        <p className="ops-note">
          Amostra dos últimos 50 pedidos por data de início ou criação em UTC. A amostra mostra a tentativa mais
          recente e o total inclui novas tentativas. Os totais acima usam o mês completo. Valores estimados
          ficam separados dos informados.
        </p>
        <div className="ops-form-columns">
          <Field label="Agrupar por">
            <HubSelect value={group} onChange={(e) => setGroup(e.target.value as Dimension)}>
              {Object.entries(dimensions).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </HubSelect>
          </Field>
          <Field label="Período da amostra">
            <HubSelect value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="day">Hoje</option>
              <option value="month">Mês atual</option>
              <option value="all">Toda a amostra</option>
            </HubSelect>
          </Field>
        </div>
        {!rows.length && (
          <p className="ops-note">
            Nenhum pedido neste período. Os dados aparecem após as primeiras execuções.
          </p>
        )}
        <ul className="ops-recent-list">
          {rows.map(([key, row]) => (
            <li key={key}>
              <div className="min-w-0 break-words">
                <strong>
                  {!masked &&
                  ['id', 'parentExecutionId'].includes(group) &&
                  executions.some((e) => e.id === key) ? (
                    <Link
                      className="text-primary-400"
                      to={'/operations?executionId=' + encodeURIComponent(key)}
                    >
                      {title(key)} ↗
                    </Link>
                  ) : (
                    show(title(key))
                  )}
                </strong>
                <small>
                  {show(row.count)} pedidos · {show(row.failed)} falhas · {show(row.pending)} sem custo
                  informado
                </small>
                <small>
                  {row.completed + row.failed
                    ? show(
                        Math.round((100 * row.completed) / (row.completed + row.failed)) +
                          '% concluídos entre sucessos e falhas',
                      )
                    : 'Sem resultado final'}{' '}
                  · {show(row.retries)} novas tentativas
                </small>
                <small>
                  {row.measured
                    ? show(row.tokens.toLocaleString('pt-BR') + ' tokens em ' + row.measured + ' pedidos')
                    : 'Tokens indisponíveis'}{' '}
                  ·{' '}
                  {row.timed
                    ? show('Duração média de ' + Math.round(row.latency / row.timed / 1000) + ' s')
                    : 'Sem duração'}
                </small>
              </div>
              <div>
                <strong>{!row.confirmed ? '—' : show(formatMoney(row.cost))}</strong>
                <small>Estimativa adicional {show(formatMoney(row.estimated))}</small>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <details className="ops-divider">
        <summary className="cursor-pointer">VPS e assinaturas</summary>
        <p className="ops-note">
          Informe o total mensal fixo sem incluir cobranças por uso já registradas. Sincronizado por organização, sem
          gerar lançamento ou alterar a franquia do provedor.
        </p>
        {!masked && (
          <form
            className="ops-form"
            onSubmit={(event) => {
              event.preventDefault();
              const cents = parseCents(draft);
              if (cents === null || cents > 999999999) return setFeedback('Confira o valor em dólares.');
              try {
                localStorage.setItem(storageKey, brlInput(cents));
      window.dispatchEvent(new Event('flow-local-save'));
                setFixed(cents);
                setFeedback('Custo mensal salvo neste navegador.');
              } catch {
                setFeedback('O navegador não permitiu salvar.');
              }
            }}
          >
            <Field label="Total mensal (US$)">
              <input
                inputMode="decimal"
                maxLength={15}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </Field>
            <Button type="submit" size="sm">
              Salvar custo fixo
            </Button>
            <span role="status">{feedback}</span>
          </form>
        )}
        {fixed > 0 && !masked && (
          <div className="mt-4">
            <strong>Rateio mensal por agente</strong>
            <p className="ops-note">
              Proporcional ao consumo registrado, incluindo estimativas. O rateio ajuda a comparar custos e não
              altera a cobrança por tarefa.
            </p>
            <ul className="ops-recent-list">
              {split.shares.map((row) => (
                <li key={row.id}>
                  <div>
                    <strong>
                      {data.agents.find((a) => a.id === row.id)?.name ?? 'Agente fora do cadastro'}
                    </strong>
                    <small>
                      Uso {formatMoney(row.usage)} · fixo {formatMoney(row.share)}
                    </small>
                    {row.estimated > 0 && <small>Do uso, {formatMoney(row.estimated)} estimados</small>}
                  </div>
                  <strong>{formatMoney(row.share + row.usage)}</strong>
                </li>
              ))}
            </ul>
            {split.unassigned > 0 && (
              <p className="ops-note">Sem base individual para distribuir {formatMoney(split.unassigned)}.</p>
            )}
          </div>
        )}
      </details>
      <section className="ops-divider">
        <h3>Modelos por agente</h3>
        <p className="ops-note">
          No novo pedido, use a seleção automática para escolher um agente disponível. O Go atende programação.
          A rota auxiliar exige um modelo compatível com a API configurada.
        </p>
        <ul className="ops-recent-list">
          {data.agents.map((a) => (
            <li key={a.id}>
              <div>
                <strong>{show(a.name)}</strong>
                <small>
                  {providerMeta[a.provider].name} · {show(a.model || 'Modelo pendente')}
                </small>
              </div>
              <span>{a.enabled ? 'Habilitado' : 'Desativado'}</span>
            </li>
          ))}
        </ul>
        <Link to="/operations?tab=agents" className="ops-text-button">
          Configurar agentes →
        </Link>
      </section>
    </>
  );
}

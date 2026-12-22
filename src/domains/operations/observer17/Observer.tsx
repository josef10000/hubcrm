import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import { useMemoryLibrary } from '@/shared/memory/useMemoryLibrary';
import { empty, issue, revise, type Scope } from '@/shared/memory/library';
import type { Overview } from '@/shared/operations/contracts';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { formatMoney } from '../operationsMeta';
import { usePermissions } from '@auth';
import { useTransactions } from '@/hooks/queries/useFinance';
import { assess, monthWindow, savedGoal, buildCouncil } from '../council14';
import type { Mission } from '../missions/model';
import {
  allowances,
  historySchema,
  limitSchema,
  observe,
  pending,
  type Book,
  type Decision,
  type Limit,
  type Log,
  type Signal,
} from './model';

type Props = { scope: Scope; data: Overview; stale: boolean; onPlan: (m: Mission) => void };
const button = 'ops-text-button';
function read(key: string) {
  try {
    return historySchema.parse(JSON.parse(localStorage.getItem(key) ?? '{"log":[],"limits":[]}'));
  } catch {
    return null;
  }
}
export default function Observer(props: Props) {
  const mask = useHubPrivacy();
  return mask ? <p>Oportunidades protegidas · ****</p> : <Inbox {...props} />;
}
function Inbox({ scope, data, stale, onPlan }: Props) {
  const key = JSON.stringify(['hub.observer.17', scope.orgId, scope.userId]);
  const [book, show] = useState(() => read(key));
  const [note, tell] = useState('');
  const [tab, select] = useState('pending');
  const [now, tick] = useState(Date.now);
  const library = useMemoryLibrary(scope);
  useEffect(() => {
    const refresh = (e: StorageEvent) => {
      if (e.key === key || !e.key) show(read(key));
    };
    window.addEventListener('storage', refresh);
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', refresh);
    };
  }, [key]);
  const { start } = monthWindow(now);
  const finance = usePermissions().hasPermission('MANAGE_FINANCE') && !library.privacy;
  const goal = (() => {
    if (!finance) return null;
    try {
      return savedGoal.parse(
        JSON.parse(
          localStorage.getItem(JSON.stringify(['hub.goals.v1', scope.orgId, scope.userId, start])) || 'null',
        ),
      );
    } catch {
      return null;
    }
  })();
  const entries = useTransactions(Boolean(goal), start);
  const opportunities = observe(data, now);
  if (goal && entries.data && !entries.error) {
    const report = assess(goal, entries.data, now);
    if (report.margin !== null && report.margin < goal.margin)
      opportunities.unshift({
        id: 'finance:' + start + ':' + goal.margin,
        title: 'Rever a margem de caixa',
        owner: 'Finanças',
        risk: 'Alto',
        evidence:
          'Margem de caixa abaixo do piso registrado no Conselho. Considere os pagamentos já liquidados no mês.',
        benefit: 'Proteger a margem de caixa',
        path: 'council',
      });
  }

  if (!book || library.privacy)
    return <p>Histórico protegido ou indisponível. Confira a privacidade e o armazenamento deste navegador.</p>;
  const { limits } = book;
  const log = book.log.filter((l) => finance || !l.id.startsWith('finance:'));
  const awaiting = opportunities.filter((s) => pending(s, log, now));
  function save(next: Book) {
    try {
      if (JSON.stringify(book) !== JSON.stringify(read(key))) throw Error();
      const checked = historySchema.parse(next);
      localStorage.setItem(key, JSON.stringify(checked));
      show(checked);
      return true;
    } catch {
      tell('Não foi possível salvar. Confira o espaço e recarregue para consultar alterações em outras guias.');
      return false;
    }
  }
  function remember(item: Log) {
    try {
      if (!library.records) throw Error();
      const candidate = revise(undefined, {
        ...empty,
        category: 'Decisão',
        type: 'Decisão',
        title: item.title,
        body: item.state + ' · ' + item.evidence + ' ' + item.note,
        source: 'Observador do Hub · ' + new Date(item.at).toISOString(),
        subject: 'Operações',
        evidence: item.evidence,
      });
      if (issue(candidate, library.records)) {
        tell('Já existe conteúdo semelhante. Confira a biblioteca antes de adicionar.');
        return;
      }
      library.write([candidate, ...library.records]);
      tell('Decisão registrada para revisão em Conhecimento. Nenhuma memória foi publicada.');
    } catch {
      tell('Não foi possível registrar a decisão. Confira a biblioteca.');
    }
  }
  return (
    <div className="space-y-5">
      <div className="ops-section-heading">
        <div>
          <h2>Observador do DaVinci</h2>
          <p>Regras locais sobre o último retrato da operação. Sem chamadas de IA.</p>
        </div>
        <Link className={button} to="/operations?tab=knowledge">
          Conhecimento →
        </Link>
      </div>
      {stale && <p role="alert">Dados desatualizados. Atualize antes de decidir.</p>}
      <div className="flex flex-wrap gap-2">
        {[
          ['pending', 'Para decidir · ' + awaiting.length],
          ['all', 'Sinais atuais'],
          ['log', 'Histórico local'],
          ['budget', 'Limites por agente'],
        ].map(([id, title]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            className="rounded-xl px-3 py-2 text-sm aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400 hover:bg-white/5"
            onClick={() => {
              select(id);
              tell('');
            }}
          >
            {title}
          </button>
        ))}
      </div>
      {note && (
        <p role="status" className="ops-callout">
          {note}
        </p>
      )}
      {(tab === 'pending' || tab === 'all') && (
        <>
          <p className="ops-note">
            {finance && !goal && (
              <Link className={button} to="/operations?tab=council">
                Defina sua meta de margem no Conselho →{' '}
              </Link>
            )}
            {goal &&
              (entries.error
                ? 'Margem indisponível. '
                : !entries.data
                  ? 'Consultando a margem… '
                  : 'Monitorando o piso de caixa salvo no Conselho. ')}
            Acompanhe falhas de conexão, duas ou mais falhas por agente em sete dias, entregas da semana há 24
            horas sem revisão e consumo acima de 80% do limite. Até 50 execuções recentes. Aprovar uma ideia não
            executa tarefas.
          </p>
          {!(tab === 'pending' ? awaiting : opportunities).length && (
            <p className="ops-callout">
              Nenhum sinal nesta lista. O observador reavalia as regras ao receber dados na Central.
            </p>
          )}
          {(tab === 'pending' ? awaiting : opportunities).map((s) => (
            <Card
              key={s.id}
              signal={s}
              last={log.find((l) => l.id === s.id)}
              stale={stale}
              decide={(state, reason) => {
                const record: Log = {
                  id: s.id,
                  title: s.title,
                  evidence: s.evidence,
                  state,
                  note: reason,
                  at: Date.now(),
                };
                if (!save({ limits, log: [record, ...book.log].slice(0, 300) })) return;
                tell(state === 'Adiada' ? 'Adiada por 24 horas.' : 'Decisão registrada no histórico local.');
                if (state === 'Pedir análise') onPlan(buildCouncil(data.agents, s.title, s.benefit));
              }}
            />
          ))}
        </>
      )}
      {tab === 'log' && (
        <>
          <p className="ops-note">
            Últimas 300 decisões neste navegador, por conta e empresa. A memória criada aqui exige revisão e
            vínculo antes da exportação para o AI Memory do Akita.
          </p>
          {!log.length && <p>Sem decisões registradas.</p>}
          {log.map((item, i) => (
            <div key={i} className="ops-divider">
              <small>
                {new Date(item.at).toLocaleString('pt-BR')} · {item.state}
              </small>
              <h3>{item.title}</h3>
              <p>{item.evidence}</p>
              <p className="break-words">{item.note}</p>
              <button className={button} onClick={() => remember(item)}>
                Propor memória desta decisão
              </button>
            </div>
          ))}
        </>
      )}
      {tab === 'budget' && (
        <>
          <h3>{data.usage.month} · dólares americanos</h3>
          <p className="ops-note">
            O Hub aplica os limites monetários e globais. Os controles por agente de tempo, paralelismo e
            ferramentas são um plano local. Exporte e instale o arquivo na VPS para ativá-los.
          </p>
          <div className="ops-actions">
            <Link className={button} to="/operations?tab=agents">
              Alterar tetos financeiros →
            </Link>
            <Button
              size="sm"
              disabled={stale || !limits.length}
              onClick={() => {
                const active = limits.filter((l) => data.agents.some((a) => a.id === l.agentId));
                if (!active.length) return tell('Cadastre um limite para um agente atual.');
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify({ version: 1, orgId: scope.orgId, limits: active }, null, 2)], {
                    type: 'application/json',
                  }),
                );
                const a = document.createElement('a');
                a.href = url;
                a.download = 'agent-limits.json';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 30000);
              }}
            >
              Exportar plano para a VPS
            </Button>
          </div>
          {!data.agents.length && <p>Cadastre um agente para definir os limites.</p>}
          {allowances(data).map((row) => (
            <Limits
              key={row.agent.id}
              row={row}
              data={data}
              saved={limits.find((l) => l.agentId === row.agent.id)}
              update={(limit) => {
                if (
                  save({
                    log: book.log,
                    limits: [...limits.filter((l) => l.agentId !== row.agent.id), ...(limit ? [limit] : [])],
                  })
                )
                  tell('Plano local atualizado. Substitua a configuração na VPS para aplicar.');
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
function Card({
  signal: s,
  last,
  stale,
  decide,
}: {
  signal: Signal;
  last?: Log;
  stale: boolean;
  decide: (s: Decision, reason: string) => void;
}) {
  const [reason, edit] = useState('');
  return (
    <article className="ops-divider space-y-3">
      <small>
        Risco {s.risk.toLowerCase()} · {s.owner} · {last?.state || 'Em análise'}
      </small>
      <h3>{s.title}</h3>
      <p>{s.evidence}</p>
      <p className="ops-note">{s.benefit} · custo e prazo a estimar · decisão reversível em Sinais atuais</p>
      <div className="ops-actions">
        <Link className={button} to={'/operations?tab=' + s.path}>
          Ver origem →
        </Link>
      </div>
      <label className="ops-field">
        Parecer e estimativas
        <textarea
          maxLength={500}
          rows={2}
          placeholder="Custo, prazo, benefício esperado e próximos passos"
          value={reason}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <div className="ops-actions">
        {(
          [
            ['Aprovada', 'Aprovar'],
            ['Rejeitada', 'Rejeitar'],
            ['Adiada', 'Adiar 24 h'],
            ['Pedir análise', 'Pedir análise ao Conselho'],
            ['Em análise', 'Reabrir'],
          ] as const
        ).map(([state, title]) =>
          state === 'Em análise' && !last ? null : (
            <Button
              key={state}
              size="sm"
              variant={state === 'Aprovada' ? 'primary' : 'secondary'}
              disabled={stale}
              onClick={() => decide(state, reason.trim())}
            >
              {title}
            </Button>
          ),
        )}
      </div>
    </article>
  );
}
function Limits({
  row,
  data,
  saved,
  update,
}: {
  row: ReturnType<typeof allowances>[number];
  data: Overview;
  saved?: Limit;
  update: (l?: Limit) => void;
}) {
  const { agent, used, limit, balance, plan } = row;
  const [tools, tool] = useState(String(saved?.tools ?? 10));
  const [minutes, time] = useState(String(saved?.minutes ?? data.policy.maxTaskMinutes));
  const [parallel, count] = useState(String(saved?.parallel ?? 1));
  return (
    <section className="ops-divider space-y-2">
      <div className="ops-section-heading">
        <h3>{agent.name}</h3>
        <strong>
          {formatMoney(used)} / {formatMoney(limit)}
        </strong>
      </div>
      <progress
        className="w-full accent-current"
        value={Math.min(used, limit)}
        max={limit || 1}
        aria-label={'Consumo de ' + agent.name}
      />
      <p className="ops-note">
        Reservado {formatMoney(balance.reservedCents)} · gasto estimado incluso{' '}
        {formatMoney(balance.estimatedCents)} · saldo individual {formatMoney(Math.max(0, limit - used))}.{' '}
        {plan.fits
          ? 'Há saldo para a reserva de ' + formatMoney(plan.amount) + '.'
          : 'Reserva por tarefa indisponível com os limites atuais.'}
      </p>
      <details>
        <summary className="cursor-pointer">
          {saved ? 'Ajustar plano local' : 'Preparar limites para a VPS'}
        </summary>
        <form
          className="ops-form"
          onSubmit={(e) => {
            e.preventDefault();
            const l = limitSchema.safeParse({
              agentId: agent.id,
              minutes: +minutes,
              tools: +tools,
              parallel: +parallel,
            });
            if (l.success) update(l.data);
          }}
        >
          <div className="ops-form-columns">
            <label className="ops-field">
              Minutos por tarefa
              <input
                required
                type="number"
                min={1}
                max={data.policy.maxTaskMinutes}
                value={minutes}
                onChange={(e) => time(e.target.value)}
              />
            </label>
            <label className="ops-field">
              Chamadas MCP por tarefa
              <input
                required
                type="number"
                min={0}
                max={250}
                value={tools}
                onChange={(e) => tool(e.target.value)}
              />
            </label>
            <label className="ops-field">
              Tarefas simultâneas
              <HubSelect value={parallel} onChange={(e) => count(e.target.value)}>
                {Array.from({ length: data.policy.maxConcurrent }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </HubSelect>
            </label>
          </div>
          <div className="ops-actions">
            <Button type="submit" size="sm">
              Salvar no plano
            </Button>
            {saved && (
              <button type="button" className={button} onClick={() => update()}>
                Retirar do plano
              </button>
            )}
          </div>
        </form>
      </details>
    </section>
  );
}

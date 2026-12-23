import { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Circle,
  ChevronDown,
  Layers3,
  Clock3,
  ClipboardCheck,
  Bot,
  ShieldCheck,
  Network,
  Compass,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { officePortrait, readLocalOfficeConfiguration, type OfficeAppearance } from '@nexus';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Overview, ProviderId } from '@/shared/operations/contracts';
import { formatDate, formatMoney, providerMeta, statusLabels } from '../operationsMeta';
import { gatewayIsFresh } from '../operationsSync';
import { records, complete } from '../missions/model';
import { Status } from './OperationsElements';
import './overview182.css';

type Tab = 'connections' | 'agents' | 'executions' | 'installation' | 'models' | 'missions' | 'secrets';
type Props = {
  data: Overview;
  onTab: (tab: Tab, id?: string) => void;
  expiresSoon?: number;
  orgId?: string;
  uid?: string;
};
type Portrait = { id: string; look?: number; color?: string; name: string; appearance?: OfficeAppearance };
const flow = [
  ['evolution', 'Entrada'],
  ['vps', 'Gateway'],
  ['hermes', 'Agentes'],
  ['opencode-go', 'Modelos'],
] as const;
function Heading({
  icon: Icon,
  title,
  label,
  action,
}: {
  icon: LucideIcon;
  title: string;
  label: string;
  action: () => void;
}) {
  return (
    <header>
      <h3>
        <Icon size={17} aria-hidden />
        {title}
      </h3>
      <button type="button" onClick={action}>
        {label} <ArrowRight size={14} />
      </button>
    </header>
  );
}
function MapPanel({ data, onTab }: Props) {
  const [active, select] = useState<ProviderId>('vps');
  const picked = data.connections.find((c) => c.id === active);
  return (
    <section>
      <Heading
        icon={Network}
        title="Infraestrutura"
        label="Gerenciar conexões"
        action={() => onTab('connections')}
      />
      <div className="ov182-map" role="group" aria-label="Etapas da operação">
        {flow.map(([id, label]) => {
          const Icon = providerMeta[id].icon;
          const status = data.connections.find((c) => c.id === id)?.status || 'not_configured';
          return (
            <button
              type="button"
              key={id}
              aria-pressed={id === active}
              onClick={() => select(id)}
              aria-label={label + ' · ' + statusLabels[status]}
            >
              <span>
                <Icon size={21} />
                <i data-status={status} />
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="ov182-selected">
        <div>
          <strong>{providerMeta[active].name}</strong>
          <Status value={picked?.status || 'not_configured'} />
        </div>
        <p>{providerMeta[active].description}</p>
        <button type="button" onClick={() => onTab('connections', active)}>
          Abrir conexão <ArrowRight size={14} />
        </button>
      </div>
    </section>
  );
}
function Budget({ data, onTab }: Props) {
  const { monthlySpentCents: spent, monthlyReservedCents: reserved, dailySpentCents: day } = data.usage;
  const limit = data.policy.monthlyBudgetCents;
  const privacy = useHubPrivacy();
  const percent = (n: number) => (!limit || privacy ? 0 : Math.min(100, (100 * n) / limit));
  const money = (n: number) => (privacy ? '••••' : formatMoney(n));
  return (
    <section>
      <Heading title="Consumo do mês" icon={Wallet} label="Modelos e custos" action={() => onTab('models')} />
      <div className="ov182-budget">
        <div className="ov182-gauge">
          <svg viewBox="0 0 100 100" aria-hidden>
            {[100, percent(spent + reserved), percent(spent)].map((value, i) => (
              <circle
                key={i}
                cx="50"
                cy="50"
                r="43"
                pathLength={100}
                strokeDasharray={value + ' 100'}
                strokeWidth="7"
                fill="none"
                stroke={['var(--ops-line)', 'var(--text-muted)', 'var(--primary-400)'][i]}
              />
            ))}
          </svg>
          <div>
            <strong>
              {privacy ? '••' : limit ? Math.floor((100 * (spent + reserved)) / limit) + '%' : '—'}
            </strong>
            <small>do limite</small>
          </div>
        </div>
        <dl>
          {[
            ['Gasto', spent],
            ['Reservado', reserved],
            ['Limite', limit],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{money(Number(value))}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p>
        Hoje · {money(day)} de {money(data.policy.dailyBudgetCents)}
      </p>
    </section>
  );
}
function Roster({ data, uid, orgId, onTab }: Props) {
  const [remote, setRemote] = useState<{ scope: string; entries: Portrait[] }>();
  const scope = JSON.stringify([orgId, uid]);
  const local = useMemo(() => {
    try {
      return uid ? readLocalOfficeConfiguration(localStorage, uid).agents : [];
    } catch {
      return [];
    }
  }, [uid]);
  const linked = data.agents.some((a) => a.officeAgentId) || Boolean(data.officeAgents?.length);
  useEffect(() => {
    if (!orgId || !uid || !linked) return;
    return onSnapshot(
      doc(db, 'organizations', orgId, 'agent_office', 'config'),
      (snap) => {
        const agents = snap.data()?.agents;
        setRemote(
          Array.isArray(agents)
            ? { scope, entries: agents.filter((a) => typeof a?.id === 'string' && typeof a.name === 'string') }
            : undefined,
        );
      },
      () => setRemote(undefined),
    );
  }, [orgId, uid, scope, linked]);
  const portraits = remote?.scope === scope ? remote.entries : local;
  const agents = data.agents.map((a) => ({
    id: a.id,
    name: a.name,
    officeId: a.officeAgentId || a.id,
    status: !a.enabled
      ? 'Desativado'
      : data.policy.paused
        ? 'Pausado'
        : data.executions.some((e) => e.status === 'running' && e.agentId === a.id)
          ? 'Em tarefa'
          : 'Habilitado',
  }));
  const unlinked =
    data.officeAgents
      ?.filter((a) => !agents.some((item) => item.officeId === a.id))
      .map((a) => ({ id: a.id, name: a.name, officeId: a.id, status: 'Só no Office' })) || [];
  const all = [...agents, ...unlinked];
  return (
    <section>
      <Heading icon={Bot} title="Equipe" label="Ver agentes" action={() => onTab('agents')} />
      {all.length ? (
        <ul className="ov182-team">
          {all.slice(0, 6).map((a, index) => {
            const sprite = portraits.find((p) => p.id === a.officeId);
            return (
              <li key={index + '-' + a.id}>
                <span className="ov182-face">
                  {typeof sprite?.look === 'number' && sprite.color ? (
                    <img
                      alt=""
                      src={officePortrait(sprite.look, sprite.color, sprite.appearance, sprite.name)}
                    />
                  ) : (
                    a.name.slice(0, 1)
                  )}
                </span>
                <div>
                  <strong>{a.name}</strong>
                  <small data-live={a.status === 'Em tarefa'}>{a.status}</small>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Cadastre o primeiro agente para acompanhar suas tarefas aqui.</p>
      )}
      {all.length > 6 && <small>Mais {all.length - 6} na equipe</small>}
    </section>
  );
}
function Missions({ orgId, uid, onTab }: Props) {
  const list = useMemo(() => {
    if (!orgId || !uid) return null;
    try {
      return records
        .parse(JSON.parse(localStorage.getItem(JSON.stringify(['hub.missions.v1', orgId, uid])) || '[]'))
        .filter((m) => m.state === 'active' && !complete(m));
    } catch {
      return null;
    }
  }, [orgId, uid]);
  const privacy = useHubPrivacy();
  return (
    <section>
      <Heading icon={Compass} title="Missões em curso" label="Ver missões" action={() => onTab('missions')} />
      {!list ? (
        <p>Não foi possível ler as missões deste dispositivo.</p>
      ) : list.length ? (
        <ul className="ov182-missions">
          {list.slice(0, 3).map((m) => {
            const done = m.steps.filter((s) => s.acceptedAt !== undefined).length;
            const title = privacy ? 'Missão' : m.title;
            return (
              <li key={m.id}>
                <strong>{title}</strong>
                <small>
                  {done}/{m.steps.length} etapas
                </small>
                <progress aria-label={title} value={done} max={m.steps.length} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p>
          Nenhuma missão ativa neste dispositivo. Organize uma entrega em etapas para acompanhar o progresso.
        </p>
      )}
    </section>
  );
}
export default function OverviewPanel(props: Props) {
  const { data, onTab, expiresSoon } = props;
  const privacy = useHubPrivacy();
  const fresh = gatewayIsFresh(data.runtime);
  const { executions, agents } = data;
  const host = data.runtime?.host;
  const review = executions.filter((e) => e.status === 'awaiting_review').length;
  const issues = data.connections.filter((c) => c.status === 'error');
  const checks = [
    {
      ready: data.connections.some((c) => c.enabled),
      label: 'Salvar e habilitar as conexões da operação',
      tab: 'connections',
    },
    { ready: agents.length > 0, label: 'Definir os agentes e as ferramentas de cada um', tab: 'agents' },
    { ready: fresh, label: 'Instalar o gateway e validar a conexão real', tab: 'installation' },
  ] as const;
  const metrics = [
    [Activity, 'Em execução', executions.filter((e) => e.status === 'running').length, 'executions'],
    [
      Clock3,
      'Aguardando início',
      executions.filter((e) => e.status === 'awaiting_connection' || e.status === 'queued').length,
      'executions',
    ],
    [ClipboardCheck, 'Para sua revisão', review, 'executions'],
    [Bot, 'Agentes habilitados', agents.filter((a) => a.enabled).length, 'agents'],
  ] as const;
  return (
    <div className="ov182">
      <div className="ov182-intro">
        <div>
          <small data-live={fresh && !data.policy.paused}>
            <i />
            {data.policy.paused
              ? 'Operação pausada'
              : fresh
                ? 'Gateway online'
                : data.runtime
                  ? 'Sinal desatualizado'
                  : 'Em preparação'}
          </small>
          <h2>
            {fresh
              ? 'Agora na operação'
              : data.runtime
                ? 'Verifique a conexão da VPS'
                : 'Prepare sua operação para conectar'}
          </h2>
          <p>
            {data.runtime
              ? 'Último sinal do gateway em ' + formatDate(data.runtime.lastSeenAtMs)
              : 'Configure os serviços e os agentes para receber os primeiros pedidos.'}
          </p>
        </div>
        <button type="button" onClick={() => onTab(fresh ? 'executions' : 'installation')}>
          {fresh ? 'Acompanhar execuções' : 'Ver preparação'} <ArrowRight size={15} />
        </button>
      </div>
      <div className="ov182-metrics">
        {metrics.map(([Icon, label, value, tab]) => (
          <button type="button" key={label} onClick={() => onTab(tab)}>
            <span>
              <Icon size={16} />
              {label}
            </span>
            <strong>{value}</strong>
          </button>
        ))}
      </div>
      <div className="ov182-grid">
        <MapPanel {...props} />
        <Budget {...props} />
        <Roster key={JSON.stringify([props.orgId, props.uid])} {...props} />
        <Missions {...props} />
        <section>
          <Heading
            title="Pedidos recentes"
            icon={Layers3}
            label="Ver execuções"
            action={() => onTab('executions')}
          />
          {executions.length ? (
            <ul className="ov182-list">
              {executions.slice(0, 5).map((e) => (
                <li key={e.id}>
                  <div>
                    <strong>{privacy ? 'Pedido' : e.title}</strong>
                    <small>
                      {agents.find((a) => a.id === e.agentId)?.name || e.agentId} · {formatDate(e.updatedAtMs)}
                    </small>
                  </div>
                  <Status value={e.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p>Ainda não há pedidos registrados. Os cinco mais recentes aparecerão aqui.</p>
          )}
        </section>
        <section>
          <Heading
            title="Atenção e segurança"
            icon={ShieldCheck}
            label="Hub Secrets"
            action={() => onTab('secrets')}
          />
          <div className="ov182-alerts">
            {!!review && (
              <button type="button" onClick={() => onTab('executions')}>
                Revisar pedidos ({review})<ArrowRight size={14} />
              </button>
            )}
            {!!issues.length && (
              <button type="button" onClick={() => onTab('connections', issues[0].id)}>
                Revisar conexões ({issues.length})<ArrowRight size={14} />
              </button>
            )}
            {expiresSoon === undefined ? (
              <p>Consulte os vencimentos no cofre.</p>
            ) : expiresSoon > 0 ? (
              <button type="button" onClick={() => onTab('secrets')}>
                Revisar vencimentos ({expiresSoon})<ArrowRight size={14} />
              </button>
            ) : (
              <p>Sem alertas de vencimento.</p>
            )}
          </div>
          <details className="ov182-ready">
            <summary>
              <ChevronDown size={15} />
              Próximos passos · {checks.filter((c) => c.ready).length}/{checks.length}
            </summary>
            {checks.map((c) => (
              <button type="button" key={c.tab} onClick={() => onTab(c.tab)}>
                {c.ready ? <Check size={16} /> : <Circle size={16} />}
                {c.label}
              </button>
            ))}
          </details>
        </section>
      </div>
      {host && (
        <section>
          <h3>Recursos informados pela VPS</h3>
          <dl className="ops-facts">
            <div>
              <dt>CPU</dt>
              <dd>{host.cpuPercent === undefined ? 'Não informado' : host.cpuPercent.toFixed(1) + '%'}</dd>
            </div>
            <div>
              <dt>Memória em uso</dt>
              <dd>
                {host.memoryUsedMB === undefined ? 'Não informado' : Math.round(host.memoryUsedMB) + ' MB'}
              </dd>
            </div>
            <div>
              <dt>Disco em uso</dt>
              <dd>{host.diskUsedMB === undefined ? 'Não informado' : Math.round(host.diskUsedMB) + ' MB'}</dd>
            </div>
          </dl>
        </section>
      )}
      <p className="ov182-foot">
        {data.policy.paused
          ? 'Novas execuções estão pausadas pelas políticas da operação.'
          : 'Os pedidos refletem as execuções recentes. Conexões salvas precisam de verificação para aparecer como conectadas.'}
      </p>
    </div>
  );
}

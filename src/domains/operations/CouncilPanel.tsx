import { useEffect, useState } from 'react';
import { usePermissions } from '@auth';
import { Button } from '@shared/design-system';
import { useTransactions } from '@/hooks/queries/useFinance';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Overview } from '@/shared/operations/contracts';
import type { Mission } from './missions/model';
import { RequestSimulation } from './components/RequestSimulation';
import { Field } from './components/OperationsElements';
import { Link } from 'react-router-dom';
import { formatMoney } from './operationsMeta';
import { simulateRequest } from './requestSimulation';
import { assess, buildCouncil, goalSchema, monthWindow, councilSeats, savedGoal } from './council14';

const money = (value: number) => (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function read(key: string) {
  try {
    return savedGoal.parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return undefined;
  }
}
type Props = { data: Overview; orgId: string; uid: string; onPlan: (value: Mission) => void };
export function CouncilPanel(props: Props) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  return <MonthlyCouncil key={monthWindow(now).start} now={now} {...props} />;
}
function MonthlyCouncil({ data, orgId, uid, onPlan, now }: Props & { now: number }) {
  const masked = useHubPrivacy();
  const finance = usePermissions().hasPermission('MANAGE_FINANCE') && !masked;
  const { start } = monthWindow(now);
  const query = useTransactions(finance, start);
  const key = JSON.stringify(['hub.goals.v1', orgId, uid, start]);
  const [saved, setSaved] = useState(() => read(key));
  const [revenue, setRevenue] = useState(String(saved?.revenue ?? ''));
  const [margin, setMargin] = useState(String(saved?.margin ?? '35'));
  const [pilot, choosePilot] = useState(false);
  const roster = councilSeats(data.agents, pilot);
  const checks = roster.flatMap((s) => (s.agent ? [simulateRequest(data, s.agent, 'general', now)] : []));
  const requested = checks.reduce((n, c) => n + c.reserve, 0);
  const available = Math.min(
    data.policy.monthlyBudgetCents - data.usage.monthlySpentCents - data.usage.monthlyReservedCents,
    data.policy.dailyBudgetCents - data.usage.dailySpentCents - data.usage.dailyReservedCents,
  );
  const [question, setQuestion] = useState('Como melhorar o resultado desta semana sem comprometer a margem?');
  const [cap,setCap]=useState('')
  const limit=cap===''?Infinity:Math.round(Number(cap)*100)
  const blocked=!!cap&&(!Number.isFinite(limit)||limit<requested||limit<0)
  const [notice, setNotice] = useState('');
  const goal = goalSchema.safeParse({
    revenue: Number(revenue),
    margin: margin === '' ? null : Number(margin),
  }).data;
  const report = finance && goal && !query.error && query.data ? assess(goal, query.data, now) : null;
  const checkpoint = saved?.checkpoint;
  return (
    <section className="space-y-5">
      <header>
        <h2>Piloto empresarial</h2>
        <p className="ops-note">
          Planejamento local · Brasília ·{' '}
          {new Date(start).toLocaleDateString('pt-BR', {
            month: 'long',
            year: 'numeric',
            timeZone: 'America/Sao_Paulo',
          })}
        </p>
      </header>
      {masked ? (
        <p>**** · Desative a privacidade para revisar o plano.</p>
      ) : (
        <>
          {finance ? (
            <>
              <div className="ops-form-columns">
                <Field label="Meta de recebimentos no mês (R$)">
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="100000"
                    value={revenue}
                    onChange={(e) => {
                      setRevenue(e.target.value);
                      setNotice('');
                    }}
                  />
                </Field>
                <Field label="Margem mínima de caixa (%)">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={margin}
                    onChange={(e) => {
                      setMargin(e.target.value);
                      setNotice('');
                    }}
                  />
                </Field>
              </div>
              <div className="ops-actions">
                <Button
                  size="sm"
                  disabled={!goal}
                  onClick={() => {
                    try {
                      const value = savedGoal.parse({ ...goal, checkpoint });
                      localStorage.setItem(key, JSON.stringify(value));
                      setSaved(value);
                      setNotice('Meta salva neste navegador.');
                    } catch {
                      setNotice('Não foi possível gravar a meta local.');
                    }
                  }}
                >
                  Salvar meta
                </Button>
                <span role="status">{notice}</span>
              </div>
              {query.error ? (
                <p role="alert">Falha ao consultar o financeiro.</p>
              ) : !query.data ? (
                <p>Consultando o financeiro…</p>
              ) : !report ? (
                <p>Informe uma meta positiva com até dois decimais e uma margem de 0 a 100%.</p>
              ) : (
                <>
                  <dl className="ops-facts">
                    <div>
                      <dt>Recebido</dt>
                      <dd>{money(report.income)}</dd>
                    </div>
                    <div>
                      <dt>Falta para a meta</dt>
                      <dd>{money(report.gap)}</dd>
                    </div>
                    <div>
                      <dt>Ritmo para {report.days} dia(s)</dt>
                      <dd>{money(report.pace)}</dd>
                    </div>
                    <div>
                      <dt>Margem atual</dt>
                      <dd>{report.margin === null ? 'Sem receita' : report.margin.toFixed(1) + '%'}</dd>
                    </div>
                    <div>
                      <dt>Despesas pagas</dt>
                      <dd>{money(report.expenses)}</dd>
                    </div>
                    <div>
                      <dt>Folga de despesas ao atingir a meta</dt>
                      <dd>{money(report.room)}</dd>
                    </div>
                  </dl>
                  <p className="ops-callout">{report.action}</p>
                  {checkpoint && (
                    <p>
                      Desde{' '}
                      {new Date(checkpoint.at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} ·
                      Entradas {money(report.income - checkpoint.income)} de {money(checkpoint.pace)} previstas
                      para o ciclo · Variação das despesas {money(report.expenses - checkpoint.expenses)}
                    </p>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      try {
                        const { income, expenses, pace } = report;
                        const value = savedGoal.parse({
                          ...goal,
                          checkpoint: { at: now, income, expenses, pace },
                        });
                        localStorage.setItem(key, JSON.stringify(value));
                        setSaved(value);
                        setNotice('Meta e referência salvas neste navegador.');
                      } catch {
                        setNotice('Não foi possível registrar a referência.');
                      }
                    }}
                  >
                    {checkpoint
                      ? 'Atualizar referência local'
                      : 'Guardar totais locais para comparar na próxima revisão'}
                  </Button>
                  <p className="ops-note">
                    Somente lançamentos pagos no mês, pela data de pagamento ou do lançamento. A margem de caixa
                    desconsidera compromissos futuros. A folga usa o maior valor entre meta e recebimentos.
                  </p>
                </>
              )}
            </>
          ) : (
            <p>Metas de caixa exigem acesso ao financeiro.</p>
          )}
          <h2>Conselho do DaVinci</h2>
          <Field
            label="Decisão em análise"
            hint="O rascunho inclui sua pergunta e a recomendação acima. Valores financeiros ficam fora do texto automático."
          >
            <textarea
              rows={2}
              maxLength={1200}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </Field>
          <div className="ops-actions flex-wrap" role="group" aria-label="Escopo da análise">
            {[false, true].map((value) => (
              <Button
                size="sm"
                type="button"
                key={String(value)}
                aria-pressed={pilot === value}
                variant={pilot === value ? 'primary' : 'secondary'}
                onClick={() => choosePilot(value)}
              >
                {value ? 'Piloto · 3 especialistas' : 'Conselho completo'}
              </Button>
            ))}
          </div>
          <div className="ops-callout" aria-live="polite">
            <strong>
              Ensaio local · {checks.length} de {roster.length} responsáveis digitais
            </strong>
            <p>
              Reserva prevista {formatMoney(requested)} · {checks.filter((c) => c.approval).length} com
              autorização prévia · {checks.filter((c) => c.blockers.length).length} com bloqueios
            </p>
            <label className="block">Teto para esta simulação (R$)<input type="number" min="0" step="0.01" className="block w-full rounded-lg border border-current/20 bg-transparent p-2" value={cap} onChange={e=>setCap(e.target.value)}/></label>
            {blocked&&<p role="alert">Reserva acima do teto da simulação. Revise a composição do conselho.</p>}
            <p>Saldo após a reserva {formatMoney(available-requested)} · {checks.filter(c=>c.blockers.length).length} etapas com bloqueios</p>
            {requested > available && (
              <p className="text-amber-400">As reservas juntas excedem o saldo diário ou mensal disponível.</p>
            )}
            <p className="ops-note">
              Sem envio ou cobrança. A prévia considera uma tentativa por etapa atribuída. Vagas sem agente
              exigem revisão humana.
            </p>
          </div>
          {roster.map(({ label, title, agent }) => {
            return (
              <div className="ops-divider" key={title}>
                <strong>
                  {label} · {agent?.name ?? 'Revisão humana'}
                </strong>
                <p>{title}</p>
                {agent && <RequestSimulation data={data} agent={agent} kind="general" />}
              </div>
            );
          })}
          <p className="ops-note">
            Revise responsáveis e periodicidade em Missões. A síntese exige os {roster.length - 1} pareceres
            aprovados{pilot ? '' : ' incluindo a crítica independente'}. Anexe as evidências revisadas ao
            contexto antes de enviar. Nenhuma chamada é feita ao preparar o plano.
          </p>
          <Button
            size="sm"
            disabled={blocked||!question.trim()}
            onClick={() => {if(!blocked)onPlan(buildCouncil(data.agents, question, report?.action ?? '', pilot))}}
          >
            Revisar plano em Missões
          </Button>
          <Link className="ops-text-button" to="/business?tab=decisoes">
            Acompanhar decisões e resultados →
          </Link>
        </>
      )}
    </section>
  );
}

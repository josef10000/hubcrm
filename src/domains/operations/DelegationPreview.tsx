import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HubSelect } from '@/shared/components/HubSelect';
import { normalize } from '@/shared/memory/library';
import type { ExecutionInput, Overview } from '@/shared/operations/contracts';
import { Field } from './components/OperationsElements';
import { simulateRequest } from './requestSimulation';
import { formatMoney } from './operationsMeta';
import { reservation } from '@/shared/operations/agentBudget';
import { pilotFor } from '@/shared/operations/pilot';
import { canAssign, latest, missingTools, type Plan } from './teamPlan';
import { kindNames } from './AgentRetrospective';

export function DelegationPreview({ data, plan }: { data: Overview; plan: Plan }) {
  const [request, write] = useState('');
  const [kind, change] = useState<ExecutionInput['kind']>('general');
  const [origin, choose] = useState(plan.profile.lead);
  const [manual, select] = useState('');
  const lead = data.agents.find((a) => a.id === origin);
  const now = Date.now();
  const first = lead
    ? simulateRequest(data, lead, lead.provider === 'opencode-go' ? 'coding' : 'general', now)
    : null;
  const terms = [
    ...new Set(
      normalize(request)
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 4),
    ),
  ];
  const ranked = data.agents
    .filter((a) => a !== lead)
    .map((agent) => {
      const member = plan.members.find((m) => m.id === agent.id);
      const titles = plan.skills
        .filter(
          (s) =>
            member?.skills.includes(s.id) &&
            canAssign(s, agent.id) &&
            latest(s).approved &&
            !missingTools(agent, latest(s)).length,
        )
        .map((s) => latest(s).title);
      const words = normalize([agent.role, member?.responsibilities, ...titles].join(' '));
      const matches = terms.filter((t) => words.includes(t));
      const preview = simulateRequest(data, agent, kind, now);
      const blockers = [...preview.blockers];
      const direct = Boolean(origin && member?.manager === origin);
      const score =
        matches.length * 4 + Number(direct) + Number(kind === 'coding' && agent.provider === 'opencode-go') * 2;
      return { agent, preview, blockers, matches, score, direct };
    })
    .sort(
      (a, b) =>
        Number(!!a.blockers.length) - Number(!!b.blockers.length) ||
        b.score - a.score ||
        a.agent.name.localeCompare(b.agent.name),
    );
  const target = ranked.find((r) => r.agent.id === manual) ?? ranked[0];
  const warnings = first ? [...first.blockers] : [];
  if (first && !first.tools.includes('agent.delegate'))
    warnings.push('A coordenação exige piloto de nível 4 e a ferramenta de delegação.');
  if (
    lead &&
    first &&
    reservation(data.policy, data.usage, pilotFor(lead), lead.id).remaining.agent < first.reserve * 2
  )
    warnings.push('Saldo da coordenação insuficiente para iniciar e consolidar a tarefa.');
  const reserve = first && target ? first.reserve * 2 + target.preview.reserve : 0;
  if (
    reserve >
    Math.min(
      data.policy.dailyBudgetCents - data.usage.dailyReservedCents - data.usage.dailySpentCents,
      data.policy.monthlyBudgetCents - data.usage.monthlyReservedCents - data.usage.monthlySpentCents,
    )
  )
    warnings.push('As três reservas, juntas, ultrapassam o saldo da organização.');
  return (
    <section className="ops-form">
      <h3>Simular delegação</h3>
      <p className="ops-note">
        Prévia local por palavras do pedido, responsabilidades, habilidades aprovadas e disponibilidade. O
        Hermes poderá escolher outro agente. Nada será enviado ou reservado.
      </p>
      <Field label="Objetivo">
        <textarea
          rows={2}
          maxLength={2000}
          value={request}
          onChange={(e) => {
            write(e.target.value);
            select('');
          }}
          placeholder="Criar a página de vendas do produto"
        />
      </Field>
      <div className="ops-form-columns">
        <Field label="Coordenação">
          <HubSelect
            value={lead?.id || ''}
            onChange={(e) => {
              choose(e.target.value);
              select('');
            }}
          >
            <option value="">Escolha um agente</option>
            {data.agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </HubSelect>
        </Field>
        <Field label="Tipo de entrega delegada">
          <HubSelect
            value={kind}
            onChange={(e) => {
              change(e.target.value as ExecutionInput['kind']);
              select('');
            }}
          >
            {Object.entries(kindNames).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </HubSelect>
        </Field>
      </div>
      {data.agents.length < 2 ? (
        <p>
          Cadastre pelo menos dois{' '}
          <Link className="ops-text-button" to="/operations?tab=agents">
            agentes
          </Link>{' '}
          para comparar a rota.
        </p>
      ) : (
        lead &&
        target &&
        first &&
        request.trim() && (
          <>
            <Field label="Destino">
              <HubSelect value={manual} onChange={(e) => select(e.target.value)}>
                <option value="">Sugestão local · {ranked[0].agent.name}</option>
                {ranked.map((r) => (
                  <option key={r.agent.id} value={r.agent.id}>
                    {r.agent.name} · {r.agent.role}
                  </option>
                ))}
              </HubSelect>
            </Field>
            <ol className="ops-recent-list">
              <li>
                <div>
                  <strong>1 · {lead.name} planeja</strong>
                  <small>
                    {first.approval ? 'Autorização prévia obrigatória' : 'Sem autorização prévia'} ·{' '}
                    {lead.model || 'Modelo pendente'}
                  </small>
                </div>
                {formatMoney(first.reserve)}
              </li>
              <li>
                <div>
                  <strong>2 · {target.agent.name} executa</strong>
                  <small>
                    {target.agent.role}
                    {target.direct ? ' · Equipe direta' : ''} ·{' '}
                    {target.preview.approval ? 'Exige autorização' : 'Sem autorização prévia'}
                  </small>
                  <small>
                    {target.matches.length
                      ? 'Termos em comum · ' + target.matches.join(', ')
                      : 'Sem termos em comum. Confira o destino.'}
                  </small>
                </div>
                {formatMoney(target.preview.reserve)}
              </li>
              <li>
                <div>
                  <strong>3 · {lead.name} consolida</strong>
                  <small>Após o encerramento e a revisão das entregas.</small>
                </div>
                {formatMoney(first.reserve)}
              </li>
            </ol>
            <p className="ops-note">
              Soma de reservas para uma tentativa por etapa · {formatMoney(reserve)}. Cada tentativa passa por
              nova validação no servidor.
            </p>
            {warnings.length + target.blockers.length ? (
              <ul className="ops-callout">
                {warnings.map((t) => (
                  <li key={t}>
                    {lead.name} · {t}
                  </li>
                ))}
                {target.blockers.map((t) => (
                  <li key={t}>
                    {target.agent.name} · {t}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Sem bloqueios detectados nesta prévia.</p>
            )}
          </>
        )
      )}
    </section>
  );
}

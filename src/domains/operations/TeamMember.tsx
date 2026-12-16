import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import { agentInputSchema, type Agent, type Execution } from '@/shared/operations/contracts';
import { pilotFor, pilotLevels } from '@/shared/operations/pilot';
import { Field, Modal } from './components/OperationsElements';
import { toolLabels } from './operationsMeta';
import type { OperationsController } from './useOperationsCenter';
import {
  type Plan,
  type Member,
  autonomy,
  latest,
  emptyMember,
  cyclic,
  canAssign,
  missingTools,
  teamInstructions,
} from './teamPlan';
type Editor = { plan: Plan; save: (value: Plan) => boolean; agents: Agent[] };
export function MemberEditor({
  agent,
  agents,
  executions = [],
  controller,
  plan,
  save,
}: Editor & { agent: Agent; executions?: Execution[]; controller?: OperationsController }) {
  const [draft, set] = useState<Member>(
    () => plan.members.find((m) => m.id === agent.id) ?? emptyMember(agent.id),
  );
  const [preview, show] = useState<{ source: string; instructions: string } | null>(null);
  const [error, warn] = useState('');
  const savedMember = plan.members.find((m) => m.id === agent.id) ?? emptyMember(agent.id);
  const dirty =
    JSON.stringify({
      ...draft,
      responsibilities: draft.responsibilities.trim(),
      approval: draft.approval.trim(),
    }) !== JSON.stringify(savedMember);
  const jobs = executions.filter((job) => job.agentId === agent.id);
  const results = jobs.filter((job) => job.status === 'completed' || job.status === 'failed');
  const [jobId, selectJob] = useState('');
  const job = results.find((j) => j.id === jobId) ?? results[0];
  const rating = job && draft.feedback.find((f) => f.jobId === job.id);
  const pilot = pilotFor(agent);
  const report = agents.filter((a) => plan.members.some((m) => m.id === a.id && m.manager === agent.id));
  function review() {
    warn('');
    try {
      const instructions = teamInstructions(plan, agent, agents);
      if (instructions === agent.instructions) {
        warn('Não há alterações salvas para aplicar. Confira as versões aprovadas e as ferramentas liberadas.');
        return;
      }
      if (instructions.length > 12000) {
        warn('Reduza as instruções para caber no limite de 12.000 caracteres.');
        return;
      }
      show({ source: JSON.stringify(agent), instructions });
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Não foi possível preparar as instruções.');
    }
  }
  async function apply() {
    if (!preview || !controller) return;
    if (preview.source !== JSON.stringify(agent)) {
      show(null);
      warn('O cadastro mudou. Confira a nova versão.');
      return;
    }
    const { updatedAtMs, ...input } = agent;
    const parsed = agentInputSchema.safeParse({ ...input, instructions: preview.instructions });
    if (!parsed.success) {
      show(null);
      warn('Confira os dados de cadastro antes de aplicar.');
      return;
    }
    if (await controller.mutate('save-agent', { agent: parsed.data })) show(null);
    else {
      show(null);
      warn('O cadastro não foi atualizado. Verifique as mensagens da central.');
    }
  }
  return (
    <div className="ops-detail ops-form">
      <h3>
        {agent.name} · {agent.role}
      </h3>
      <p className="ops-note">
        Piloto cadastrado · {pilotLevels[pilot.level]} · {agent.model || 'Modelo pendente'}
        <br />
        Execuções carregadas · {jobs.filter((j) => j.status === 'completed').length} concluídas,{' '}
        {jobs.filter((j) => j.status === 'failed').length} com falha,{' '}
        {jobs.filter((j) => j.status === 'awaiting_review').length} em revisão.
      </p>
      {job && (
        <details>
          <summary>Avaliar entrega · {draft.feedback.length} avaliações locais</summary>
          <Field label="Execução finalizada">
            <HubSelect aria-label="Execução finalizada" value={job.id} onChange={(e) => selectJob(e.target.value)}>
              {results.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {j.status === 'completed' ? 'Concluída' : 'Falhou'}
                </option>
              ))}
            </HubSelect>
          </Field>
          <Field label="Qualidade" hint="Avaliações ficam apenas no plano local.">
            <HubSelect
              aria-label="Qualidade"
              value={rating?.score || ''}
              onChange={(e) => {
                const rest = draft.feedback.filter((f) => f.jobId !== job.id);
                const score = Number(e.target.value);
                set({ ...draft, feedback: score ? [{ jobId: job.id, score }, ...rest] : rest });
              }}
            >
              <option value="">Sem avaliação</option>
              {['Insuficiente', 'Precisa de revisão', 'Adequada', 'Boa', 'Excelente'].map((label, i) => (
                <option key={label} value={i + 1}>
                  {i + 1} · {label}
                </option>
              ))}
            </HubSelect>
          </Field>
        </details>
      )}
      {report.length > 0 && <p className="ops-note">Supervisiona {report.map((a) => a.name).join(', ')}</p>}
      <Field label="Responde a">
        <HubSelect
          aria-label="Responde a"
          value={draft.manager}
          disabled={agent.id === plan.profile.lead}
          onChange={(e) => set({ ...draft, manager: e.target.value })}
        >
          <option value="">Proprietário</option>
          {agents
            .filter((a) => !cyclic(plan.members, agent.id, a.id))
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
        </HubSelect>
      </Field>
      <Field label="Responsabilidades e critérios de entrega">
        <textarea
          rows={3}
          maxLength={1200}
          value={draft.responsibilities}
          onChange={(e) => set({ ...draft, responsibilities: e.target.value })}
        />
      </Field>
      <details>
        <summary>Habilidades da função · {draft.skills.length} vinculadas</summary>
        <p className="ops-note">
          Ao aplicar o plano, habilidades pendentes ou sem as ferramentas disponíveis ficam fora das instruções.
        </p>
        <div>
          {plan.skills
            .filter((s) => canAssign(s, agent.id))
            .map((s) => {
              const v = latest(s);
              const missing = missingTools(agent, v);
              return (
                <label className="ops-check" key={s.id}>
                  <input
                    type="checkbox"
                    checked={draft.skills.includes(s.id)}
                    onChange={(e) =>
                      set({
                        ...draft,
                        skills: e.target.checked
                          ? [...draft.skills, s.id]
                          : draft.skills.filter((id) => id !== s.id),
                      })
                    }
                  />
                  <span>
                    {v.title} · {v.approved ? 'v' + s.versions.length : 'Aprovação pendente'}
                    {missing.length > 0 && (
                      <small className="ops-note"> · Requer {missing.map((t) => toolLabels[t]).join(', ')}</small>
                    )}
                  </span>
                </label>
              );
            })}
        </div>
      </details>
      <details>
        <summary>Planejar limites e autonomia</summary>
        <p className="ops-note">
          Metas de planejamento. Os limites efetivos continuam no <Link to="?tab=agents">piloto de Agentes</Link>.
          A hierarquia não concede permissão para delegar.
        </p>
        <div className="ops-form-columns">
          <Field label="Autonomia proposta">
            <HubSelect
              aria-label="Autonomia proposta"
              value={draft.level}
              onChange={(e) => set({ ...draft, level: Number(e.target.value) })}
            >
              {autonomy.map((label, i) => (
                <option key={label} value={i}>
                  {i} · {label}
                </option>
              ))}
            </HubSelect>
          </Field>
          <Field label="Tarefas simultâneas previstas">
            <HubSelect
              aria-label="Tarefas simultâneas previstas"
              value={draft.limit}
              onChange={(e) => set({ ...draft, limit: Number(e.target.value) })}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </HubSelect>
          </Field>
        </div>
        <Field
          label="Quando pedir aprovação"
          hint="Orientação para o agente. Não altera as regras obrigatórias do servidor."
        >
          <textarea
            maxLength={800}
            value={draft.approval}
            onChange={(e) => set({ ...draft, approval: e.target.value })}
          />
        </Field>
      </details>
      <div className="ops-actions">
        <Button
          onClick={() => save({ ...plan, members: [...plan.members.filter((m) => m.id !== agent.id), draft] })}
        >
          Salvar plano local
        </Button>
        {controller && (
          <Button variant="secondary" disabled={dirty || Boolean(controller.busy)} onClick={review}>
            Revisar plano salvo
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="ops-error">
          {error}
        </p>
      )}
      {preview && (
        <Modal title="Revisar instruções do agente" busy={Boolean(controller?.busy)} onClose={() => show(null)}>
          <p className="ops-note">
            Esta atualização altera o cadastro de {agent.name}. Somente habilidades aprovadas com as ferramentas
            necessárias são incluídas. O piloto, os acessos e os limites de gasto ficam inalterados.
          </p>
          <Field label="Antes">
            <textarea readOnly rows={4} value={agent.instructions} />
          </Field>
          <Field label="Depois">
            <textarea readOnly rows={10} value={preview.instructions} />
          </Field>
          <Button disabled={Boolean(controller?.busy)} onClick={() => void apply()}>
            Aplicar instruções em {agent.name}
          </Button>
        </Modal>
      )}
    </div>
  );
}

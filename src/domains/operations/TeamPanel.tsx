import { AgentRetrospective } from './AgentRetrospective';
import { DelegationPreview } from './DelegationPreview';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot, BookOpen, Network, History, Workflow } from 'lucide-react';
import { useAuth } from '@auth';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import { type Agent, type Execution } from '@/shared/operations/contracts';
import { MemberEditor } from './TeamMember';
import { Field } from './components/OperationsElements';

import type { OperationsController } from './useOperationsCenter';
import { TeamSkills } from './TeamSkills';
import { type Plan, initialPlan, planSchema, storageKey } from './teamPlan';

interface Props {
  orgId: string;
  agents: Agent[];
  executions?: Execution[];
  controller?: OperationsController;
}

export function TeamPanel(props: Props) {
  const { user } = useAuth();
  const masked = useHubPrivacy();
  if (masked) return <p className="ops-note">Perfis e habilidades ocultos no modo privacidade.</p>;
  if (!user || !props.orgId) return <p>Escolha uma organização para organizar sua equipe.</p>;
  const scope = storageKey(props.orgId, user.uid);
  return <Workspace key={scope} {...props} scope={scope} />;
}

function read(scope: string) {
  try {
    const raw = localStorage.getItem(scope);
    return { raw, plan: raw ? planSchema.parse(JSON.parse(raw)) : initialPlan() };
  } catch {
    return null;
  }
}

function Workspace({ scope, orgId, agents, executions = [], controller }: Props & { scope: string }) {
  const [stored, store] = useState(() => read(scope));
  const [query] = useSearchParams();
  const initial = query.get('agentId');
  const [selected, select] = useState(
    agents.find((a) => initial && (a.id === initial || a.officeAgentId === initial))?.id || agents[0]?.id || '',
  );
  const [tab, open] = useState(initial ? 'Equipe' : 'DaVinci');
  const [notice, notify] = useState('');
  const [error, warn] = useState('');
  if (!stored)
    return (
      <p role="alert" className="ops-error">
        O plano local está indisponível ou inválido. Os dados existentes foram preservados.
      </p>
    );
  const { plan, raw } = stored;
  function save(next: Plan) {
    notify('');
    warn('');
    const valid = planSchema.safeParse(next);
    if (!valid.success) {
      warn(valid.error.issues[0]?.message || 'Confira os campos do plano.');
      return false;
    }
    try {
      if (localStorage.getItem(scope) !== raw) {
        warn('O plano mudou em outra aba. Recarregue a página antes de editar.');
        return false;
      }
      const encoded = JSON.stringify(valid.data);
      localStorage.setItem(scope, encoded);
      window.dispatchEvent(new Event('flow-local-save'));
      store({ plan: valid.data, raw: encoded });
      notify('Plano salvo neste navegador.');
      return true;
    } catch {
      warn('Sem acesso ao armazenamento local ou espaço insuficiente.');
      return false;
    }
  }
  const agent = agents.find((a) => a.id === selected) || agents[0];
  return (
    <>
      <div className="ops-section-heading">
        <div>
          <h2>Coordenação e habilidades</h2>
          <p>
            Seu plano sincroniza por organização. Só as instruções que você confirmar
            serão enviadas ao cadastro do agente.
          </p>
        </div>
      </div>
      <div className="ops-actions">
        {[
          { label: 'DaVinci', Icon: Bot },
          { label: 'Equipe', Icon: Network },
          { label: 'Habilidades', Icon: BookOpen },
          { label: 'Diário e evolução', Icon: History },
          { label: 'Delegação', Icon: Workflow },
        ].map(({ label, Icon }) => (
          <Button
            type="button"
            key={label}
            aria-pressed={tab === label}
            variant={tab === label ? 'primary' : 'secondary'}
            className="gap-2"
            size="sm"
            onClick={() => {
              open(label);
              notify('');
              warn('');
            }}
          >
            <Icon size={16} />
            {label}
          </Button>
        ))}
      </div>
      <p className="ops-note" role="status">
        {notice}
      </p>
      {error && (
        <p role="alert" className="ops-error">
          {error}
        </p>
      )}
      <section className="ops-divider">
        {tab === 'Delegação' && controller?.data ? (
          <DelegationPreview data={controller.data} plan={plan}/>
        ) : tab === 'Diário e evolução' && agent && controller?.data ? (
          <div className="space-y-4">
            <Field label="Agente do diário">
              <HubSelect value={agent.id} onChange={e=>select(e.target.value)}>
                {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
              </HubSelect>
            </Field>
            <AgentRetrospective key={agent.id} data={controller.data} orgId={orgId} agent={agent} plan={plan}/>
          </div>
        ) : tab === 'DaVinci' ? (
          <Profile plan={plan} save={save} agents={agents} />
        ) : tab === 'Habilidades' ? (
          <TeamSkills plan={plan} agents={agents} save={save} />
        ) : agent ? (
          <div className="ops-split">
            <div className="ops-record-list">
              {agents.map((a) => {
                const parent = plan.members.find((m) => m.id === a.id)?.manager;
                return (
                  <button
                    type="button"
                    className="ops-record"
                    aria-pressed={agent.id === a.id}
                    key={a.id}
                    onClick={() => {
                      select(a.id);
                      notify('');
                      warn('');
                    }}
                  >
                    <Bot size={16} />
                    <span>
                      <strong>{a.name}</strong>
                      <small>
                        {a.role} · {a.enabled ? 'Habilitado' : 'Desativado'}
                      </small>
                      <small>
                        {a.id === plan.profile.lead
                          ? 'Coordenação geral'
                          : parent
                            ? 'Responde a ' + (agents.find((m) => m.id === parent)?.name ?? 'agente indisponível')
                            : 'Responde ao proprietário'}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
            <MemberEditor
              key={agent.id}
              agent={agent}
              agents={agents}
              plan={plan}
              save={save}
              executions={executions}
              controller={controller}
            />
          </div>
        ) : (
          <p className="ops-note">
            Para criar a hierarquia,{' '}
            <Link to="?tab=agents">cadastre agentes ou importe os personagens do Office</Link>.
          </p>
        )}
      </section>
    </>
  );
}
type Editor = { plan: Plan; save: (value: Plan) => boolean; agents: Agent[] };

function Profile({ plan, agents, save }: Editor) {
  const [draft, set] = useState(plan.profile);
  return (
    <form
      className="ops-form"
      onSubmit={(e) => {
        e.preventDefault();
        save({ ...plan, profile: draft });
      }}
    >
      <h3>Perfil do DaVinci</h3>
      <div className="ops-form-columns">
        <Field label="Coordenador" hint="Escolha um agente que responda ao proprietário.">
          <HubSelect
            aria-label="Coordenador"
            value={draft.lead}
            onChange={(e) => set({ ...draft, lead: e.target.value })}
          >
            <option value="">Definir depois</option>
            {agents
              .filter((a) => !plan.members.some((m) => m.id === a.id && m.manager))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </HubSelect>
        </Field>
        <Field label="Tom de voz">
          <input maxLength={90} value={draft.tone} onChange={(e) => set({ ...draft, tone: e.target.value })} />
        </Field>
      </div>
      <Field
        label="Objetivos da empresa"
        hint="Inclua apenas contexto que pode ser enviado ao modelo do coordenador."
      >
        <textarea
          rows={4}
          maxLength={1500}
          value={draft.goals}
          onChange={(e) => set({ ...draft, goals: e.target.value })}
        />
      </Field>
      <Field label="Como planejar e comunicar decisões">
        <textarea
          rows={3}
          maxLength={900}
          value={draft.style}
          onChange={(e) => set({ ...draft, style: e.target.value })}
        />
      </Field>
      <Field label="Formato de relatório" hint="A frequência depende do agendamento separado nas missões.">
        <input
          value={draft.report}
          maxLength={250}
          placeholder="Resumo executivo com riscos, resultados e próximos passos"
          onChange={(e) => set({ ...draft, report: e.target.value })}
        />
      </Field>
      <div className="ops-actions">
        <Button type="submit">Salvar perfil local</Button>
        <Link to="/wiki?view=memory">Segundo Cérebro</Link>
      </div>
      <p className="ops-note">
        Para enviar o perfil, abra Equipe e revise as instruções do coordenador. Ao trocar de coordenador, revise
        também o anterior para remover instruções antigas.
      </p>
    </form>
  );
}

import { useState } from 'react';
import { BookOpen, Plus, History } from 'lucide-react';
import { Button } from '@shared/design-system';
import { HubSelect } from '@/shared/components/HubSelect';
import { toolNames, type Agent } from '@/shared/operations/contracts';
import { Field } from './components/OperationsElements';
import { toolLabels, formatDate } from './operationsMeta';
import { type Plan, type SkillContent, asContent, latest, recordRevision, skillContent } from './teamPlan';

export function TeamSkills({
  plan,
  agents,
  save,
}: {
  plan: Plan;
  agents: Agent[];
  save: (plan: Plan) => boolean;
}) {
  const [id, select] = useState(plan.skills[0]?.id || '');
  const [query, filter] = useState('');
  const skill = plan.skills.find((s) => s.id === id);
  const [draft, set] = useState<SkillContent>(() => asContent(latest(plan.skills[0])));
  const [error, warn] = useState('');
  const [source, show] = useState('');
  function edit(next: string) {
    const found = plan.skills.find((s) => s.id === next);
    select(next);
    set(found ? asContent(latest(found)) : { title: '', category: 'Geral', owner: '', body: '', tools: [] });
    warn('');
    show('');
  }
  function commit(approved: boolean) {
    try {
      const key = id || crypto.randomUUID();
      const updated = recordRevision(plan, key, draft, approved, Date.now());
      if (save(updated)) {
        select(key);
        warn('');
        show('');
        set(asContent(latest(updated.skills.find((s) => s.id === key)!)));
      }
    } catch (e) {
      warn(
        e instanceof Error && 'issues' in e
          ? 'Confira o conteúdo, o limite de 40 versões e os vínculos privados antes de salvar.'
          : 'Não foi possível registrar esta versão.',
      );
    }
  }
  function load() {
    const parsed = skillContent.safeParse(
      (() => {
        try {
          return JSON.parse(source);
        } catch {
          return null;
        }
      })(),
    );
    if (!parsed.success || (parsed.data.owner && !agents.some((a) => a.id === parsed.data.owner))) {
      warn('JSON inválido ou proprietário indisponível. Use o formato exportado pelo Hub.');
      return;
    }
    edit('');
    set(parsed.data);
  }
  const unchanged = skill && JSON.stringify(asContent(latest(skill))) === JSON.stringify(draft);
  return (
    <div className="ops-split">
      <div className="ops-record-list">
        <Button variant="secondary" size="sm" onClick={() => edit('')}>
          <Plus size={15} /> Nova habilidade
        </Button>
        <input
          type="search"
          placeholder="Buscar habilidade"
          aria-label="Buscar habilidade"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
        {plan.skills
          .filter((s) =>
            (latest(s).title + ' ' + latest(s).category).toLocaleLowerCase().includes(query.toLocaleLowerCase()),
          )
          .map((s) => {
            const v = latest(s);
            return (
              <button
                type="button"
                key={s.id}
                className="ops-record"
                aria-pressed={id === s.id}
                onClick={() => edit(s.id)}
              >
                <BookOpen size={16} />
                <span>
                  <strong>{v.title}</strong>
                  <small>
                    {v.category} · {v.approved ? 'Aprovada' : v.at ? 'Rascunho' : 'Modelo'}
                  </small>
                </span>
              </button>
            );
          })}
      </div>
      <div className="ops-detail ops-form">
        <h3>
          {skill
            ? 'Versão ' + skill.versions.length + ' · ' + (latest(skill).approved ? 'Aprovada' : 'Em revisão')
            : 'Nova habilidade'}
        </h3>
        <div className="ops-form-columns">
          <Field label="Nome">
            <input
              required
              value={draft.title}
              maxLength={80}
              onChange={(e) => set({ ...draft, title: e.target.value })}
            />
          </Field>
          <Field label="Categoria">
            <input
              required
              value={draft.category}
              maxLength={60}
              onChange={(e) => set({ ...draft, category: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Disponível para">
          <HubSelect
            aria-label="Disponível para"
            value={draft.owner}
            onChange={(e) => set({ ...draft, owner: e.target.value })}
          >
            <option value="">Toda a equipe</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </HubSelect>
        </Field>
        <Field label="Procedimento" hint="Revise o conteúdo antes de aprovar. Nunca inclua chaves ou credenciais.">
          <textarea
            rows={5}
            value={draft.body}
            required
            maxLength={3500}
            onChange={(e) => set({ ...draft, body: e.target.value })}
          />
        </Field>
        <details>
          <summary>Ferramentas necessárias · {draft.tools.length}</summary>
          <p className="ops-note">Selecionar uma ferramenta aqui não libera acesso.</p>
          {toolNames.map((name) => (
            <label key={name} className="ops-check">
              <input
                type="checkbox"
                checked={draft.tools.includes(name)}
                onChange={(e) =>
                  set({
                    ...draft,
                    tools: e.target.checked ? [...draft.tools, name] : draft.tools.filter((t) => t !== name),
                  })
                }
              />
              {toolLabels[name]}
            </label>
          ))}
        </details>
        <div className="ops-actions">
          <Button
            variant="secondary"
            disabled={Boolean(unchanged && !latest(skill).approved)}
            onClick={() => commit(false)}
          >
            Salvar rascunho
          </Button>
          <Button disabled={Boolean(unchanged && latest(skill).approved)} onClick={() => commit(true)}>
            Aprovar versão
          </Button>
        </div>
        {error && (
          <p role="alert" className="ops-error">
            {error}
          </p>
        )}
        <p className="ops-note">
          Vínculos salvos ·{' '}
          {agents
            .filter((a) => plan.members.some((m) => m.id === a.id && m.skills.includes(id)))
            .map((a) => a.name)
            .join(', ') || 'Nenhum'}
          . Depois de alterar a versão, revise e aplique as instruções em cada agente.
        </p>
        {skill && (
          <details>
            <summary>Histórico e restauração</summary>
            {[...skill.versions].reverse().map((v, i) => (
              <button
                type="button"
                key={i}
                className="ops-record"
                onClick={() => {
                  set(asContent(v));
                  warn('');
                }}
              >
                <History size={14} />
                <span>
                  <strong>
                    Carregar versão {skill.versions.length - i} · {v.title}
                  </strong>
                  <small>
                    {v.at ? formatDate(v.at) : 'Modelo inicial'} · {v.approved ? 'Aprovada' : 'Rascunho'}
                  </small>
                </span>
              </button>
            ))}
          </details>
        )}
        <details>
          <summary>Importar ou exportar em JSON</summary>
          <Field label="Conteúdo para transferência">
            <textarea rows={6} maxLength={30000} value={source} onChange={(e) => show(e.target.value)} />
          </Field>
          <div className="ops-actions">
            <Button variant="secondary" onClick={() => show(JSON.stringify(draft, null, 2))}>
              Gerar JSON
            </Button>
            <Button disabled={!source} onClick={load}>
              Importar como nova
            </Button>
          </div>
        </details>
      </div>
    </div>
  );
}

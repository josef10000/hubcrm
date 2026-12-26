import { Calendar } from './Today';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, ExternalLink, Plus, Timer, Trash2, FolderPlus } from 'lucide-react';
import { useNexusStore } from '@store/useNexusStore';
import { HubSelect } from '@shared/components/HubSelect';
import { active, byDeadline, safeWeb, sections, shortDate, where, progress, dateKey } from './model';
import { action, changeItem } from './writes';

type Props = {
  uid: string;
  tab: 'tasks' | 'goals' | 'links';
  id: string;
  pane: string;
  focus: (id: string) => void;
};
const labels = { tasks: 'tarefa', goals: 'meta', links: 'favorito' };
export function Planner({ uid, tab, id, pane, focus }: Props) {
  const s = useNexusStore(),
    go = useNavigate();
  const tasks = active(s.tasks).sort(byDeadline),
    goals = active(s.goals),
    links = active(s.links);
  const task = tab === 'tasks' ? tasks.find((t) => t.id === id) : undefined;
  const goal = tab === 'goals' ? goals.find((g) => g.id === id) : undefined;
  const link = tab === 'links' ? links.find((l) => l.id === id) : undefined;
  const edit = task || goal || link;
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('');
  const date = /^\d{4}-\d\d-\d\d$/.test(pane) ? pane : '';
  const creating = pane === 'new' || !!date;
  const base = where(tab);
  const title = (edit ? 'Editar ' : tab === 'links' ? 'Novo ' : 'Nova ') + labels[tab];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const field = (key: string) => String(form.get(key) || '').trim();
    const label = field('title'),
      due = field('due'),
      newId = edit?.id || crypto.randomUUID();
    if (!label || busy) return;
    setBusy(true);
    const ok = await action(async () => {
      if (tab === 'tasks')
        await changeItem(uid, tab, task || null, {
          createdAt: Date.now(),
          completed: false,
          ...task,
          id: newId,
          label,
          due,
          priority: form.has('priority'),
        });
      if (tab === 'goals')
        await changeItem(uid, tab, goal || null, {
          ...goal,
          id: newId,
          label,
          due,
          unit: field('unit'),
          target: Number(field('target')),
          current: Number(field('current')),
        });
      if (tab === 'links') {
        const url = safeWeb(field('url'));
        if (!url) throw Error('url');
        await changeItem(uid, tab, link || null, {
          icon: 'ph-link',
          ...link,
          id: newId,
          label,
          url,
          folderId: field('folder'),
        });
      }
    }, 'Alteração salva');
    setBusy(false);
    if (ok) go(base, { replace: true });
  }
  return (
    <section className="s-col">
      <div className="s-row">
        <h2>{sections[tab]}</h2>
        <div className="s-tools">
          {tab === 'tasks' && (
            <Link className="s-btn" to={where('tasks', '', 'calendar')}>
              Calendário
            </Link>
          )}
          {!creating && (
            <Link className="s-btn s-accent" to={where(tab, '', 'new')}>
              <Plus size={16} />
              {tab === 'links' ? 'Novo favorito' : 'Nova ' + labels[tab]}
            </Link>
          )}
        </div>
      </div>
      {pane === 'calendar' && <Calendar />}
      {(creating || edit) && (
        <form className="s-col hub-panel s-card" onSubmit={submit}>
          <h3>{title}</h3>
          <label className="s-label">
            Título
            <input
              name="title"
              required
              pattern=".*\S.*"
              maxLength={300}
              className="s-input"
              defaultValue={edit?.label}
            />
          </label>
          {tab !== 'links' && (
            <label className="s-label">
              Prazo opcional
              <input className="s-input" type="date" name="due" defaultValue={task?.due || goal?.due || date} />
            </label>
          )}
          {tab === 'tasks' && (
            <>
              <label>
                <input name="priority" type="checkbox" defaultChecked={task?.priority} /> Prioridade
              </label>
              {task?.noteId && <Link to={where('notes', task.noteId)}>Abrir nota de origem</Link>}
              {task?.bookId && (
                <Link to={where('library', task.bookId)}>
                  Abrir livro de origem {task.page && '· pág. ' + task.page}
                </Link>
              )}
            </>
          )}
          {tab === 'goals' && (
            <div className="s-tools">
              <label className="s-label">
                Valor atual
                <input
                  type="number"
                  required
                  className="s-input"
                  min={0}
                  step="any"
                  name="current"
                  defaultValue={goal?.current || 0}
                />
              </label>
              <label className="s-label">
                Alvo
                <input
                  type="number"
                  required
                  className="s-input"
                  min={0.0001}
                  step="any"
                  name="target"
                  defaultValue={goal?.target}
                />
              </label>
              <label className="s-label">
                Unidade
                <input
                  required
                  className="s-input"
                  name="unit"
                  placeholder="Ex. páginas"
                  defaultValue={goal?.unit}
                />
              </label>
            </div>
          )}
          {tab === 'links' && (
            <>
              <label className="s-label">
                Endereço do site
                <input
                  required
                  className="s-input"
                  name="url"
                  placeholder="https://…"
                  defaultValue={link?.url}
                  onChange={(e) =>
                    e.target.setCustomValidity(
                      safeWeb(e.target.value) ? '' : 'Informe um endereço HTTP ou HTTPS válido.',
                    )
                  }
                />
              </label>
              <label className="s-label">
                Pasta
                <HubSelect name="folder" className="s-input" defaultValue={link?.folderId || ''}>
                  <option value="">Sem pasta</option>
                  {s.folders.map((f) => (
                    <option value={f.id} key={f.id}>
                      {f.label}
                    </option>
                  ))}
                </HubSelect>
              </label>
            </>
          )}
          <div className="s-tools">
            <button disabled={busy} className="s-btn s-accent">
              Salvar
            </button>
            <Link className="s-btn" to={base}>
              Cancelar
            </Link>
            {edit && (
              <button
                type="button"
                className="s-btn"
                onClick={async () => {
                  if (
                    await action(
                      () => changeItem(uid, tab, edit, { ...edit, trashedAt: Date.now() }),
                      'Item na lixeira',
                    )
                  )
                    go(base, { replace: true });
                }}
              >
                <Trash2 size={15} />
                Mover para lixeira
              </button>
            )}
          </div>
        </form>
      )}
      {tab === 'links' && (
        <div className="s-tools">
          <HubSelect
            aria-label="Filtrar por pasta"
            className="s-btn"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Todas as pastas</option>
            {s.folders.map((f) => (
              <option value={f.id} key={f.id}>
                {f.label}
              </option>
            ))}
          </HubSelect>
          <Folders uid={uid} notes={false} />
        </div>
      )}
      <div className="s-col hub-panel s-card">
        {tab === 'tasks' &&
          tasks.map((t) => (
            <div className="s-row border-b border-current/10 pb-3" key={t.id}>
              <button
                className="s-btn"
                aria-pressed={t.completed}
                aria-label={(t.completed ? 'Reabrir ' : 'Concluir ') + t.label}
                onClick={() =>
                  void action(() =>
                    changeItem(uid, tab, t, {
                      ...t,
                      completed: !t.completed,
                      completedAt: t.completed ? 0 : Date.now(),
                    }),
                  )
                }
              >
                {t.completed ? <CheckCircle2 size={17} /> : <Circle size={17} />}
              </button>
              <Link className="flex-1" to={where(tab, t.id)}>
                <span className={t.completed ? 'line-through' : ''}>{t.label}</span>
                <span className="block s-sub">
                  {t.priority && 'Prioridade · '}
                  {t.completed
                    ? 'Concluída'
                    : t.due
                      ? (t.due < dateKey() ? 'Em atraso · ' : '') + shortDate(t.due)
                      : 'Sem prazo'}
                </span>
              </Link>
              {!t.completed && (
                <button className="s-btn" onClick={() => focus(t.id)}>
                  <Timer size={16} />
                  Focar 25 min
                </button>
              )}
              <Link className="s-btn" to={where(tab, t.id)}>
                Editar
              </Link>
            </div>
          ))}
        {tab === 'goals' &&
          goals.map((g) => (
            <Link className="s-col border-b border-current/10 pb-3" key={g.id} to={where(tab, g.id)}>
              <div className="s-row">
                <strong>{g.label}</strong>
                <span>{progress(g)}% · Atualizar</span>
              </div>
              <progress max="100" className="w-full h-2" value={progress(g)} aria-label={g.label} />
              <span className="s-sub">
                {g.current} de {g.target} {g.unit} {g.due && ' · ' + shortDate(g.due)}
              </span>
            </Link>
          ))}
        {tab === 'links' &&
          links
            .filter((l) => !filter || l.folderId === filter)
            .map((l) => (
              <div className="s-row" key={l.id}>
                <a
                  href={safeWeb(l.url) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="s-link flex-1"
                >
                  <ExternalLink size={16} />
                  <span>
                    {l.label}
                    <small>{l.url}</small>
                  </span>
                </a>
                <Link className="s-btn" to={where(tab, l.id)}>
                  Editar
                </Link>
              </div>
            ))}
        {!(
          tab === 'links'
            ? links.filter((l) => !filter || l.folderId === filter)
            : tab === 'goals'
              ? goals
              : tasks
        ).length && <p className="s-sub">Nada aqui ainda. Use o botão acima para começar.</p>}
      </div>
    </section>
  );
}
export function Folders({ uid, notes }: { uid: string; notes: boolean }) {
  const s = useNexusStore();
  const list = notes ? s.noteFolders : s.folders;
  const [key, select] = useState('');
  const old = list.find((l) => l.id === key);
  const group = notes ? 'noteFolders' : 'folders';
  return (
    <details>
      <summary className="s-btn">
        <FolderPlus size={15} />
        Organizar pastas
      </summary>
      <form
        className="s-col py-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            fields = new FormData(form),
            name = String(fields.get('name') || '').trim();
          if (!name) return;
          const id = old?.id || crypto.randomUUID();
          if (
            await action(
              () =>
                changeItem(
                  uid,
                  group,
                  old || null,
                  notes
                    ? { ...old, id, name, parentId: String(fields.get('parent') || '') }
                    : { ...old, id, label: name, icon: 'ph-folder', color: 'primary' },
                ),
              'Pasta salva',
            )
          ) {
            select('');
            form.reset();
          }
        }}
      >
        <HubSelect
          aria-label="Pasta para editar"
          className="s-input"
          value={key}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Criar pasta</option>
          {list.map((l) => (
            <option value={l.id} key={l.id}>
              {'name' in l ? l.name : l.label}
            </option>
          ))}
        </HubSelect>
        <input
          key={key}
          name="name"
          required
          aria-label="Nome da pasta"
          className="s-input"
          defaultValue={old ? ('name' in old ? old.name : old.label) : ''}
          placeholder="Nome da pasta"
        />
        {notes && (
          <label className="s-label">
            Pasta superior
            <HubSelect
              name="parent"
              className="s-input"
              key={key}
              defaultValue={old && 'parentId' in old ? old.parentId || '' : ''}
            >
              <option value="">Nenhuma</option>
              {s.noteFolders
                .filter(
                  (f) => f.id !== key && !f.parentId && !s.noteFolders.some((child) => child.parentId === key),
                )
                .map((f) => (
                  <option value={f.id} key={f.id}>
                    {f.name}
                  </option>
                ))}
            </HubSelect>
          </label>
        )}
        <button className="s-btn s-accent">Salvar pasta</button>
        {old &&
          !s.noteFolders.some((f) => f.parentId === key) &&
          !(notes ? s.notes : s.links).some((n) => n.folderId === key) && (
            <button
              type="button"
              className="s-btn"
              onClick={async () => {
                if (await action(() => changeItem(uid, group, old, null))) select('');
              }}
            >
              Excluir pasta vazia
            </button>
          )}
      </form>
    </details>
  );
}

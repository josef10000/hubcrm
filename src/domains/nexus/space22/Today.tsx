import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Settings2, ArrowUpRight, Plus, Timer } from 'lucide-react';
import { useNexusStore, type NexusTask } from '@store/useNexusStore';
import { mutateSpace } from '@/store/nexusPrivate';
import { useDialog } from '@auth';
import { action, changeItem, saveNote } from './writes';
import { active, byDeadline, dateKey, progress, shortDate, where } from './model';
const titles = {
  tasks: 'Próximas tarefas',
  notes: 'Notas recentes',
  library: 'Continuar leitura',
  goals: 'Progresso das metas',
  links: 'Meus favoritos',
  week: 'Revisão semanal',
};
type Widget = keyof typeof titles;
const widgets = Object.keys(titles) as Widget[];
export function SpaceToday({ uid }: { uid: string }) {
  const s = useNexusStore();
  const key = 'hub.space.layout.22.' + uid;
  const [layout, setLayout] = useState<Widget[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || 'null');
      if (Array.isArray(stored)) return stored.filter((k) => widgets.includes(k));
    } catch {}
    return widgets;
  });
  const tasks = active(s.tasks),
    notes = active(s.notes),
    goals = active(s.goals);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const list = {
    tasks: tasks
      .filter((t) => !t.completed)
      .sort(byDeadline)
      .map((t) => ({ id: t.id, name: t.label, sub: t.due ? shortDate(t.due) : 'Sem prazo' })),
    notes: notes.map((n) => ({
      id: n.id,
      name: n.title,
      sub: new Date(n.updatedAt).toLocaleDateString('pt-BR'),
    })),
    library: s.books
      .filter((b) => b.status === 'reading' || (b.status !== 'finished' && b.currentPage))
      .map((b) => ({ id: b.id, name: b.title, sub: 'Pág. ' + (b.currentPage || 1) })),
    goals: goals.map((g) => ({ id: g.id, name: g.label, sub: progress(g) + '%' })),
    links: active(s.links).map((l) => ({ id: l.id, name: l.label, sub: l.url })),
  };
  const [show, open] = useState(false);
  function save(next: Widget[]) {
    setLayout(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Session only. */
    }
  }
  return (
    <section className="s-col">
      <div className="s-row">
        <div>
          <h2>Meu espaço</h2>
          <p className="s-sub">{new Date().toLocaleDateString('pt-BR', { dateStyle: 'full' })}</p>
        </div>
        <div className="s-tools">
          <Link className="s-btn s-accent" to={where('notes', '', 'new')}>
            <Plus size={15} />
            Nova nota
          </Link>
          <Link className="s-btn" to={where('notes', '', 'journal')}>
            Escrever no diário
          </Link>
          <button className="s-btn" aria-expanded={show} onClick={() => open(!show)}>
            <Settings2 size={16} />
            Personalizar
          </button>
        </div>
      </div>
      {show && (
        <div className="s-col s-card hub-panel">
          <h3>Widgets neste dispositivo</h3>
          <div className="s-tools">
            {widgets.map((w) => (
              <button
                className="s-btn"
                key={w}
                aria-pressed={layout.includes(w)}
                onClick={() => save(layout.includes(w) ? layout.filter((k) => k !== w) : [...layout, w])}
              >
                {titles[w]}
              </button>
            ))}
          </div>
          <div className="s-tools">
            <button className="s-btn" onClick={() => save(widgets)}>
              Restaurar padrão
            </button>
            <button className="s-btn" onClick={() => open(false)}>
              Concluir
            </button>
          </div>
        </div>
      )}
      <div className="s-grid">
        {layout.map((w, i) => (
          <article className="s-card hub-panel s-col" key={w}>
            <div className="s-row">
              <h3>{titles[w]}</h3>
              {show && i > 0 && (
                <button className="s-btn" onClick={() => save([w, ...layout.filter((k) => k !== w)])}>
                  Mover para o início
                </button>
              )}
              {w !== 'week' && (
                <Link className="s-tools text-primary-400" to={where(w)}>
                  Ver tudo
                  <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
            {w === 'week' ? (
              <div className="s-col">
                <p className="s-sub">Últimos sete dias</p>
                <p>
                  {tasks.filter((t) => t.completed && (t.completedAt || 0) >= +start).length} tarefas concluídas
                  · {notes.filter((n) => n.updatedAt >= +start).length} notas editadas
                </p>
                <p>
                  {s.activityLogs
                    .filter((a) => a.type === 'reading' && a.timestamp >= +start)
                    .reduce((a, l) => a + (l.pagesRead || 0), 0)}{' '}
                  páginas lidas
                </p>
              </div>
            ) : (
              <div>
                {list[w].slice(0, 3).map((row) => (
                  <Link className="s-link" key={row.id} to={where(w, row.id)}>
                    <span>
                      {row.name}
                      <small>{row.sub}</small>
                    </span>
                    <ChevronRight size={15} />
                  </Link>
                ))}
                {!list[w].length && (
                  <Link className="s-sub" to={where(w)}>
                    {w === 'library'
                      ? 'Escolher uma leitura'
                      : w === 'tasks'
                        ? 'Sem pendências · Organizar tarefas'
                        : 'Abrir seção para começar'}
                  </Link>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      <Calendar />
    </section>
  );
}
export function Calendar() {
  const s = useNexusStore();
  const [day, select] = useState(new Date());
  const year = day.getFullYear(),
    month = day.getMonth();
  const deadlines = [
    ...active(s.tasks)
      .filter((t) => !t.completed)
      .map((t) => ({ date: t.due, label: t.label, to: where('tasks', t.id) })),
    ...active(s.goals)
      .filter((g) => progress(g) < 100)
      .map((g) => ({ date: g.due, label: g.label, to: where('goals', g.id) })),
  ];
  const date = dateKey(day);
  return (
    <article className="s-grid hub-panel s-card">
      <div className="s-col">
        <div className="s-row">
          <button
            aria-label="Mês anterior"
            className="s-btn"
            onClick={() => select(new Date(year, month - 1, 1))}
          >
            <ChevronLeft size={14} />
          </button>
          <h3>{day.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3>
          <button
            aria-label="Próximo mês"
            className="s-btn"
            onClick={() => select(new Date(year, month + 1, 1))}
          >
            <ChevronRight size={14} />
          </button>
        </div>
        <div className="s-calendar">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
            <span key={i} className="s-sub">
              {d}
            </span>
          ))}
          {Array.from({ length: new Date(year, month, 1).getDay() }, (_, i) => (
            <span key={'pad' + i} />
          ))}
          {Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => {
            const d = new Date(year, month, i + 1);
            const count = deadlines.filter((t) => t.date === dateKey(d)).length;
            return (
              <button
                className="s-btn"
                aria-label={shortDate(dateKey(d)) + ' · ' + count + ' prazos'}
                key={dateKey(d)}
                aria-pressed={i === day.getDate() - 1}
                onClick={() => select(d)}
              >
                {i + 1}
                {count > 0 && <sup>•</sup>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="s-col">
        <h3>Calendário · {shortDate(date)}</h3>
        {deadlines
          .filter((d) => d.date === date)
          .map((d) => (
            <Link className="s-link" key={d.to} to={d.to}>
              {d.label}
            </Link>
          ))}
        {!deadlines.some((d) => d.date === date) && <p className="s-sub">Nenhum prazo em aberto nesta data.</p>}
        <div className="s-tools">
          <Link className="s-btn" to={where('tasks', '', date)}>
            Agendar tarefa
          </Link>
          <button className="s-btn" onClick={() => select(new Date())}>
            Hoje
          </button>
        </div>
      </div>
    </article>
  );
}
export function Focus({ until, task, close }: { until: number; task?: NexusTask; close: () => void }) {
  const [now, tick] = useState(Date.now);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until, left <= 0]);
  return (
    <section className="hub-panel s-card s-row">
      <div className="s-tools">
        <Timer size={19} />
        <strong>Foco · {task?.label || 'Encerrado'}</strong>
        <span className="text-lg tabular-nums">
          {!task || task.completed || left === 0
            ? 'Sessão concluída'
            : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')}
        </span>
      </div>
      <button className="s-btn" onClick={close}>
        Encerrar foco
      </button>
    </section>
  );
}
export function Trash({ uid }: { uid: string }) {
  const s = useNexusStore(),
    { confirm } = useDialog();
  const rows = [
    ...s.notes
      .filter((n) => n.trashedAt)
      .map((n) => ({
        id: 'n' + n.id,
        title: n.title,
        run: (remove: boolean) => saveNote(uid, n, remove ? null : { trashedAt: 0 }),
      })),
    ...(['tasks', 'goals', 'links'] as const).flatMap((k) =>
      s[k]
        .filter((r) => r.trashedAt)
        .map((r) => ({
          id: k + r.id,
          title: r.label,
          run: (remove: boolean) => changeItem(uid, k, r, remove ? null : { ...r, trashedAt: 0 }),
        })),
    ),
    ...(s.discardedBooks || []).map((b) => ({
      id: 'b' + b.id,
      title: b.title,
      run: (remove: boolean) =>
        mutateSpace(uid, (data) => ({
          discardedBooks: (data.discardedBooks || []).filter((x) => x.id !== b.id),
          ...(!remove ? { books: [b, ...(data.books || []).filter((x) => x.id !== b.id)] } : {}),
        })),
    })),
  ];
  return (
    <section className="s-card s-col hub-panel">
      <div className="s-row">
        <h2>Lixeira</h2>
        <Link to={where('home')}>Voltar ao meu espaço</Link>
      </div>
      {rows.map((r) => (
        <div key={r.id} className="s-row">
          <strong>{r.title}</strong>
          <div className="s-tools">
            <button className="s-btn" onClick={() => void action(() => r.run(false), 'Restaurado')}>
              Restaurar
            </button>
            <button
              className="s-btn"
              onClick={async () => {
                if (
                  await confirm({
                    title: 'Excluir permanentemente?',
                    message: 'Esta ação não poderá ser desfeita.',
                  })
                )
                  await action(() => r.run(true), 'Excluído');
              }}
            >
              Excluir definitivamente
            </button>
          </div>
        </div>
      ))}
      {!rows.length && <p className="s-sub">Nenhum item na lixeira.</p>}
    </section>
  );
}

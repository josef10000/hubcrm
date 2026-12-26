import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  NotebookPen,
  ListChecks,
  Target,
  Bookmark,
  LockKeyhole,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useAuth } from '@auth';
import { useNexusStore } from '@store/useNexusStore';
import { useMyWorkspaceController } from '../hooks/useMyWorkspaceController';
import { sections, where, type Tab } from '../space22/model';
import { SpaceToday, Focus, Trash } from '../space22/Today';
import { Notes } from '../space22/Notes';
import { Planner } from '../space22/Planner';
import '../space22/space.css';
const Library = lazy(() =>
  import('../components/workspace/SpaceLibrary').then((m) => ({ default: m.SpaceLibrary })),
);
const icons = {
  home: LayoutDashboard,
  notes: NotebookPen,
  library: BookOpen,
  tasks: ListChecks,
  goals: Target,
  links: Bookmark,
};
export default function MyWorkspaceView() {
  const { user } = useAuth();
  const privacy = useHubPrivacy();
  if (privacy)
    return (
      <p className="p-6 flex gap-3">
        <LockKeyhole />
        Meu Espaço protegido pelo modo privacidade.
      </p>
    );
  return user ? <Space key={user.uid} uid={user.uid} /> : null;
}
function Space({ uid }: { uid: string }) {
  const c = useMyWorkspaceController();
  const [params] = useSearchParams();
  const store = useNexusStore();
  const active = params.get('tab') || 'home';
  const tab = Object.hasOwn(sections, active) ? (active as Tab) : 'home';
  const pane = params.get('pane') || '';
  const id = params.get('item') || '';
  const [focus, setFocus] = useState<{ id: string; until: number } | null>(null);
  const { books, setSelectedBookId, setViewingBookDetailsId } = c;
  useEffect(() => {
    if (tab !== 'library' || !id) return;
    const book = books.find((b) => b.id === id);
    if (book?.pdfUrl) setSelectedBookId(id);
    else if (book) setViewingBookDetailsId(id);
  }, [tab, id, !!books.find((b) => b.id === id), setSelectedBookId, setViewingBookDetailsId]);
  if (store.error)
    return (
      <div role="alert" className="p-6">
        {store.error} <button onClick={() => location.reload()}>Tentar novamente</button>
      </div>
    );
  if (store.uid !== uid || store.loading)
    return (
      <p className="p-6" role="status">
        Abrindo o Meu Espaço…
      </p>
    );
  return (
    <div className="space22">
      <header className="s-row">
        <div className="s-row">
          <h1>Meu Espaço</h1>
          {tab!=='home' && <><ChevronRight size={15} />
          <Link to={where(tab)}>{sections[tab]}</Link></>}
        </div>
        <Link className="s-btn" to={where('home', '', 'trash')}>
          <Trash2 size={15} />
          Lixeira
        </Link>
      </header>
      <nav aria-label="Meu Espaço" className="s-nav hub-panel">
        {(Object.keys(sections) as Tab[]).map((key) => {
          const Icon = icons[key];
          return (
            <Link key={key} to={where(key)} aria-current={tab === key ? 'page' : undefined}>
              <Icon size={18} />
              {sections[key]}
            </Link>
          );
        })}
      </nav>
      {focus && (
        <Focus
          until={focus.until}
          task={store.tasks.find((t) => t.id === focus.id && !t.trashedAt)}
          close={() => setFocus(null)}
        />
      )}
      {tab === 'home' ? (
        pane === 'trash' ? (
          <Trash uid={uid} />
        ) : (
          <SpaceToday uid={uid} />
        )
      ) : tab === 'notes' ? (
        <Notes uid={uid} id={id} pane={pane} />
      ) : tab === 'library' ? (
        <Suspense fallback={<p>Abrindo biblioteca…</p>}>
          <Library c={c} />
        </Suspense>
      ) : (
        <Planner
          key={tab + id + pane}
          uid={uid}
          tab={tab}
          id={id}
          pane={pane}
          focus={(id) => setFocus({ id, until: Date.now() + 25 * 60000 })}
        />
      )}
    </div>
  );
}

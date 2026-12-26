import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookHeart, CheckSquare, GitFork, History, Library, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useCRM } from '@crm';
import { useAuth, useDialog } from '@auth';
import { HubSelect } from '@shared/components/HubSelect';
import { useNexusStore, type NexusNote } from '@store/useNexusStore';
import { active, dateKey, memoryCandidate, resources, shortDate, where, type Resource } from './model';
import { captureSpace } from './captureSpace';
import { Folders } from './Planner';
import { saveNote, action } from './writes';

export function Notes({ uid, id, pane }: { uid: string; id: string; pane: string }) {
  const s = useNexusStore(),
    { offers } = useCRM();
  const { isOwner } = useOrgQueryScope();
  const [folder, filter] = useState('');
  const notes = active(s.notes),
    selected = notes.find((n) => n.id === id);
  const nodes = [
    ...resources(notes, s.tasks, s.goals, s.links, s.books),
    ...offers.map((o) => ({
      key: 'product/' + o.id,
      name: o.name,
      type: 'Produto',
      href: '/products?offerId=' + encodeURIComponent(o.id),
    })),
    ...(isOwner
      ? [{ key: 'strategy', name: 'Planejamento', type: 'Estratégia', href: '/business?tab=studio' }]
      : []),
  ];
  const items = notes.filter((n) => (!folder || n.folderId === folder) && (pane !== 'diary' || n.diary));
  const target = selected || (!id && pane !== 'new' && pane !== 'journal' ? items[0] : undefined);
  return (
    <section className="s-col">
      <div className="s-row">
        <h2>Notas</h2>
        <nav aria-label="Organizar notas" className="s-tools">
          <Link className="s-btn" to={where('notes')}>
            <Library size={16} />
            Todas
          </Link>
          <Link className="s-btn" to={where('notes', '', 'diary')}>
            <BookHeart size={16} />
            Diário
          </Link>
          <Link className="s-btn" to={where('notes', '', 'map')}>
            <GitFork size={16} />
            Mapa de conhecimento
          </Link>
          <Link className="s-btn s-accent" to={where('notes', '', 'new')}>
            <Plus size={16} />
            Nova nota
          </Link>
        </nav>
      </div>
      {pane === 'map' ? (
        <div className="hub-panel s-col s-card">
          <h3>Mapa de conhecimento</h3>
          <p className="s-sub">
            Abra uma nota e use Conexões para ligar livros, tarefas, produtos e outras notas.
          </p>
          {notes.length ? (
            <KnowledgeMap
              notes={notes}
              nodes={nodes}
              selected={selected || notes.find((n) => n.relations?.length || n.bookId) || notes[0]}
            />
          ) : (
            <Link to={where('notes', '', 'new')} className="s-btn">
              Criar a primeira nota
            </Link>
          )}
        </div>
      ) : (
        <div className="s-main">
          <aside className="s-card hub-panel s-col">
            {pane === 'diary' ? (
              <Link className="s-btn s-accent" to={where('notes', '', 'journal')}>
                Escrever no diário
              </Link>
            ) : (
              <>
                <HubSelect
                  aria-label="Filtrar notas por pasta"
                  value={folder}
                  className="s-input"
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">Todas as pastas</option>
                  {s.noteFolders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.parentId ? '↳ ' : ''}
                      {f.name}
                    </option>
                  ))}
                </HubSelect>
                <Folders notes uid={uid} />
              </>
            )}
            <div className="s-scroll">
              {items.map((n) => (
                <Link
                  className="s-link"
                  aria-current={n.id === target?.id ? 'page' : undefined}
                  key={n.id}
                  to={where('notes', n.id, pane === 'diary' ? 'diary' : '')}
                >
                  <span>
                    <strong>{n.title}</strong>
                    <small>
                      {n.diary
                        ? 'Diário · ' + shortDate(n.diary)
                        : new Date(n.updatedAt).toLocaleDateString('pt-BR')}
                    </small>
                  </span>
                </Link>
              ))}
              {!items.length && <p className="s-sub">Sem notas nesta seleção.</p>}
            </div>
          </aside>
          {target || pane === 'new' || pane === 'journal' ? (
            <Editor
              key={target?.id || pane}
              uid={uid}
              initial={target}
              folder={folder}
              diary={pane === 'journal'}
              nodes={nodes}
            />
          ) : (
            <p className="s-sub">Selecione uma nota ou comece um novo registro.</p>
          )}
        </div>
      )}
    </section>
  );
}
function useConnected({ note, nodes }: { note: NexusNote; nodes: Resource[] }) {
  const s = useNexusStore();
  const keys = new Set([
    ...(note.relations || []),
    ...(note.bookId ? ['library/' + note.bookId] : []),
    ...active(s.tasks)
      .filter((t) => t.noteId === note.id)
      .map((t) => 'tasks/' + t.id),
    ...active(s.notes)
      .filter((n) => n.relations?.includes('notes/' + note.id))
      .map((n) => 'notes/' + n.id),
    ...s.books.filter((b) => b.linkedNoteId === note.id).map((b) => 'library/' + b.id),
  ]);
  return nodes.filter((node) => keys.has(node.key) && node.key !== 'notes/' + note.id);
}
function KnowledgeMap({
  notes,
  nodes,
  selected,
}: {
  notes: NexusNote[];
  nodes: Resource[];
  selected: NexusNote;
}) {
  const navigate = useNavigate();
  const related = useConnected({ note: selected, nodes });
  return (
    <>
      <label className="s-label">
        Nota central
        <HubSelect
          className="s-input"
          value={selected.id}
          onChange={(e) => navigate(where('notes', e.target.value, 'map'))}
        >
          {notes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </HubSelect>
      </label>
      <div className="space-branches">
        <Link className="space-root" to={where('notes', selected.id)}>
          <NotebookPen size={18} />
          <strong>{selected.title}</strong>
          <small>Abrir nota</small>
        </Link>
        <div>
          {related.length ? (
            related.map((node) => (
              <div key={node.key} className="space-branch">
                <Link className="s-link" to={node.href}>
                  <span>
                    {node.name}
                    <small>{node.type}</small>
                  </span>
                </Link>
                {node.key.startsWith('notes/') && (
                  <Link
                    aria-label={'Centralizar ' + node.name}
                    to={where('notes', node.key.slice(6), 'map')}
                    className="s-btn"
                  >
                    <GitFork size={16} />
                    Centralizar
                  </Link>
                )}
              </div>
            ))
          ) : (
            <Link className="space-branch py-3 text-primary-400" to={where('notes', selected.id)}>
              Abrir para criar conexões →
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
function Connections({ note, nodes }: { note: NexusNote; nodes: Resource[] }) {
  const connected = useConnected({ note, nodes });
  return (
    <div className="s-graph">
      {connected.map((node) => (
        <Link key={node.key} to={node.href} className="s-link">
          <GitFork size={16} />
          <span>
            {node.name}
            <small>{node.type}</small>
          </span>
        </Link>
      ))}
    </div>
  );
}
type Draft = { title: string; content: string; relations: string[]; folderId: string; base?: NexusNote };
const drafts = new Map<string, Draft>();
const protectDrafts = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = true;
};
function remember(key: string, draft?: Draft) {
  if (draft) drafts.set(key, draft);
  else drafts.delete(key);
  if (drafts.size) window.addEventListener('beforeunload', protectDrafts);
  else window.removeEventListener('beforeunload', protectDrafts);
}
function Editor({
  uid,
  initial,
  folder,
  diary,
  nodes,
}: {
  uid: string;
  initial?: NexusNote;
  folder: string;
  diary: boolean;
  nodes: Resource[];
}) {
  const s = useNexusStore(),
    go = useNavigate();
  const { userProfile } = useAuth(),
    { confirm } = useDialog();
  const key = JSON.stringify([uid, initial?.id || '', diary]);
  const [draft] = useState(() => drafts.get(key));
  const [n, set] = useState(draft?.base || initial);
  const [title, name] = useState(
    draft?.title ?? (n?.title || (diary ? 'Diário · ' + shortDate(dateKey()) : '')),
  );
  const [content, write] = useState(draft?.content ?? n?.content ?? '');
  const [folderId, move] = useState(draft?.folderId ?? n?.folderId ?? folder);
  const [busy, lock] = useState(false);
  const [relations, connect] = useState(draft?.relations || n?.relations || []);
  const area = useRef<HTMLTextAreaElement>(null);
  const dirty =
    !n ||
    title !== n.title ||
    content !== n.content ||
    folderId !== (n.folderId || '') ||
    JSON.stringify(relations) !== JSON.stringify(n.relations || []);
  const changed = dirty && !!(n || title.trim() || content.trim());
  useEffect(() => {
    remember(key, changed ? { title, content, folderId, relations, base: n } : undefined);
  }, [key, changed, title, content, folderId, relations, n]);
  function discard() {
    remember(key);
    set(initial);
    name(initial?.title || '');
    write(initial?.content || '');
    move(initial?.folderId || folder);
    connect(initial?.relations || []);
  }
  async function commit(patch: Partial<NexusNote>) {
    if (!n || busy) return;
    lock(true);
    const saved = await action(async () => {
      const saved = await saveNote(uid, n, patch);
      remember(key);
      set(saved);
    }, 'Nota atualizada');
    lock(false);
    return saved;
  }
  const insert = (text: string) => {
    const el = area.current;
    if (!el) return;
    const start = el.selectionStart;
    write(content.slice(0, start) + text + content.slice(el.selectionEnd));
    el.focus();
    requestAnimationFrame(() => el.setSelectionRange(start + text.length, start + text.length));
  };
  return (
    <section className="s-editor s-card hub-panel s-col">
      <div className="s-row">
        <h3>{diary || n?.diary ? 'Diário' : n ? 'Editar nota' : 'Nova nota'}</h3>
        <span className="s-sub" aria-live="polite">
          {dirty ? 'Rascunho nesta guia' : 'Salvo'}
        </span>
      </div>
      {changed && (
        <button
          className="s-btn"
          type="button"
          disabled={busy}
          onClick={async () => {
            if (
              await confirm({
                title: 'Descartar rascunho?',
                message: 'O texto ainda não salvo será descartado.',
              })
            )
              discard();
          }}
        >
          Descartar rascunho
        </button>
      )}
      <label className="s-label">
        Título
        <input className="s-input" maxLength={300} value={title} onChange={(e) => name(e.target.value)} />
      </label>
      <label className="s-label">
        Pasta
        <HubSelect className="s-input" value={folderId} onChange={(e) => move(e.target.value)}>
          <option value="">Sem pasta</option>
          {s.noteFolders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </HubSelect>
      </label>
      <div className="s-tools">
        {['• Lista', '☐ Item', 'Data'].map((label, i) => (
          <button
            key={label}
            className="s-btn"
            onClick={() => insert(['\n• ', '\n☐ ', shortDate(dateKey())][i])}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="s-label">
        Conteúdo
        <textarea
          ref={area}
          className="s-input"
          rows={10}
          value={content}
          onChange={(e) => write(e.target.value)}
          placeholder="Escreva aqui…"
        />
      </label>
      <div className="s-row">
        <button
          className="s-btn s-accent"
          disabled={busy || !dirty || !title.trim()}
          onClick={async () => {
            if (n) {
              await commit({ title: title.trim(), content, folderId, relations });
              name(title.trim());
            } else {
              lock(true);
              await action(async () => {
                const id = await captureSpace(uid, {
                  kind: 'note',
                  title,
                  content,
                  folderId,
                  ...(diary ? { diary: dateKey() } : {}),
                });
                remember(key);
                go(where('notes', id, diary ? 'diary' : ''), { replace: true });
              }, 'Nota salva');
              lock(false);
            }
          }}
        >
          Salvar nota
        </button>
        {n && (
          <button
            disabled={busy || dirty}
            className="s-btn"
            onClick={async () => {
              if (await commit({ trashedAt: Date.now(), aiConsentAt: 0 }))
                go(where('notes'), { replace: true });
            }}
          >
            <Trash2 size={16} />
            Mover para lixeira
          </button>
        )}
      </div>
      {n && (
        <>
          <details>
            <summary>Conexões e ações</summary>
            <div className="s-col">
              <Connections note={n} nodes={nodes} />
              <HubSelect
                aria-label="Conectar item"
                className="s-input"
                value=""
                onChange={(e) => {
                  if (e.target.value) connect([...relations, e.target.value]);
                }}
              >
                <option value="">Conectar item</option>
                {nodes
                  .filter((node) => node.key !== 'notes/' + n.id && !relations.includes(node.key))
                  .map((node) => (
                    <option key={node.key} value={node.key}>
                      {node.type} · {node.name}
                    </option>
                  ))}
              </HubSelect>
              {relations.map((key) => (
                <button key={key} className="s-btn" onClick={() => connect(relations.filter((x) => x !== key))}>
                  Remover vínculo · {nodes.find((x) => x.key === key)?.name || 'Item indisponível'}
                </button>
              ))}
              <div className="s-tools">
                <button
                  className="s-btn"
                  disabled={dirty || busy}
                  onClick={async () => {
                    lock(true);
                    await action(
                      () =>
                        captureSpace(uid, {
                          kind: 'task',
                          title,
                          noteId: n.id,
                          bookId: n.bookId,
                          page: n.page,
                        }),
                      'Tarefa vinculada',
                    );
                    lock(false);
                  }}
                >
                  <CheckSquare size={16} />
                  Criar tarefa
                </button>
                {userProfile?.orgId && userProfile.orgId !== 'pending' && (
                  <button
                    className="s-btn"
                    disabled={dirty || busy}
                    onClick={async () => {
                      if (
                        !(await confirm({
                          title: 'Enviar para o Estúdio de Ideias?',
                          message:
                            'O título e o conteúdo desta nota serão copiados para a área de ideias da organização.',
                        }))
                      )
                        return;
                      lock(true);
                      await action(async () => {
                        const { ideasService } = await import('@/domains/ideas');
                        await ideasService.create(userProfile.orgId!, {
                          title,
                          body: content,
                          createdBy: uid,
                          status: 'inbox',
                          url: '',
                          imageUrl: '',
                          tags: [],
                          collection: 'Meu Espaço',
                          relations: [],
                          canvasIds: [],
                        });
                      }, 'Ideia enviada');
                      lock(false);
                    }}
                  >
                    Enviar ao Estúdio de Ideias
                  </button>
                )}
              </div>
              <p className="s-sub">
                AI Memory do Akita · aguardando integração. Apenas esta versão pode ser autorizada. Editar o
                texto revoga a autorização. Nenhum conteúdo é enviado agora.
              </p>
              <button
                className="s-btn"
                disabled={dirty || busy}
                onClick={() => void commit({ aiConsentAt: n.aiConsentAt ? 0 : Date.now() })}
              >
                {memoryCandidate(n) ? 'Revogar acesso futuro' : 'Autorizar esta versão para o DaVinci'}
              </button>
            </div>
          </details>
          <details>
            <summary>
              <History className="inline" size={15} /> Histórico · {n.history?.length || 0}
            </summary>
            <p className="s-sub">Até oito versões de texto anteriores, respeitando o limite de tamanho.</p>
            {n.history?.map((v) => (
              <details key={v.at}>
                <summary>
                  {v.title} · {new Date(v.at).toLocaleString('pt-BR')}
                </summary>
                <p className="whitespace-pre-wrap">{v.content}</p>
                <button
                  className="s-btn"
                  onClick={() => {
                    name(v.title);
                    write(v.content);
                  }}
                >
                  Carregar no editor
                </button>
              </details>
            ))}
          </details>
        </>
      )}
    </section>
  );
}

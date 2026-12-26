import { useState } from 'react';
import { Check, Link2, ListChecks, NotebookPen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Drawer } from '@/shared/experience/Drawer';
import '@/shared/experience/experience.css';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { captureSpace, type SpaceCapture } from '@/domains/nexus/space22/captureSpace';

const choices = [
  ['note', 'Nota', NotebookPen, 'notes'],
  ['task', 'Tarefa', ListChecks, 'tasks'],
  ['link', 'Link', Link2, 'links'],
] as const;
export default function Capture({ uid, close }: { uid: string; close: () => void }) {
  const masked = useHubPrivacy();
  const [kind, choose] = useState<SpaceCapture['kind']>('note');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [busy, start] = useState(false);
  const [error, warn] = useState('');
  const [done, finish] = useState('');
  const field = 'block w-full rounded-xl p-3 border border-current/20 bg-transparent mt-1.5';
  return (
    <Drawer
      title="Captura rápida"
      onClose={() => {
        if (!busy) close();
      }}
      dirty={!done && !busy && !!(title || content || url)}
    >
      {masked ? (
        <p>Captura protegida pelo modo privacidade.</p>
      ) : done ? (
        <div className="space-y-5 text-sm">
          <p role="status" className="flex items-center gap-2">
            <Check className="text-emerald-400" size={18} />
            Salvo no Meu Espaço
          </p>
          <div className="flex flex-wrap gap-4">
            <button onClick={close} className="rounded-lg border border-current/20 p-3">
              Continuar aqui
            </button>
            <Link className="p-3 text-primary-400" to={done} onClick={close}>
              Abrir no Meu Espaço →
            </Link>
          </div>
        </div>
      ) : (
        <form
          className="space-y-5 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || !uid || !title.trim()) return;
            warn('');
            start(true);
            try {
              const id = await captureSpace(uid, {
                kind,
                title,
                ...(kind === 'note' ? { content } : kind === 'link' ? { url } : {}),
              });
              finish(
                '/workspace?tab=' + choices.find((i) => i[0] === kind)![3] + '&item=' + encodeURIComponent(id),
              );
            } catch {
              warn(
                kind === 'link'
                  ? 'Confira o endereço HTTP ou HTTPS e sua conexão.'
                  : 'Não foi possível salvar. Confira a conexão e tente novamente.',
              );
            } finally {
              start(false);
            }
          }}
        >
          <p className="text-text-muted">Salve no Meu Espaço sem sair desta tela.</p>
          <fieldset disabled={busy} className="space-y-4">
            <div className="grid grid-cols-3 gap-1">
              {choices.map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === kind}
                  onClick={() => {
                    if (
                      kind !== id &&
                      (url || content) &&
                      !window.confirm('Descartar o conteúdo e manter apenas o título?')
                    )
                      return;
                    if (kind !== id) {
                      setUrl('');
                      setContent('');
                      warn('');
                      choose(id);
                    }
                  }}
                  className="flex flex-wrap items-center justify-center gap-1 rounded-lg py-3 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>
            <label className="block">
              Título
              <input
                className={field}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                required
              />
            </label>
            {kind === 'note' && (
              <label className="block">
                Conteúdo
                <textarea
                  className={field}
                  rows={6}
                  maxLength={30000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </label>
            )}
            {kind === 'link' && (
              <label className="block">
                Endereço
                <input
                  className={field}
                  type="url"
                  placeholder="https://"
                  required
                  maxLength={2048}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </label>
            )}
            {error && (
              <p role="alert" className="text-rose-400">
                {error}
              </p>
            )}
            <button
              disabled={!title.trim() || !uid}
              className="rounded-xl bg-primary-500/15 px-5 py-3 font-semibold text-primary-400 disabled:opacity-50"
            >
              {busy ? 'Salvando…' : 'Salvar no Meu Espaço'}
            </button>
          </fieldset>
        </form>
      )}
    </Drawer>
  );
}

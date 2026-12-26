import { useEffect, useState, type FormEvent } from 'react';
import { Archive, Copy, FolderOpen, Plus, Search } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { type Asset, categories, matches, vaultUrl } from './vaultModel';
import { activate, inspectUsage, register, toggleArchive, watchAssets } from './vaultStore';

const field = 'min-w-0 w-full rounded-xl border border-text-muted/25 bg-transparent px-3 py-2';
const action =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-text-muted/25 px-3 py-2 text-sm hover:border-primary-400 disabled:opacity-50';
const accent = action + ' bg-primary-500/15 text-primary-400';

export default function Vault({ orgId }: { orgId: string }) {
  return <Library key={orgId} orgId={orgId} />;
}

function Library({ orgId }: { orgId: string }) {
  const [items, setItems] = useState<Asset[]>([]);
  const [count, setCount] = useState(40);
  const [state, setState] = useState('loading');
  const [search, setSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState<Asset | null>();
  const [active, setActive] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(
    () =>
      watchAssets(
        orgId,
        count,
        (assets, more) => {
          setItems(assets);
          setState(more ? 'more' : 'ready');
        },
        () => setState('failed'),
      ),
    [orgId, count, retry],
  );
  const results = items.filter(
    (a) => a.archived === archived && (!category || a.category === category) && matches(a, search),
  );
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <FolderOpen size={22} className="text-primary-400" />
            Hub Vault
          </h2>
          <p className="text-sm text-text-muted">Materiais da organização · {items.length} carregados</p>
        </div>
        {editing === undefined && (
          <button
            className={accent}
            onClick={() => {
              setEditing(null);
              setNotice('');
            }}
          >
            <Plus size={16} />
            Novo material
          </button>
        )}
      </header>
      {notice && <p role="status">{notice}</p>}
      {editing !== undefined ? (
        <Editor
          original={editing ?? undefined}
          orgId={orgId}
          close={(saved) => {
            setEditing(undefined);
            if (saved) {
              setSearch('');
              setCategory('');
              setArchived(false);
              setNotice('Material salvo.');
            }
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative min-w-44 flex-1">
              <Search className="absolute left-3 top-3 text-text-muted" size={16} />
              <input
                aria-label="Buscar materiais"
                className={field + ' pl-10'}
                value={search}
                placeholder="Buscar materiais, etiquetas, usos…"
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <HubSelect
              aria-label="Tipo de material"
              className={field + ' sm:max-w-56'}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Todos os tipos</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </HubSelect>
            <button
              className={archived ? accent : action}
              aria-pressed={archived}
              onClick={() => {
                setArchived(!archived);
                setActive('');
              }}
            >
              <Archive size={16} />
              Arquivados
            </button>
          </div>
          {state === 'failed' ? (
            <button className={action} onClick={() => setRetry(retry + 1)}>
              Falha na leitura · Tentar novamente
            </button>
          ) : state === 'loading' ? (
            <p>Carregando materiais…</p>
          ) : !results.length ? (
            <p className="hub-panel p-6 text-sm text-text-muted">
              Nenhum material encontrado entre os itens carregados.
            </p>
          ) : null}
          <div className="space-y-2">
            {results.map((a) => (
              <article key={a.id} className="hub-panel p-4">
                <button
                  className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                  aria-expanded={active === a.id}
                  onClick={() => setActive(active === a.id ? '' : a.id)}
                >
                  <span className="min-w-0 flex-1">
                    <strong className="block break-words">{a.title}</strong>
                    <span className="block break-words text-xs text-text-muted">{a.tags.join(' · ')}</span>
                  </span>
                  <span className="text-sm text-primary-400">
                    v{a.current + 1} de {a.versions.length} · {active === a.id ? 'Recolher' : 'Detalhes'}
                  </span>
                </button>
                {active === a.id && (
                  <Details
                    key={a.revision}
                    asset={a}
                    orgId={orgId}
                    edit={() => {
                      setNotice('');
                      setEditing(a);
                    }}
                  />
                )}
              </article>
            ))}
          </div>
          {state === 'more' && (
            <button className={action} onClick={() => setCount(count + 40)}>
              Carregar mais e ampliar a busca
            </button>
          )}
        </>
      )}
    </section>
  );
}

type EditorProps = { original?: Asset; orgId: string; close: (saved: boolean) => void };
function Editor({ original, orgId, close }: EditorProps) {
  const [mode, setMode] = useState(original ? 'Dados' : 'Arquivo');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      await register(
        orgId,
        { title: value('title'), category: value('category'), tags: value('tags'), notes: value('notes') },
        original,
        mode === 'Dados'
          ? undefined
          : mode === 'Arquivo'
            ? { file: data.get('file') as File }
            : mode === 'Link'
              ? { url: value('url') }
              : { text: value('text') },
      );
      close(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
      setBusy(false);
    }
  };
  return (
    <form className="hub-panel space-y-4 p-5" onSubmit={submit}>
      <h3 className="font-semibold">{original ? 'Editar ou adicionar versão' : 'Cadastrar material'}</h3>
      <fieldset disabled={busy} className="grid gap-4 text-sm sm:grid-cols-2">
        <label>
          Nome
          <input name="title" required maxLength={120} defaultValue={original?.title} className={field} />
        </label>
        <label>
          Categoria
          <HubSelect name="category" defaultValue={original?.category} className={field}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </HubSelect>
        </label>
        <label>
          Etiquetas
          <input
            name="tags"
            maxLength={450}
            defaultValue={original?.tags.join(', ')}
            className={field}
            placeholder="Marca, campanha, nicho…"
          />
        </label>
        <label>
          Onde é usado
          <input
            name="notes"
            maxLength={600}
            defaultValue={original?.notes}
            className={field}
            placeholder="Páginas, campanhas, produtos…"
          />
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          {[...(original ? ['Dados'] : []), 'Arquivo', 'Link', 'Texto'].map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={m === mode}
              className={m === mode ? accent : action}
              onClick={() => setMode(m)}
            >
              {m === 'Dados' ? 'Só editar dados' : m}
            </button>
          ))}
        </div>
        <div className="sm:col-span-2">
          {mode === 'Arquivo' ? (
            <label>
              Arquivo público no R2 · até 80 MB
              <input required type="file" name="file" className={field} />
              <span className="text-amber-400">
                Quem tiver o link poderá acessar o arquivo. Evite dados privados.
              </span>
            </label>
          ) : mode === 'Link' ? (
            <label>
              Endereço HTTPS
              <input type="url" name="url" className={field} required maxLength={2048} />
            </label>
          ) : mode === 'Texto' ? (
            <label>
              Prompt ou texto
              <textarea required rows={6} name="text" className={field} maxLength={5000} />
            </label>
          ) : null}
          {original && mode !== 'Dados' && (
            <p className="mt-2">Uma nova versão será criada. Links já publicados permanecem iguais.</p>
          )}
        </div>
      </fieldset>
      {error && (
        <p className="break-all text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button className={accent} disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar'}
        </button>
        <button disabled={busy} type="button" className={action} onClick={() => close(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Details({ asset, orgId, edit }: { asset: Asset; orgId: string; edit: () => void }) {
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<Awaited<ReturnType<typeof inspectUsage>>>();
  async function run(fn: () => Promise<unknown>, message = '') {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    try {
      await fn();
      setFeedback(message);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Falha na operação.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-4 space-y-3 text-sm">
      {asset.notes && <p className="break-words">Uso informado · {asset.notes}</p>}
      <div className="flex flex-wrap gap-2">
        {!asset.archived && (
          <button className={accent} disabled={busy} onClick={edit}>
            Editar ou criar versão
          </button>
        )}
        <button
          className={action}
          disabled={busy}
          onClick={() => run(async () => setUsage(await inspectUsage(orgId, asset)))}
        >
          Verificar vínculos
        </button>
        <button className={action} disabled={busy} onClick={() => run(() => toggleArchive(orgId, asset))}>
          {asset.archived ? 'Desarquivar' : 'Arquivar'}
        </button>
      </div>
      <p className="text-xs text-text-muted">
        Arquivar preserva os links e todas as versões. A verificação consulta até 50 registros por módulo em
        Produtos, Commerce, Criativos, Ideias e Funis.
      </p>
      {feedback && (
        <p role="status" className="break-words">
          {feedback}
        </p>
      )}
      {busy && <p role="status">Aguarde…</p>}
      {usage && (
        <div className="space-y-1">
          <p>
            {usage.links.length} vínculos encontrados {usage.partial ? '· Amostra parcial' : ''}
          </p>
          {usage.links.map((l, i) => (
            <a key={i} className="block text-primary-400" href={l.href} target="_blank" rel="noreferrer">
              {l.name} ↗
            </a>
          ))}
        </div>
      )}
      {asset.versions
        .map((v, i) => (
          <div key={v.hash} className="space-y-2 border-t border-text-muted/20 pt-3">
            <p className="break-words">
              v{i + 1} {i === asset.current ? '· Atual' : ''} · {new Date(v.at).toLocaleString('pt-BR')} {v.name}{' '}
              {v.bytes > 0 ? '· ' + Math.ceil(v.bytes / 1024) + ' KB' : ''}
            </p>
            {i === asset.current && vaultUrl(v.url) && (
              <>
                {['image/png', 'image/jpeg', 'image/avif', 'image/webp', 'image/gif'].includes(v.mime) && (
                  <img className="max-h-64 max-w-full rounded-xl object-contain" loading="lazy" src={v.url} alt={asset.title} />
                )}
                {['audio/mpeg', 'audio/ogg', 'audio/wav'].includes(v.mime) && (
                  <audio className="max-w-full" controls preload="none" src={v.url} aria-label={asset.title} />
                )}
                {['video/mp4', 'video/webm'].includes(v.mime) && (
                  <video className="max-h-72 max-w-full rounded-xl" controls preload="none" src={v.url} aria-label={asset.title} />
                )}
              </>
            )}
            {v.text && <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-words">{v.text}</pre>}
            <div className="flex flex-wrap items-center gap-3">
              {vaultUrl(v.url) && (
                <a className="text-primary-400" href={vaultUrl(v.url)} target="_blank" rel="noreferrer">
                  Abrir ↗
                </a>
              )}
              <button
                disabled={busy}
                className={action}
                onClick={() => run(() => navigator.clipboard.writeText(v.text || v.url), 'Copiado.')}
              >
                <Copy size={14} />
                Copiar {v.text ? 'texto' : 'link'}
              </button>
              {!asset.archived && asset.current !== i && (
                <button className={action} disabled={busy} onClick={() => run(() => activate(orgId, asset, i))}>
                  Tornar atual
                </button>
              )}
            </div>
          </div>
        ))
        .reverse()}
    </div>
  );
}

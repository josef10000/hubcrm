import { lazy, Suspense, useState, useRef, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Clapperboard,
  Music,
  Film,
  FolderOpen,
  Monitor,
  Server,
  Upload,
  ExternalLink,
  Heart,
  Play,
  RotateCcw,
  Trash2,
  Settings2,
  Shuffle,
  Search,
  X,
  FolderPlus,
  ArrowRight,
} from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';
import { useCollection } from './useCollection';
import { Art, Cover } from './Artwork';
import { bytes, matches, running, type MediaItem, type Section } from './types';
import { download } from './storage';
import './media.css';
const Player = lazy(() => import('./player/Player'));
const Details = lazy(() => import('./Details'));
const Servers = lazy(() => import('./servers/Servers'));
const sections = [
  ['home', 'Visão geral', Clapperboard],
  ['music', 'Hub Music', Music],
  ['cinema', 'Hub Cinema', Film],
  ['files', 'Arquivos', FolderOpen],
  ['profiles', 'Perfis e dispositivos', Monitor],
  ['servers', 'Servidores', Server],
] as const;
type Standalone = 'music' | 'cinema';
type Profile = { id: string; name: string };
function readProfiles(key: string): Profile[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    if (
      Array.isArray(list) &&
      list.length &&
      list.every((p) => typeof p?.name === 'string' && typeof p.id === 'string')
    )
      return list;
  } catch {
    /* default */
  }
  return [{ id: 'main', name: 'Pessoal' }];
}
export default function MediaView({ standalone }: { standalone?: Standalone }) {
  const { uid, orgId, isOwner } = useOrgQueryScope();
  const masked = useHubPrivacy();
  if (!uid || !orgId) return <p>Entre com uma conta interna para abrir a biblioteca.</p>;
  if (masked) return <div className="hub-panel m-6 p-6">Hub Media · biblioteca protegida ****</div>;
  return (
    <Profiles
      key={uid + ':' + orgId}
      owner={isOwner}
      base={JSON.stringify([uid, orgId])}
      standalone={standalone}
    />
  );
}
function Profiles({ base, standalone, owner }: { base: string; standalone?: Standalone; owner: boolean }) {
  const key = 'hub-profiles-16:' + base;
  const [profiles, save] = useState(() => readProfiles(key));
  const [id, pick] = useState(() => {
    try {
      return localStorage.getItem(key + ':active') || 'main';
    } catch {
      return 'main';
    }
  });
  const [error, warn] = useState('');
  const profile = profiles.find((p) => p.id === id) || profiles[0];
  function select(value: string) {
    try {
      localStorage.setItem(key + ':active', value);
    } catch {
      warn('Seleção disponível apenas nesta guia.');
    }
    pick(value);
  }
  function create(name: string) {
    const stored = readProfiles(key);
    if (!name || stored.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      return warn('Informe um nome de perfil diferente.');
    const entry = { name, id: crypto.randomUUID() };
    try {
      localStorage.setItem(key, JSON.stringify([...stored, entry]));
      save([...stored, entry]);
      select(entry.id);
      warn('');
    } catch {
      warn('O navegador não permitiu criar o perfil.');
    }
  }
  const scope = base + ':' + profile.id;
  return (
    <div className={'hm-root ' + (standalone ? 'hm-alone' : '')}>
      {error && <p role="alert">{error}</p>}
      <Library key={scope} {...{ scope, standalone, profiles, profile, select, create, owner }} />
    </div>
  );
}
function Library({
  scope,
  standalone,
  profiles,
  profile,
  select,
  create,
  owner,
}: {
  scope: string;
  standalone?: Standalone;
  profiles: Profile[];
  profile: Profile;
  select: (id: string) => void;
  create: (name: string) => void;
  owner: boolean;
}) {
  const { pathname } = useLocation();
  const section: Section = standalone || sections.find((s) => s[0] === pathname.split('/')[2])?.[0] || 'home';
  const c = useCollection(scope);
  const [scene, share] = useState(false);
  const [search, find] = useState('');
  const [filter, choose] = useState('all');
  const [sort, order] = useState('new');
  const [limit, more] = useState(36);
  const [edit, open] = useState('');
  const [destroy, confirm] = useState('');
  const [minutes, time] = useState(0);
  const [name, rename] = useState('');
  const input = useRef<HTMLInputElement>(null),
    folder = useRef<HTMLInputElement>(null),
    top = useRef<HTMLDivElement>(null);
  const music = section === 'music',
    video = section === 'cinema',
    home = section === 'home',
    files = section === 'files';
  const current = c.items.find((i) => i.id === edit && !i.deleted);
  const active = useMemo(() => c.items.filter((i) => !i.deleted), [c.items]);
  const live = active.filter((i) => i.kind !== 'file');
  const list = files ? active : live.filter((i) => home || i.kind === (music ? 'audio' : 'video'));
  const groups = new Map<string, string>();
  for (const i of list)
    for (const [key, title] of [
      ['album', 'Coleção'],
      ['artist', 'Artista'],
      ['category', 'Tipo'],
      ['genre', 'Gênero'],
      ['folder', 'Pasta'],
    ] as const) {
      const value = i[key];
      if (value) groups.set(key + ':' + value, title + ' · ' + value);
    }
  for (const i of list) for (const p of i.playlists) groups.set('playlist:' + p, 'Playlist · ' + p);
  const visible = (files && filter === 'bin' ? c.items.filter((i) => i.deleted) : list)
    .filter((i) => {
      if (!matches(i, search) || (video && minutes && (!i.duration || i.duration - i.position > minutes * 60)))
        return false;
      if (filter === 'all' || filter === 'bin') return true;
      if (filter === 'favorite') return i.favorite;
      if (filter === 'resume') return running(i);
      if (filter === 'recent') return !!i.lastPlayed;
      if (filter === 'unseen') return !i.lastPlayed;
      if (filter === 'linked') return !!i.product;
      if (filter === 'unknown') return !i.duration && i.kind !== 'file';
      const [key, ...rest] = filter.split(':');
      return key === 'playlist'
        ? i.playlists.includes(rest.join(':'))
        : i[key as keyof MediaItem] === rest.join(':');
    })
    .sort((a, b) =>
      filter === 'recent' || filter === 'resume'
        ? b.lastPlayed - a.lastPlayed
        : sort === 'title'
          ? a.title.localeCompare(b.title, 'pt', { numeric: true })
          : sort === 'size'
            ? b.size - a.size
            : sort === 'plays'
              ? b.plays - a.plays
              : b.added - a.added,
    );
  const storage = c.items.reduce((n, i) => n + i.size, 0);
  useEffect(() => {
    folder.current?.setAttribute('webkitdirectory', '');
  }, []);
  useEffect(() => {
    find('');
    choose('all');
    open('');
    confirm('');
    more(36);
    time(0);
  }, [section]);
  useEffect(() => {
    if (c.playback || edit) top.current?.scrollIntoView({ block: 'nearest' });
  }, [c.playback, edit]);
  const importFiles = (f: FileList | null) => {
    if (f) {
      choose('all');
      find('');
      time(0);
      void c.add(Array.from(f));
    }
  };
  const play = (item: MediaItem) =>
    void c.play(item, filter === 'all' && !search && !minutes && item.album ? undefined : visible);
  const tools = (
    <div className="hm-row">
      <button className="hm-action" disabled={!!c.busy} onClick={() => input.current?.click()}>
        <Upload size={16} />
        Importar arquivos
      </button>
      <button disabled={!!c.busy} onClick={() => folder.current?.click()}>
        <FolderPlus size={16} />
        Pasta
      </button>
    </div>
  );
  const player = c.playback && c.playing;
  return (
    <div
      className="hm-content"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        importFiles(e.dataTransfer.files);
      }}
    >
      <input
        hidden
        multiple
        ref={input}
        aria-label="Importar no acervo"
        type="file"
        accept={music ? 'audio/*' : video ? 'video/*' : undefined}
        onChange={(e) => {
          importFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        hidden
        multiple
        ref={folder}
        type="file"
        aria-label="Importar pasta"
        onChange={(e) => {
          importFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <header className="hm-header">
        <div className="hm-brand">
          <span>
            <Clapperboard size={23} />
          </span>
          {standalone ? (music ? 'Hub Music' : 'Hub Cinema') : 'Hub Media'}
        </div>
        <div className="hm-row">
          {!standalone && (
            <>
              <a href="/music" target="_blank" rel="noopener noreferrer">
                Music <ExternalLink size={13} />
              </a>
              <a href="/cinema" target="_blank" rel="noopener noreferrer">
                Cinema <ExternalLink size={13} />
              </a>
            </>
          )}
          <label className="hm-profile">
            <HubSelect
              aria-label="Perfil de mídia"
              value={profile.id}
              disabled={!!c.busy}
              onChange={(e) => select(e.target.value)}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </HubSelect>
          </label>
        </div>
      </header>
      {!standalone && (
        <nav aria-label="Hub Media">
          {sections
            .filter(([k]) => owner || k !== 'servers')
            .map(([k, title, Icon]) => (
              <Link
                key={k}
                aria-current={section === k ? 'page' : undefined}
                to={k === 'home' ? '/media' : '/media/' + k}
              >
                <Icon size={16} />
                {title}
              </Link>
            ))}
        </nav>
      )}
      <div aria-live="polite">
        {(c.busy || c.notice) && (
          <div className="hm-row hm-status">
            {c.busy || c.notice}
            {!c.busy && (
              <button aria-label="Dispensar" onClick={() => c.tell('')}>
                <X size={16} />
              </button>
            )}
          </div>
        )}
      </div>
      <div ref={top} />
      <Suspense fallback={<p>Carregando…</p>}>
        {player && c.playback && (
          <Player
            item={player}
            src={c.playback.src}
            resume={player.position}
            scene={scene}
            close={c.stop}
            queue={c.queue}
            select={(i) => void c.play(i, c.queue)}
            canNext={c.index < c.queue.length - 1}
            canPrevious={c.index > 0}
            next={() => {
              if (c.queue[c.index + 1]) void c.play(c.queue[c.index + 1], c.queue);
            }}
            previous={() => {
              if (c.index > 0) void c.play(c.queue[c.index - 1], c.queue);
            }}
            progress={(position, duration) => void c.patch(player.id, { position, duration })}
          />
        )}
        {section === 'servers' ? (
          owner ? (
            <Servers scope={scope} />
          ) : (
            <p>Configuração exclusiva do proprietário.</p>
          )
        ) : section === 'profiles' ? (
          <section className="hub-panel hm-editor">
            <h2>Perfis deste dispositivo</h2>
            <p>
              Cada perfil mantém seu acervo, favoritos e histórico separados neste navegador. Qualquer pessoa
              com acesso à mesma conta pode trocar de perfil.
            </p>
            <form
              className="hm-row"
              onSubmit={(e) => {
                e.preventDefault();
                create(name.trim());
              }}
            >
              <input
                required
                maxLength={45}
                aria-label="Nome do perfil"
                placeholder="Nome do perfil"
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
              <button className="hm-action" disabled={!!c.busy}>
                Criar perfil
              </button>
            </form>
            <h3>Dispositivo atual</h3>
            <p>
              {navigator.language} · {profile.name} · {active.length} arquivos · {bytes(storage)}
            </p>
            <p>
              As guias deste navegador sincronizam o catálogo. Use as teclas de mídia ou o botão de transmissão
              do player quando disponível.
            </p>
            <label>
              <input type="checkbox" checked={scene} onChange={(e) => share(e.target.checked)} /> Refletir
              reprodução no Office e na TV nesta sessão
            </label>
            <p>
              Somente o tipo de mídia é sinalizado às guias abertas. Nenhum arquivo, título ou dado de perfil é
              compartilhado.
            </p>
          </section>
        ) : (
          <>
            {!player && !edit && !files && (
              <section className={'hub-panel hm-hero ' + (music ? 'hm-purple' : '')}>
                <Art music={music} />
                <div>
                  <small>
                    {home ? 'ACERVO PESSOAL' : music ? 'HUB MUSIC' : 'HUB CINEMA'} · {profile.name}
                  </small>
                  <h1>{home ? 'Sua biblioteca' : music ? 'Sua trilha sonora' : 'Sessão de cinema'}</h1>
                  <p>
                    {home
                      ? 'Música, cinema e arquivos em um só lugar.'
                      : music
                        ? 'Álbuns, podcasts, audiobooks e suas playlists.'
                        : 'Filmes e séries para assistir no seu ritmo.'}
                  </p>
                  {tools}
                  <p className="hm-fine">Salvo neste navegador. Mantenha os originais em segurança.</p>
                </div>
              </section>
            )}
            {(files || player || !!edit) && tools}
            {(home || files) && (
              <div className="hm-stats">
                {[
                  ['Músicas e áudio', live.filter((i) => i.kind === 'audio').length],
                  ['Vídeos', live.filter((i) => i.kind === 'video').length],
                  ['Arquivos ativos', active.length],
                  ['Uso com lixeira', bytes(storage)],
                ].map(([label, n]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{n}</strong>
                  </div>
                ))}
              </div>
            )}
            {files && (
              <details className="hub-panel hm-editor">
                <summary>Armazenamento e manutenção</summary>
                <p>
                  Espaço estimado restante para o site ·{' '}
                  {c.space.quota ? bytes(Math.max(0, c.space.quota - (c.space.usage || 0))) : 'Indisponível'}. O
                  navegador pode limpar o acervo. A exportação de metadados não inclui os arquivos.
                </p>
                <div className="hm-row">
                  <button disabled={!!c.busy} onClick={() => void c.verify()}>
                    Verificar integridade
                  </button>
                  <button
                    onClick={() =>
                      download(
                        new Blob(
                          [
                            JSON.stringify(
                              c.items.map(({ cover, subtitle, lyrics, ...entry }) => ({
                                ...entry,
                                hasCover: !!cover,
                                hasSubtitle: !!subtitle,
                                hasLyrics: !!lyrics,
                              })),
                            ),
                          ],
                          { type: 'application/json' },
                        ),
                        'acervo.json',
                      )
                    }
                  >
                    Exportar índice
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        c.tell(
                          (await navigator.storage.persist())
                            ? 'Persistência concedida pelo navegador.'
                            : 'Persistência não concedida.',
                        );
                      } catch {
                        c.tell('Persistência indisponível.');
                      }
                    }}
                  >
                    Solicitar persistência
                  </button>
                </div>
              </details>
            )}
            {current && (
              <Details
                item={current}
                scope={scope}
                key={edit}
                save={(p) => c.patch(edit, p, true)}
                close={() => open('')}
              />
            )}
            <div className="hm-row hm-between">
              <h2>
                {files ? 'Central de arquivos' : filter === 'resume' ? 'Continuar de onde parou' : 'Acervo'}
              </h2>
              <div className="hm-row">
                {!!visible.length && !files && (
                  <button onClick={() => play(visible[Math.floor(Math.random() * visible.length)])}>
                    <Shuffle size={15} />
                    Surpresa
                  </button>
                )}
                <label className="hm-search">
                  <Search size={16} />
                  <input
                    type="search"
                    placeholder="Pesquisar no acervo"
                    aria-label="Pesquisar no acervo"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                </label>
              </div>
            </div>
            <div className="hm-row hm-filters">
              {['all', 'favorite', 'resume', 'recent', 'unseen', ...(files ? ['bin'] : [])].map((s, i) => (
                <button key={s} aria-pressed={filter === s} onClick={() => choose(s)}>
                  {['Todos', 'Favoritos', 'Continuar', 'Histórico', 'Novidades', 'Lixeira'][i]}
                </button>
              ))}
              <HubSelect
                aria-label="Coleção"
                value={groups.has(filter) || filter === 'linked' || filter === 'unknown' ? filter : ''}
                onChange={(e) => choose(e.target.value || 'all')}
              >
                <option value="">Coleções</option>
                <option value="linked">Com produto</option>
                <option value="unknown">Revisar formato</option>
                {[...groups].map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </HubSelect>
              <HubSelect aria-label="Ordenar" value={sort} onChange={(e) => order(e.target.value)}>
                <option value="new">Recentes</option>
                <option value="title">Título</option>
                <option value="plays">Mais tocados</option>
                <option value="size">Maiores</option>
              </HubSelect>
              {video && (
                <HubSelect
                  aria-label="Tempo disponível"
                  value={minutes}
                  onChange={(e) => time(+e.target.value)}
                >
                  {[0, 20, 40, 60, 90, 120].map((n) => (
                    <option key={n} value={n}>
                      {n ? 'Até ' + n + ' min' : 'Qualquer duração'}
                    </option>
                  ))}
                </HubSelect>
              )}
            </div>
            {c.loading ? (
              <p>Abrindo biblioteca…</p>
            ) : !visible.length ? (
              <div className="hm-empty">
                {search || filter !== 'all' || minutes
                  ? 'Nenhum item com esses filtros.'
                  : 'Arraste arquivos para cá ou importe uma pasta do dispositivo.'}
              </div>
            ) : (
              <div className={'hm-grid ' + (files ? 'hm-files' : '')}>
                {visible.slice(0, limit).map((i) => (
                  <article key={i.id}>
                    <button
                      className="hm-item"
                      disabled={!!i.deleted}
                      onClick={() => (i.kind === 'file' ? open(i.id) : play(i))}
                    >
                      <Cover item={i} />
                      <span>
                        <strong>{i.title}</strong>
                        <small>
                          {i.artist || i.category || i.folder || i.name} · {bytes(i.size)}
                        </small>
                        {running(i) && !!i.duration && <progress max={i.duration} value={i.position} />}
                      </span>
                      {i.kind !== 'file' && <Play size={15} />}
                    </button>
                    <div className="hm-row">
                      {i.deleted ? (
                        destroy === i.id ? (
                          <>
                            <button onClick={() => void c.remove(i.id)}>Excluir definitivamente</button>
                            <button onClick={() => confirm('')}>Cancelar</button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => void c.patch(i.id, { deleted: 0 })}>
                              <RotateCcw size={15} />
                              Restaurar
                            </button>
                            <button onClick={() => confirm(i.id)}>Excluir</button>
                          </>
                        )
                      ) : (
                        <>
                          <button
                            aria-pressed={i.favorite}
                            aria-label={'Favoritar ' + i.title}
                            onClick={() => void c.patch(i.id, { favorite: !i.favorite })}
                          >
                            <Heart fill={i.favorite ? 'currentColor' : 'none'} size={16} />
                          </button>
                          <button aria-label={'Detalhes de ' + i.title} onClick={() => open(i.id)}>
                            <Settings2 size={16} />
                          </button>
                          {files && (
                            <button
                              aria-label={'Mover para lixeira ' + i.title}
                              onClick={() => {
                                if (i.id === player?.id) c.stop();
                                open('');
                                void c.patch(i.id, { deleted: Date.now() });
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
            {visible.length > limit && (
              <button onClick={() => more(limit + 36)}>
                Carregar mais <ArrowRight size={14} />
              </button>
            )}
            {standalone && (
              <label>
                <input type="checkbox" checked={scene} onChange={(e) => share(e.target.checked)} /> Ambiente no
                Office e na TV durante esta sessão
              </label>
            )}
          </>
        )}
      </Suspense>
    </div>
  );
}

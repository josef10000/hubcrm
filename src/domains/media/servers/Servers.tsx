import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Music2, Clapperboard, Play } from 'lucide-react';
import { bytes } from '../types';
const providers = {
  film: ['Jellyfin', 'Filmes e episódios', Clapperboard],
  music: ['Navidrome', 'Músicas e álbuns', Music2],
  book: ['Audiobookshelf', 'Livros e podcasts', BookOpen],
} as const;
type Provider = keyof typeof providers;
type Report = {
  services: { kind: Provider; state: 'ready' | 'disabled' | 'failed' }[];
  available: number;
  total: number;
};
type Entry = { id: string; title: string; ticket: string };
const bridge = String(import.meta.env.VITE_MEDIA_ORIGIN || '');
function configured() {
  try {
    const u = new URL(bridge);
    return (
      u.protocol === 'https:' &&
      u.origin === bridge &&
      u.hostname !== location.hostname &&
      u.hostname.endsWith('.' + location.hostname.split('.').slice(1).join('.')) &&
      location.hostname.split('.').length >= 3
    );
  } catch {
    return false;
  }
}
export default function Servers({ scope }: { scope: string }) {
  const [report, status] = useState<Report>();
  const [entries, list] = useState<Entry[]>([]);
  const [provider, choose] = useState<Provider>('film');
  const [book, parts] = useState('');
  const [page, move] = useState(0);
  const [track, play] = useState<Entry>();
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const session = useRef('');
  const code = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  function disconnect() {
    controller.current?.abort();
    if (session.current)
      void fetch(bridge + '/end', {
        credentials: 'include',
        method: 'POST',
        headers: { 'X-Hub-Session': session.current },
        redirect: 'error',
        keepalive: true,
      }).catch(() => {});
    session.current = '';
    status(undefined);
    list([]);
    play(undefined);
    parts('');
    move(0);
    wait(false);
  }
  useEffect(() => () => disconnect(), [scope]);
  async function call(path: string, pair?: string) {
    if (!configured()) throw Error();
    const res = await fetch(bridge + path, {
      credentials: 'include',
      redirect: 'error',
      method: pair ? 'POST' : 'GET',
      signal: AbortSignal.any([AbortSignal.timeout(30000), controller.current!.signal]),
      headers: pair ? { 'X-Hub-Pair': pair } : { 'X-Hub-Session': session.current },
    });
    if (!res.ok) throw Error();
    return res.json();
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    controller.current = new AbortController();
    wait(true);
    warn('');
    try {
      await action();
    } catch {
      warn(
        'Não foi possível consultar a ponte. Verifique o código, o certificado, a rede e a validade da sessão.',
      );
    } finally {
      wait(false);
    }
  }
  async function getCatalog(kind: Provider, n: number, id = '') {
    const res = await call(
      id ? '/tracks?kind=book&id=' + encodeURIComponent(id) : '/catalog?kind=' + kind + '&page=' + n,
    );
    choose(kind);
    move(n);
    parts(id);
    list(res.items);
    play(undefined);
  }
  const stream = track
    ? bridge +
      '/stream?' +
      new URLSearchParams({
        kind: provider,
        ticket: track.ticket,
        id: book || track.id,
        track: book ? track.id : '',
      })
    : '';
  return (
    <section className="space-y-5">
      <h2>Servidores de mídia</h2>
      <p>
        A reprodução local funciona sem servidor. Para transmitir do seu acervo privado, configure a ponte na
        VPS e pareie esta guia por até seis horas.
      </p>
      <div className="hm-form">
        {(Object.keys(providers) as Provider[]).map((k) => {
          const [name, desc, Icon] = providers[k];
          const state = report?.services.find((s) => s.kind === k)?.state;
          return (
            <div className="hub-panel hm-editor" key={k}>
              <Icon className="text-primary-400" />
              <h3>{name}</h3>
              <p>{desc}</p>
              <button disabled={state !== 'ready' || busy} onClick={() => void run(() => getCatalog(k, 0))}>
                {state === 'ready'
                  ? 'Ver catálogo →'
                  : state === 'failed'
                    ? 'Falha na conexão'
                    : state === 'disabled'
                      ? 'Desativado'
                      : 'Sem conexão'}
              </button>
            </div>
          );
        })}
      </div>
      {!configured() ? (
        <p className="hub-panel p-5">
          Aguardando a VPS. Configure VITE_MEDIA_ORIGIN com a origem HTTPS da ponte no mesmo domínio do Hub e
          publique a configuração.
        </p>
      ) : !session.current ? (
        <form
          className="hm-row hm-editor hub-panel"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const token = code.current!.value.trim();
              code.current!.value = '';
              if (!/^[a-f0-9]{48}$/.test(token)) throw Error();
              session.current = (await call('/pair', token)).session;
              status(await call('/health'));
            });
          }}
        >
          <p>{bridge}</p>
          <label>
            Código de uso único
            <input ref={code} type="password" autoComplete="off" required maxLength={48} />
          </label>
          <button className="hm-action" disabled={busy}>
            Parear dispositivo
          </button>
        </form>
      ) : (
        <div className="hm-row">
          <button disabled={busy} onClick={() => void run(async () => status(await call('/health')))}>
            Atualizar diagnóstico
          </button>
          <button onClick={disconnect}>Desconectar</button>
          {report && (
            <span>
              {bytes(report.available)} livres de {bytes(report.total)}
            </span>
          )}
        </div>
      )}
      {busy && <p role="status">Consultando servidor…</p>}
      {error && <p role="alert">{error}</p>}
      {track && (
        <div className="hm-editor hub-panel">
          <h3>{track.title}</h3>
          {provider === 'film' ? (
            <video controls crossOrigin="use-credentials" className="hm-screen" src={stream} autoPlay />
          ) : (
            <audio controls crossOrigin="use-credentials" src={stream} autoPlay />
          )}
        </div>
      )}
      {report && (
        <div className="space-y-3">
          {entries.map((e) => (
            <button
              key={e.id}
              className="flex items-center gap-3 text-left"
              disabled={busy}
              onClick={() =>
                provider === 'book' && !book ? void run(() => getCatalog(provider, page, e.id)) : play(e)
              }
            >
              <Play size={15} />
              {e.title}
            </button>
          ))}
          <div className="hm-row">
            {(book || page > 0) && (
              <button
                disabled={busy}
                onClick={() => void run(() => getCatalog(provider, book ? page : page - 1))}
              >
                Voltar
              </button>
            )}
            {!book && entries.length === 30 && (
              <button disabled={busy} onClick={() => void run(() => getCatalog(provider, page + 1))}>
                Próxima página
              </button>
            )}
          </div>
        </div>
      )}
      <Link className="text-primary-400" to="/operations?tab=homologation">
        Ensaiar comandos do DaVinci →
      </Link>
    </section>
  );
}

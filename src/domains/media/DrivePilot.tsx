import { media as symplesSites } from "@/shared/mediaOrigins";
import { Cloud, ExternalLink, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { inspectPilot, pilotOrigin } from './pilotConnection';

export default function DrivePilot({ scope }: { scope: string }) {
  const storage = 'hub-media-pilot:2:' + scope;
  const [url, edit] = useState(() => {
    const saved=pilotOrigin(localStorage.getItem(storage)||'')
    return saved&&saved.endsWith('.workers.dev')?saved:symplesSites.play
  });
  const [result, set] = useState<Awaited<ReturnType<typeof inspectPilot>>>();
  const [busy, wait] = useState(false);
  const [message, say] = useState('');
  const origin = pilotOrigin(url);
  const proxy=origin==='https://hubsymples-filmes.vercel.app';
  async function check() {
    wait(true);
    say('Consultando o piloto…');
    set(undefined);
    try {
      const state = await inspectPilot(url);
      localStorage.setItem(storage, origin);
      set(state);
      say('Worker e D1 responderam. Endereço salvo neste navegador.');
    } catch (e) {
      say(
        e instanceof Error && e.name === 'Error'
          ? e.message
          : 'Não foi possível consultar o Worker. Confira o endereço e a conexão.',
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="space-y-4 hub-panel">
      <div className="ma-line">
        <div>
          <small>Hub Media 2.0 · Piloto</small>
          <h2 className="flex items-center gap-2">
            <Cloud size={22} /> Cinema no Google Drive
          </h2>
        </div>
        <a href={symplesSites.play+"/gestao"} target="_blank" rel="noopener noreferrer">Gerenciar Symples Play ↗</a>
        <Link to="/operations?tab=secrets" className="inline-flex gap-2 items-center">
          <ShieldCheck size={17} /> Cofre
        </Link>
      </div>
      <p>
        Teste o DriveFlin sem VPS. Seu acervo principal permanece separado. Só o endereço do servidor fica
        salvo aqui.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void check();
        }}
        className="space-y-3"
      >
        <label className="block">
          Endereço do Worker
          <input
            className="block w-full"
            disabled={busy}
            value={url}
            autoComplete="off"
            onChange={(e) => {
              edit(e.target.value);
              set(undefined);
              say('');
            }}
            placeholder="https://hub-media-pilot.sua-conta.workers.dev"
          />
        </label>
        <div className="ma-row flex-wrap">
          <button className="ma-main" disabled={busy || !url.trim()}>
            Verificar e salvar
          </button>
          {url && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                localStorage.removeItem(storage);
                edit('');
                set(undefined);
                say('Endereço removido deste navegador. O acesso do Google continua ativo até ser revogado.');
              }}
            >
              Esquecer endereço
            </button>
          )}
        </div>
      </form>
      <p role="status">{message}</p>
      <ol className="grid gap-5 lg:grid-cols-3">
        <li>
          <strong>01 · Servidor</strong>
          <p>{result ? 'D1 disponível' : 'Aguardando verificação'}</p>
          <p>Publique o piloto pelo GitHub Actions. Use segredos do ambiente hub-media-pilot.</p>
          <a
            className="text-primary-400"
            target="_blank"
            rel="noopener noreferrer"
            href="https://github.com/josef10000/hubcrm/actions/workflows/driveflin.yml"
          >
            Abrir implantação ↗
          </a>
        </li>
        <li>
          <strong>02 · Google Drive</strong>
          <p>{result?.drive ? 'Credenciais presentes · valide o MP4' : 'Aguardando autorização'}</p>
          <p>Use uma conta dedicada. A autorização permite ler todo o Drive dessa conta.</p>
          {proxy && <p>O acesso temporário mantém o Drive já conectado. A troca de conta usa o endereço OAuth cadastrado no Google.</p>}
          {origin && !proxy && (
            <p>
              Redirecionamento OAuth <code className="block break-all select-all">{origin}/setup/google</code>
            </p>
          )}
          {result && !proxy && (
            <a
              className="text-primary-400"
              href={origin + '/setup/connect'}
              target="_blank"
              rel="noopener noreferrer"
            >
              Autorizar Google ↗
            </a>
          )}
        </li>
        <li>
          <strong>03 · Biblioteca</strong>
          <p>TMDB {result?.tmdb ? 'configurado' : 'opcional'}</p>
          <p>
            Cadastre o ID <code>pilot</code>, um nome e o ID da pasta com um MP4. Verifique antes de
            sincronizar.
          </p>
          {result?.drive && !proxy && (
            <div className="flex flex-wrap gap-3 text-primary-400">
              {[
                ['/setup', 'Bibliotecas'],
                ['/setup/test', 'Validar vídeo'],
                ['/sync', 'Sincronizar'],
              ].map(([path, label]) => (
                <a key={path} target="_blank" rel="noopener noreferrer" href={origin + path}>
                  {label} ↗
                </a>
              ))}
            </div>
          )}
        </li>
      </ol>
      <a
        className="inline-flex gap-2 items-center text-primary-400"
        href="https://github.com/josef10000/hubcrm/blob/main/integrations/driveflin/README.md"
        target="_blank"
        rel="noopener noreferrer"
      >
        Guia de instalação e privacidade <ExternalLink size={14} />
      </a>
    </section>
  );
}

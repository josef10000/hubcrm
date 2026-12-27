import { useState, useEffect, useRef } from 'react';
import { Upload, FolderPlus, Search, Film, RotateCw } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { services, type Kind, type Bridge } from './bridge';
import { bytes, type MediaItem } from './types';
import { catalog, download, fileFor } from './storage';
type Entry = { title: string; id: string; year?: number };
const status: Record<string, string> = {
  queued: 'Na fila',
  receiving: 'Recebendo',
  downloading: 'Baixando',
  processing: 'Analisando',
  indexing: 'Indexando',
  done: 'Concluído',
  failed: 'Falha',
  duplicate: 'Duplicado',
};
function LocalFiles({ base }: { base: string }) {
  const [rows, set] = useState<{ scope: string; item: MediaItem }[]>([]);
  const [notice, tell] = useState('');
  async function recover() {
    try {
      const profiles = JSON.parse(localStorage.getItem('hub-profiles-16:' + base) || '[{"id":"main"}]');
      const dbs = await indexedDB.databases();
      const all = [];
      for (const p of profiles) {
        const scope = base + ':' + p.id;
        if (dbs.some((d) => d.name === 'hub-media-16:' + scope)) {
          for (const item of await catalog(scope)) all.push({ scope, item });
        }
      }
      set(all);
      tell(
        all.length
          ? 'Cópias antigas, inclusive itens da lixeira.'
          : 'Nenhum arquivo encontrado neste navegador.',
      );
    } catch {
      tell('Este navegador não permitiu consultar as cópias locais.');
    }
  }
  return (
    <details className="hub-panel p-5">
      <summary>Recuperar arquivos da versão anterior</summary>
      <p>Consulte o que ficou neste navegador. Nenhum envio automático.</p>
      <button onClick={() => void recover()}>Consultar cópias locais</button>
      <p>{notice}</p>
      {rows.map(({ scope, item }) => (
        <button
          key={scope + item.id}
          onClick={async () => {
            try {
              const blob = await fileFor(scope, item.id);
              if (!blob) throw Error();
              download(blob, item.name);
            } catch {
              tell('Cópia indisponível.');
            }
          }}
        >
          {item.name} · {bytes(item.size)}
        </button>
      ))}
    </details>
  );
}
export function Library({
  b,
  base,
  transfer,
  busy,
}: {
  b: Bridge;
  base: string;
  transfer: (files: File[], kind: Kind) => void;
  busy: boolean;
}) {
  const [kind, pick] = useState<Kind>('film');
  const [page, move] = useState(0);
  const [rows, set] = useState<Entry[]>([]);
  const [note, tell] = useState('');
  const file = useRef<HTMLInputElement>(null),
    dir = useRef<HTMLInputElement>(null);
  useEffect(() => {
    dir.current?.setAttribute('webkitdirectory', '');
  }, []);
  useEffect(() => {
    let live = true;
    set([]);
    tell('');
    if (b.connected) {
      tell('Consultando catálogo…');
      b.call('/catalog?kind=' + kind + '&page=' + page)
        .then((data) => {
          if (live) {
            set(data.items);
            tell(data.items.length ? '' : 'Nenhum título nesta página.');
          }
        })
        .catch(() => {
          if (live) tell('Catálogo indisponível. Verifique o serviço em Infraestrutura.');
        });
    }
    return () => {
      live = false;
    };
  }, [kind, page, b.connected, b.call]);
  return (
    <>
      <section className="hub-panel p-5">
        <h2>Acervo remoto</h2>
        <p>
          Escolha o destino antes de enviar. Mantenha esta guia aberta até terminar a transferência. A VPS
          continua o processamento em segundo plano.
        </p>
        <div className="ma-row">
          <HubSelect
            aria-label="Destino"
            value={kind}
            onChange={(e) => {
              pick(e.target.value as Kind);
              move(0);
            }}
          >
            {Object.entries(services).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </HubSelect>
          {[file, dir].map((ref, i) => (
            <input
              key={i}
              hidden
              type="file"
              multiple
              ref={ref}
              aria-label={i ? 'Pasta local' : 'Arquivos locais'}
              disabled={!b.connected || busy}
              onChange={(e) => {
                transfer(Array.from(e.target.files || []), kind);
                e.target.value = '';
              }}
            />
          ))}
          <button disabled={!b.connected || busy} onClick={() => file.current?.click()}>
            <Upload />
            Enviar arquivos
          </button>
          <button disabled={!b.connected || busy} onClick={() => dir.current?.click()}>
            <FolderPlus />
            Enviar pasta
          </button>
        </div>
        <p>{note}</p>
        {rows.map((e) => (
          <div className="ma-line" key={e.id}>
            {e.title}
          </div>
        ))}
        {b.connected && (
          <div className="ma-row">
            <button disabled={!page} onClick={() => move(page - 1)}>
              Anterior
            </button>
            {page + 1}
            <button disabled={rows.length < 30} onClick={() => move(page + 1)}>
              Próxima
            </button>
          </div>
        )}
      </section>
      <LocalFiles base={base} />
    </>
  );
}
export function Processing({ b, initial }: { b: Bridge; initial: string }) {
  const [q, set] = useState(initial),
    [rows, list] = useState<Entry[]>([]),
    [notice, tell] = useState(''),
    [busy, wait] = useState(false);
  useEffect(() => {
    set(initial);
    list([]);
  }, [initial]);
  useEffect(() => {
    if (!b.connected) list([]);
  }, [b.connected]);
  const [operation, chooseOperation] = useState('transcode');
  const lastJob = useRef({key:'',id:''});
  async function preparePlay() {
    const title=q.trim(), key=JSON.stringify([operation,title]);
    if(!title || busy || !b.connected)return;
    if(lastJob.current.key!==key)lastJob.current={key,id:crypto.randomUUID()};
    wait(true);
    try {
      const result=await b.call('/play/jobs','POST',JSON.stringify({operation,title,id:lastJob.current.id}));
      tell('Enviado para revisão · protocolo '+result.id);
      lastJob.current={key:'',id:''};
    }catch(e){tell(e instanceof Error?e.message:'Serviço indisponível.')}
    finally{wait(false)}
  }
  async function run(path: string) {
    wait(true);
    tell('');
    try {
      const search = path.startsWith('/sources');
      const result = await b.call(path, search ? 'GET' : 'POST');
      if (search) {
        list(result.items);
        if (!result.items.length) tell('Nenhuma correspondência nas fontes configuradas.');
      } else {
        list([]);
        tell('Pedido registrado. Acompanhe a fila abaixo.');
        await b.poll();
      }
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Operação indisponível.');
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="hub-panel p-5">
        <h2>Solicitar filme ao DaVinci</h2>
        <p>
          Pesquise nas fontes cadastradas na VPS. Confira o título e o ano antes de autorizar o download para o
          Jellyfin.
        </p>
        <form
          className="ma-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (b.connected && q.trim() && !busy) void run('/sources?q=' + encodeURIComponent(q.trim()));
          }}
        >
          <input
            className="grow"
            aria-label="Título do filme"
            maxLength={160}
            value={q}
            disabled={busy}
            placeholder="Nome do filme"
            onChange={(e) => {
              set(e.target.value);
              list([]);
            }}
          />
          <button className="ma-main" disabled={!b.connected || !q.trim() || busy}>
            <Search />
            Buscar filme
          </button>
        </form>
        {rows.map((e) => (
          <div className="ma-line" key={e.id}>
            <span>
              {e.title} {e.year}
            </span>
            <button disabled={busy} onClick={() => void run('/acquire?id=' + encodeURIComponent(e.id))}>
              <Film />
              Baixar e catalogar
            </button>
          </div>
        ))}
        <details>
          <summary>Symples Play · processamento opcional</summary>
          <p>Use o título acima. A VPS envia somente o nome e a operação ao serviço configurado. A publicação exige revisão.</p>
          <div className="ma-row">
            <HubSelect aria-label="Operação de mídia" value={operation} onChange={e=>chooseOperation(e.target.value)}>
              <option value="transcode">Preparar versão compatível</option>
              <option value="subtitles">Gerar legendas em português</option>
              <option value="recommendations">Sugerir títulos relacionados</option>
            </HubSelect>
            <button disabled={busy||!b.connected||!q.trim()||q.trim().length>160} onClick={()=>void preparePlay()}>Enviar para revisão</button>
          </div>
        </details>
        <p role="status">{notice}</p>
      </section>
      <section className="hub-panel p-5">
        <div className="ma-line">
          <h2>Fila da VPS</h2>
          <button disabled={!b.connected} onClick={() => void b.poll()}>
            <RotateCw />
            Atualizar
          </button>
        </div>
        {!b.jobs.length && <p>{b.connected ? 'Nenhuma tarefa recebida.' : 'Aguardando conexão.'}</p>}
        {b.jobs.map((j) => (
          <div className="ma-line" key={j.id}>
            <div>
              {j.title}
              <p>
                {j.detail} {j.bytes ? bytes(j.bytes) : ''}
              </p>
            </div>
            <div className="grid gap-1 text-sm">
              <span>{status[j.status] || j.status}</span>
              {['receiving','queued','downloading','processing','indexing','done'].includes(j.status)&&(
                <progress aria-label={'Etapa de '+j.title} max={4} value={j.status==='done'?4:j.status==='indexing'?3:j.status==='processing'?2:j.status==='queued'?0:1}/>
              )}
            </div>
            {j.status === 'failed' && (
              <button disabled={busy} onClick={() => void run('/retry?id=' + encodeURIComponent(j.id))}>
                Tentar novamente
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}

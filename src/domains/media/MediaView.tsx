import DrivePanel from './DrivePanel';
import { SectionNav } from '@/shared/experience/SectionNav';
import { ServiceMap } from './ServiceMap';
import { Library17, Scene17 } from './Library17';
import { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Server,
  HardDrive,
  LibraryBig,
  ListChecks,
  Users,
  ChartNoAxesCombined,
  ArrowUpRight,
  Power,
  RefreshCw,
  ShieldCheck,
  Save,
  Settings2,
} from 'lucide-react';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useBridge, configured, services, type Bridge, type Kind } from './bridge';
import { Processing, Library } from './CollectionAdmin';
import { Monitor } from './Monitor';
import { bytes } from './types';
import { download } from './storage';
import './admin.css';
const tabs = [
  ['', 'Visão geral', LayoutDashboard],
  ['infra', 'Infraestrutura', Server],
  ['storage', 'Armazenamento', HardDrive],
  ['library', 'Acervo', LibraryBig],
  ['processing', 'Processamento', ListChecks],
  ['users', 'Usuários', Users],
  ['insights', 'Inteligência', ChartNoAxesCombined],
] as const;
const defaults = {
  growth: '',
  provider: '',
  host: '',
  capacity: '',
  vps: '',
  box: '',
  transfer: '',
  domain: '',
};
type Plan = typeof defaults;
const labels = {
  growth: 'Expansão prevista (GB por mês)',
  provider: 'Provedor da VPS',
  host: 'Servidor do Storage Box',
  capacity: 'Capacidade contratada (TB)',
  vps: 'VPS por mês (R$)',
  box: 'Storage Box por mês (R$)',
  transfer: 'Outros custos mensais (R$)',
  domain: 'Domínio da ponte HTTPS',
};
function read(key: string): Plan {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') };
  } catch {
    return defaults;
  }
}
const money = (p: Plan) =>
  p.vps || p.box || p.transfer
    ? Number(+p.vps + +p.box + +p.transfer).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—';
const size = (n: number) =>
  n >= 1e12 ? (n / 1e12).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' TB' : bytes(n);
function Logo({ name }: { name: string }) {
  return name === 'Navidrome' ? (
    <img width="25" height="25" alt="" src="/images/media/navidrome.png" />
  ) : (
    <span
      className="ma-brand"
      style={{
        background: (
          { Jellyfin: '#938aff', Audiobookshelf: '#e4a35d', Hetzner: '#f75364' } as Record<string, string>
        )[name],
        maskImage: 'url(/images/media/' + name.toLowerCase() + '.svg)',
      }}
    />
  );
}
export function Disk({ b, plan,drive }: { b?: Bridge; plan: Plan; drive?:{total:number;available:number} }) {
  const h = drive||b?.health;
  const until=(ratio:number)=>h&&h.total>0&&h.available>=0&&h.available<=h.total&&+plan.growth>0?Math.max(0,Math.floor((h.available-h.total*(1-ratio))/(1e9*Number(plan.growth)))):null
  const percent = h && h.total > 0 ? Math.round((1 - h.available / h.total) * 100) : null;
  return (
    <div className="ma-disk">
      <div className="ma-ring">
        <span
          aria-hidden="true"
          style={{ background: 'conic-gradient(var(--ma) ' + (percent || 0) + '%,#8993a525 0)' }}
        />
        <strong>{percent === null ? '—' : percent + '%'}</strong>
      </div>
      <div>
        <div className="ma-row">
          {drive?<HardDrive/>:<Logo name="Hetzner" />}
          <h2>{drive?'Conta Google':'Hetzner Storage Box'}</h2>
        </div>
        <p>
          {h
            ? size(h.available) + ' livres de ' + size(h.total)
            : plan.capacity
              ? plan.capacity + ' TB contratados · uso indisponível'
              : 'Capacidade ainda não consultada'}
        </p>
        {until(1)!==null?<p className={until(.85)!<3?'text-amber-400':''}>Com +{plan.growth} GB/mês · {until(.85)} meses completos até 85% · {until(1)} até esgotar. Estimativa pelo espaço livre informado.</p>:<p>Para prever a ocupação, conecte o armazenamento e informe a expansão mensal.</p>}
      </div>
    </div>
  );
}
function Providers({ b }: { b: Bridge }) {
  return (
    <div className="ma-services">
      {Object.entries(services).map(([key, name], i) => {
        const state = b.health?.services.find((s) => s.kind === key)?.state;
        return (
          <div key={key}>
            <span className="ma-row">
              <Logo name={name} />
              <strong>{name}</strong>
            </span>
            <p>{['Filmes e episódios', 'Músicas e álbuns', 'Livros e podcasts'][i]}</p>
            <span className={'ma-status ' + state}>
              {state === 'ready'
                ? 'Disponível'
                : state === 'failed'
                  ? 'Falha de conexão'
                  : state === 'disabled'
                    ? 'Sem credencial'
                    : 'Sem leitura'}
            </span>
          </div>
        );
      })}
    </div>
  );
}
function Setup({ b, plan, save }: { b: Bridge; plan: Plan; save: (p: Plan) => void }) {
  const [draft, edit] = useState(plan);
  const [notice, tell] = useState('');
  const [busy, wait] = useState(false);
  const pin = useRef<HTMLInputElement>(null);
  return (
    <>
      <section className="hub-panel p-5">
        <div className="ma-row">
          <ShieldCheck />
          <h2>Pareamento seguro</h2>
        </div>
        {b.connected ? (
          <p>Esta guia está conectada à VPS.</p>
        ) : configured() ? (
          <form
            className="ma-row"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              const value = pin.current!.value;
              pin.current!.value = '';
              await b.pair(value);
              wait(false);
            }}
          >
            <input
              type="password"
              required
              autoComplete="off"
              ref={pin}
              aria-label="Código de pareamento"
              placeholder="Código de uso único"
            />
            <button disabled={busy} className="ma-main">
              Parear VPS
            </button>
          </form>
        ) : (
          <p>
            Instale a ponte na VPS e configure VITE_MEDIA_ORIGIN na publicação do Hub para habilitar o
            pareamento.
          </p>
        )}
        <Providers b={b} />
        {b.connected && (
          <div className="ma-services">
            <div>
              <strong>Certificado da ponte</strong>
              <p>{b.health?.diagnostics?.host || 'Domínio não informado'}</p>
              <p>
                {b.health?.diagnostics?.expiry
                  ? (b.health.diagnostics.valid ? 'Válido até ' : 'Verifique o certificado · ') +
                    new Date(b.health.diagnostics.expiry).toLocaleDateString('pt-BR')
                  : 'Sem certificado para análise'}
              </p>
            </div>
            <div>
              <strong>Backup verificado</strong>
              <p>
                {b.health?.diagnostics?.backup
                  ? new Date(b.health.diagnostics.backup).toLocaleString('pt-BR')
                  : 'Sem registro de verificação'}
              </p>
            </div>
            <div>
              <strong>Importações no mês (UTC)</strong>
              <p>
                {b.health?.month
                  ? b.health.month.files + ' arquivos · ' + size(b.health.month.volume)
                  : 'Sem leitura'}
              </p>
            </div>
          </div>
        )}
      </section>
      <form
        className="hub-panel p-5"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            save(draft);
            tell('Plano salvo neste navegador.');
          } catch {
            tell('Não foi possível salvar neste navegador.');
          }
        }}
      >
        <h2>Plano de infraestrutura</h2>
        <p>
          Use os valores contratados para estimar o custo mensal. Os dados ficam neste navegador. Credenciais e
          certificados ficam na VPS.
        </p>
        <div className="ma-fields">
          {(Object.keys(labels) as (keyof Plan)[]).map((k) => {
            const numeric = ['growth', 'capacity', 'vps', 'box', 'transfer'].includes(k);
            return (
              <label key={k}>
                {labels[k]}
                <input
                  type={numeric ? 'number' : 'text'}
                  min="0"
                  maxLength={160}
                  step="0.01"
                  pattern={
                    k === 'host'
                      ? '[a-zA-Z0-9.\\-]+\\.your-storagebox\\.de'
                      : k === 'domain'
                        ? '[a-zA-Z0-9.\\-]+'
                        : undefined
                  }
                  placeholder={
                    k === 'provider'
                      ? 'A definir'
                      : k === 'host'
                        ? 'u123456.your-storagebox.de'
                        : k === 'domain'
                          ? 'media.exemplo.com.br'
                          : '0,00'
                  }
                  value={draft[k]}
                  onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                />
              </label>
            );
          })}
        </div>
        <div className="ma-row">
          <button className="ma-main">
            <Save />
            Salvar plano
          </button>
          <strong>{money(draft)} / mês</strong>
          <span role="status">{notice}</span>
        </div>
      </form>
    </>
  );
}
export default function MediaView() {
  const { uid, orgId, isOwner } = useOrgQueryScope();
  const hidden = useHubPrivacy();
  if (hidden || !isOwner || !uid || !orgId)
    return (
      <div className="hub-panel m-6 p-6">
        {hidden ? 'Mídia · ****' : 'Administração exclusiva do proprietário.'}
      </div>
    );
  const base = JSON.stringify([uid, orgId]);
  return <Admin key={base} base={base} />;
}
function Admin({ base }: { base: string }) {
  const key = 'media-plan-2:' + base;
  const [plan, set] = useState(() => read(key));
  const [progress, update] = useState('');
  const [busy, wait] = useState(false);
  const b = useBridge();
  const { pathname, state } = useLocation(),
    navigate = useNavigate();
  const slug = pathname.split('/')[2] || '';
  const tab =
    (
      { music: 'library', cinema: 'library', files: 'library', servers: 'infra', profiles: 'users' } as Record<
        string,
        string
      >
    )[slug] ||
    tabs.find((t) => t[0] === slug)?.[0] ||
    '';
  const go = (t: string) => navigate(t ? '/media/' + t : '/media', (slug==='vps'||slug==='music'||slug==='servers'||state?.provider==='vps')?{state:{provider:'vps'}}:{});
  const m = b.metrics;
  async function transfer(files: File[], kind: Kind) {
    if (!files.length || busy) return;
    wait(true);
    let sent = 0,
      failed = 0;
    for (const file of files) {
      update('Enviando ' + (sent + failed + 1) + ' de ' + files.length + ' · ' + file.name);
      const folder = file.webkitRelativePath.split('/').slice(0, -1).join('/');
      try {
        await b.call('/upload?' + new URLSearchParams({ kind, folder, name: file.name }), 'POST', file);
        sent++;
      } catch (e) {
        failed++;
        if (e instanceof Error && e.message === 'Sessão expirada.') break;
      }
    }
    update(sent + ' recebido(s) pela VPS · ' + (files.length - sent) + ' pendente(s). Confira Processamento.');
    wait(false);
    void b.poll();
  }
  if(state?.provider!=='vps'&&slug!=='vps'&&slug!=='music'&&slug!=='servers')return <DrivePanel tab={tab} go={go} disk={(h)=><Disk plan={plan} drive={h}/>}/>;
  return (
    <div className="ma">
      <button onClick={()=>navigate('/media')}>← Google Drive e Symples Play</button>
      <header className="ma-line">
        <div>
          <small>ADMINISTRAÇÃO DE MÍDIA</small>
          <h1>Mídia</h1>
        </div>
        <div className="ma-row">
          <span className={'ma-status ' + (b.connected ? 'ready' : '')}>
            {b.connected ? 'VPS conectada' : 'VPS desconectada'}
          </span>
          {b.connected ? (
            <>
              <button aria-label="Atualizar dados" onClick={() => void b.poll()}>
                <RefreshCw />
                {b.updated}
              </button>
              <button disabled={busy} onClick={b.disconnect}>
                <Power />
                Encerrar
              </button>
            </>
          ) : (
            tab !== 'infra' && (
              <button onClick={() => go('infra')}>
                <Settings2 />
                Configurar
              </button>
            )
          )}
        </div>
      </header>
      <SectionNav
        name="Mídia"
        value={tab}
        onChange={go}
        items={tabs.map(([id, label, icon], i) => ({
          id,
          label,
          icon,
          group: [
            'Monitoramento',
            'Infraestrutura',
            'Infraestrutura',
            'Biblioteca',
            'Biblioteca',
            'Administração',
            'Monitoramento',
          ][i],
        }))}
      />

      <div hidden={tab !== 'infra' && !(tab === '' && b.connected)}>
        <ServiceMap connected={b.connected} health={b.health} go={go} />
      </div>
      {b.error && <p role="alert">{b.error}</p>}
      {progress && <p role="status">{progress}</p>}
      {tab === '' && (
        <>
          <section className="ma-hero hub-panel">
            <div>
              <small>INFRAESTRUTURA</small>
              <h2>{b.connected ? 'Operação do acervo' : plan.provider || 'Prepare sua VPS'}</h2>
              <p>
                {b.connected
                  ? 'Métricas da ponte e sessões do Jellyfin.'
                  : 'A VPS processa o acervo e distribui a mídia. O Storage Box guarda os arquivos.'}
              </p>
              <button className="ma-main" onClick={() => go('infra')}>
                {b.connected ? 'Ver infraestrutura' : 'Configurar infraestrutura'}
                <ArrowUpRight />
              </button>
            </div>
            <Disk b={b} plan={plan} />
          </section>
          {b.connected ? (
            <div className="ma-metrics">
              {[
                ['CPU', m?.cpu == null ? '—' : m.cpu + '%'],
                ['Memória', m?.ram == null ? '—' : m.ram + '%'],
                ['Sessões', m?.sessions ?? '—'],
                ['Reproduções', m?.playing ?? '—'],
                ['Custo mensal previsto', money(plan)],
              ].map(([label, v]) => (
                <div key={label}>
                  <p>{label}</p>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          ) : (
            <Preparation plan={plan} go={go} />
          )}
          <section className="hub-panel p-5">
            <div className="ma-line">
              <h2>{b.connected ? 'Serviços de mídia' : 'Serviços planejados'}</h2>
              <button onClick={() => go('processing')}>
                Fila de processamento <ArrowUpRight />
              </button>
            </div>
            <Providers b={b} />
          </section>
        </>
      )}
      {tab === 'infra' && (
        <Setup
          b={b}
          plan={plan}
          save={(v) => {
            localStorage.setItem(key, JSON.stringify(v));
            set(v);
          }}
        />
      )}
      {b.connected && tab === '' && <Scene17 {...b} />}
      {tab === 'storage' && <Library17 key={String(b.connected)} {...b} />}
      {tab === 'storage' && (
        <section className="hub-panel p-5">
          <Disk b={b} plan={plan} />
          <p>{plan.host || 'Servidor a definir em Infraestrutura'} · Montagem na VPS via SMB 3</p>
          {['video', 'audio', 'books', 'podcasts'].map((f, i) => (
            <div key={f} className="ma-line">
              <strong>{['Cinema', 'Música', 'Audiolivros', 'Podcasts'][i]}</strong>
              <code>/library/{f}</code>
            </div>
          ))}
          <p>
            Modelo sem senhas para montar o Storage Box e publicar a ponte na VPS. Revise o usuário, domínio e
            caminhos antes da instalação.
          </p>
          <button
            disabled={!plan.host || !plan.domain}
            onClick={() =>
              download(
                new Blob([
                  'HUB_ORIGIN=' +
                    location.origin +
                    '\nMEDIA_PATH=/srv/hub-media\nMEDIA_STATE=/var/lib/hub-media\n# No build do Hub\nVITE_MEDIA_ORIGIN=https://' +
                    plan.domain +
                    '\n# /etc/fstab\n# //' +
                    plan.host +
                    '/backup /srv/hub-media cifs credentials=/etc/hub-storage,vers=3.0,seal,_netdev,uid=1000,gid=1000,file_mode=0640,dir_mode=0750 0 0\n',
                ]),
                'hub-media.env.example',
              )
            }
          >
            Exportar configuração
          </button>
        </section>
      )}
      {tab === 'library' && <Library b={b} base={base} busy={busy} transfer={(f, k) => void transfer(f, k)} />}
      {tab === 'processing' && (
        <Processing b={b} initial={typeof state?.movieTitle === 'string' ? state.movieTitle : ''} />
      )}
      {(tab === 'users' || tab === 'insights' || tab === 'infra') && (
        <Monitor tab={tab} connected={b.connected} call={b.call} />
      )}
    </div>
  );
}

function Preparation({ plan, go }: { plan: Plan; go: (slug: string) => void }) {
  const steps = [
    ['Escolher a VPS', !!plan.provider.trim()],
    ['Reservar espaço na Hetzner', !!plan.host && +plan.capacity > 0],
    ['Definir domínio HTTPS', !!plan.domain],
    ['Habilitar a ponte', configured()],
  ] as const;
  const months =
    +plan.growth > 0 && +plan.capacity > 0 ? Math.floor((+plan.capacity * 1000) / +plan.growth) : null;
  return (
    <section className="hub-panel grid gap-6 p-5 md:grid-cols-2">
      <div>
        <h2>
          Plano de ativação · {steps.filter(([, ok]) => ok).length}/{steps.length}
        </h2>
        <p>Dados do plano local. A conexão será confirmada no pareamento.</p>
        {steps.map(([label, ok], i) => (
          <button key={label} className="mt-2 w-full !justify-start text-left" onClick={() => go('infra')}>
            <span className={ok ? 'text-emerald-400' : 'text-text-muted'}>{ok ? '✓' : i + 1}</span>
            {label} <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
      <div className="space-y-3">
        <h2>Orçamento mensal</h2>
        <strong className="text-2xl">{money(plan)}</strong>
        <p>
          {months === null
            ? 'Preencha a capacidade e a expansão mensal para estimar a duração do espaço.'
            : months + ' meses completos a partir do volume vazio, sem exclusões.'}
        </p>
        <button onClick={() => go('infra')}>Ajustar previsão <ArrowUpRight size={15}/></button>
        <button onClick={() => go('processing')}>Pedidos ao DaVinci <ArrowUpRight size={15}/></button>
      </div>
    </section>
  );
}

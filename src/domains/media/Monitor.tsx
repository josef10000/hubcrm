import { metricMotion } from '@shared/motion/hubMotion';
import { createPortal } from 'react-dom';
import ConfirmationModal from '@/shared/components/ConfirmationModal';
import { useState, useRef, useEffect } from 'react';
import { Activity, MonitorPlay, Radio, Users, RefreshCw, HardDrive, Disc3 } from 'lucide-react';
import { HubSelect } from '@/shared/components/HubSelect';
import { bytes } from './types';

type Props = {
  tab: 'users' | 'insights' | 'infra';
  connected: boolean;
  call: (path: string, method?: string, body?: string) => Promise<unknown>;
};
type Person = {
  id: string;
  name: string;
  protected: boolean;
  disabled: boolean;
  last: string;
  rating: number | null;
};
type UsersData = {
  configured: boolean;
  users: Person[] | null;
  live: { name: string; device: string; playing: boolean }[] | null;
  devices: { id: string; user: string; name: string; client: string; last: string }[] | null;
  options: { name: string; value: number }[] | null;
};
type Stats = {
  rx: number | null;
  tx: number | null;
  uptime: number;
  transcoding: number | null;
  playing: number | null;
};
type List = { count: number; items: { title: string; count: number }[] } | null;
type Insights = {
  popular: List;
  unfinished: List;
  unplayed: List;
  albums: string[] | null;
  days: number | null;
  samples: number;
};
const panel = 'hub-panel p-5 min-w-0 space-y-3 text-sm';
const title = 'flex gap-2 items-center font-semibold text-base';
const action =
  'rounded-xl px-3 py-2 text-sm font-semibold bg-white/5 hover:bg-white/10 focus-visible:outline disabled:opacity-50';
const date = (value: string) => (value ? new Date(value).toLocaleString('pt-BR') : 'Sem registro');
const grid = 'grid gap-4 md:grid-cols-2';
function Capacity({ data }: { data: Stats }) {
  return (
    <section className={panel}>
      <h3 className={title}>
        <Radio size={18} />
        Telemetria da ponte
      </h3>
      <div ref={metricMotion} className="hub-metric-grid grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ['Entrada', data.rx === null ? '—' : bytes(data.rx) + '/s'],
          ['Saída', data.tx === null ? '—' : bytes(data.tx) + '/s'],
          ['Reproduções', data.playing ?? '—'],
          ['Transcodificações', data.transcoding ?? '—'],
        ].map(([key, value]) => (
          <div className="hub-metric-tile" key={key}>
            <span data-hub-metric-label className="opacity-70">
              {key}
            </span>
            <p data-hub-metric-value className="text-lg font-semibold tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>
      <p className="opacity-70">
        Sistema ativo há {Math.floor(data.uptime / 3600)} h. O tráfego considera apenas a ponte. Reproduções e
        conversões em curso dependem do Jellyfin.
      </p>
    </section>
  );
}
function Analysis({ data }: { data: Insights }) {
  const sections: [string, List][] = [
    ['Mais assistidos', data.popular],
    ['Em andamento', data.unfinished],
    ['Ainda não vistos', data.unplayed],
  ];
  return (
    <>
      <section className={panel}>
        <h3 className={title}>
          <HardDrive size={18} />
          Autonomia do armazenamento
        </h3>
        <p>
          {data.days === null
            ? 'A projeção exige pelo menos três dias de crescimento líquido com capacidade constante.'
            : 'Estimativa de ' + data.days + ' dias até esgotar o espaço, mantendo o ritmo observado.'}
        </p>
        <small className="opacity-70">{data.samples} medições diárias · até 31 dias</small>
      </section>
      <p className="text-sm opacity-70">
        Dados das contas de leitura do Jellyfin e do Navidrome. Até seis destaques por lista.
      </p>
      <div className={grid}>
        {sections.map(([name, group]) => (
          <section key={name} className={panel}>
            <h3 className={title}>
              <MonitorPlay size={18} />
              {name} <span className="ml-auto tabular-nums">{group?.count ?? '—'}</span>
            </h3>
            {group
              ? group.items.length
                ? group.items.map((row, i) => (
                    <p key={i} className="flex gap-3 justify-between">
                      <span className="truncate" title={row.title}>
                        {row.title}
                      </span>
                      {group === data.popular && <b>{row.count}×</b>}
                    </p>
                  ))
                : 'Nenhum título nesta lista.'
              : 'Jellyfin indisponível.'}
          </section>
        ))}
        <section className={panel}>
          <h3 className={title}>
            <Disc3 size={18} />
            Álbuns mais ouvidos
          </h3>
          {data.albums
            ? data.albums.length
              ? data.albums.map((album, i) => (
                  <p key={i} className="truncate" title={album}>
                    {album}
                  </p>
                ))
              : 'Sem histórico musical.'
            : 'Navidrome indisponível.'}
        </section>
      </div>
    </>
  );
}
function Accounts({ data, submit, busy }: { data: UsersData; submit: (value: object) => void; busy: boolean }) {
  const [proposal, propose] = useState<{ message: string; body: object }>();
  useEffect(() => {
    if (!proposal) return;
    const cancel = (e: KeyboardEvent) => {
      if (e.key === 'Escape') propose(undefined);
    };
    document.addEventListener('keydown', cancel);
    return () => document.removeEventListener('keydown', cancel);
  }, [proposal]);
  if (!data.configured)
    return (
      <p className={panel}>
        Configure a credencial administrativa do Jellyfin na VPS para consultar perfis, dispositivos e acessos.
      </p>
    );
  if (!data.users)
    return (
      <p className={panel}>
        O Jellyfin não retornou os perfis. Verifique a permissão da credencial administrativa.
      </p>
    );
  return (
    <>
      {proposal &&
        createPortal(
          <ConfirmationModal
            isOpen
            title="Confirmar alteração no Jellyfin"
            message={proposal.message}
            onClose={() => propose(undefined)}
            onConfirm={() => {
              submit(proposal.body);
              propose(undefined);
            }}
          />,
          document.body,
        )}
      <section className={panel}>
        <h3 className={title}>
          <Activity size={18} />
          Sessões nos últimos três minutos
        </h3>
        {!data.live
          ? 'Consulta indisponível.'
          : !data.live.length
            ? 'Nenhuma sessão recente.'
            : data.live.map((s, i) => (
                <p key={i}>
                  {s.name} · {s.device} · {s.playing ? 'Reproduzindo' : 'Sem reprodução'}
                </p>
              ))}
      </section>
      <details className={panel}>
        <summary className="cursor-pointer font-semibold">Criar conta no Jellyfin</summary>
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const input = new FormData(form);
            submit({ action: 'create', name: input.get('name'), password: input.get('password') });
            form.reset();
          }}
        >
          <input
            required
            className="min-w-0 rounded-xl bg-white/5 px-3 py-2"
            aria-label="Nome de usuário"
            placeholder="Nome de usuário"
            name="name"
            maxLength={48}
            autoComplete="off"
          />
          <input
            required
            className="min-w-0 rounded-xl bg-white/5 px-3 py-2"
            type="password"
            autoComplete="new-password"
            name="password"
            minLength={12}
            maxLength={128}
            aria-label="Senha"
            placeholder="Senha · 12 caracteres ou mais"
          />
          <button className={action} disabled={busy}>
            Criar conta
          </button>
        </form>
      </details>
      <p className="text-sm opacity-70">
        O limite parental se aplica aos títulos classificados. Revise o conteúdo sem classificação no Jellyfin.
        Contas administrativas e de leitura são protegidas.
      </p>
      <div className={grid}>
        {data.users.map((u) => (
          <section key={u.id} className={panel}>
            <h3 className={title}>
              <Users size={18} />
              <span className="truncate">{u.name}</span>
              <small className="ml-auto">
                {u.protected ? 'Protegida' : u.disabled ? 'Bloqueada' : 'Ativa'}
              </small>
            </h3>
            <p className="opacity-70">Último login · {date(u.last)}</p>
            {!u.protected && (
              <div className="flex flex-wrap items-center gap-2">
                {data.options?.length ? (
                  <HubSelect
                    aria-label={'Limite parental de ' + u.name}
                    value={String(u.rating ?? '')}
                    disabled={busy}
                    onChange={(e) => {
                      const v = e.target.value;
                      propose({
                        message: 'Aplicar o novo limite parental para ' + u.name + '?',
                        body: { action: 'rating', id: u.id, value: v === '' ? null : Number(v) },
                      });
                    }}
                  >
                    <option value="">Sem limite de classificação</option>
                    {u.rating !== null && !data.options.some((o) => o.value === u.rating) && (
                      <option value={u.rating} disabled>
                        Limite atual · {u.rating}
                      </option>
                    )}
                    {data.options
                      .filter((r, i, a) => a.findIndex((o) => o.value === r.value) === i)
                      .map((r) => (
                        <option key={r.value} value={r.value}>
                          Até {r.name}
                        </option>
                      ))}
                  </HubSelect>
                ) : (
                  <span>Classificações indisponíveis</span>
                )}
                <button
                  disabled={busy}
                  className={action}
                  onClick={() => {
                    propose({
                      message: (u.disabled ? 'Liberar' : 'Bloquear') + ' o acesso de ' + u.name + '?',
                      body: { action: 'disable', id: u.id, disabled: !u.disabled },
                    });
                  }}
                >
                  {u.disabled ? 'Liberar acesso' : 'Bloquear acesso'}
                </button>
              </div>
            )}
            {!data.devices
              ? 'Consulta de dispositivos indisponível.'
              : data.devices
                  .filter((d) => d.user === u.id)
                  .map((d) => (
                    <div key={d.id} className="flex items-center justify-between flex-wrap gap-2">
                      <p>
                        {d.name} · {d.client}
                        <small className="block opacity-70">{date(d.last)}</small>
                      </p>
                      {!u.protected && (
                        <button
                          disabled={busy}
                          className={action}
                          onClick={() => {
                            propose({
                              message: 'Revogar o acesso de todas as contas no dispositivo ' + d.name + '?',
                              body: { action: 'revoke', device: d.id, id: u.id },
                            });
                          }}
                        >
                          Revogar dispositivo
                        </button>
                      )}
                    </div>
                  ))}
          </section>
        ))}
      </div>
    </>
  );
}
export function Monitor(props: Props) {
  if (!props.connected)
    return (
      <p className={panel}>
        Conecte a ponte da VPS para consultar{' '}
        {props.tab === 'users'
          ? 'as contas do Jellyfin'
          : props.tab === 'infra'
            ? 'a telemetria'
            : 'as tendências do acervo'}
        .
      </p>
    );
  return <Connected key={props.tab} {...props} />;
}
function Connected({ tab, call }: Props) {
  const request = useRef(call);
  useEffect(() => {
    request.current = call;
  }, [call]);
  const [count, refresh] = useState(0);
  const [busy, wait] = useState(false);
  const [data, set] = useState<unknown>();
  const [note, tell] = useState('');
  useEffect(() => {
    let active = true;
    request
      .current('/monitor' + (tab === 'infra' ? '' : '/' + tab))
      .then((value) => {
        if (active) set(value);
      })
      .catch(() => {
        if (active) {
          set(undefined);
          tell('Consulta indisponível. Verifique a ponte e tente novamente.');
        }
      });
    return () => {
      active = false;
    };
  }, [tab, count]);
  async function submit(value: object) {
    if (busy) return;
    wait(true);
    tell('');
    try {
      await call('/monitor/user', 'POST', JSON.stringify(value));
      tell('Alteração enviada ao Jellyfin.');
      refresh((n) => n + 1);
    } catch {
      tell('O Jellyfin não confirmou a alteração. Confira os dados e atualize a lista.');
    } finally {
      wait(false);
    }
  }
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3">
        <p role="status" className="text-sm">
          {note || (!data ? 'Consultando a VPS…' : '')}
        </p>
        <button
          className={action + ' flex gap-2 items-center'}
          disabled={busy}
          onClick={() => {
            tell('');
            set(undefined);
            refresh((n) => n + 1);
          }}
        >
          <RefreshCw size={14} />
          Atualizar
        </button>
      </div>
      {!!data &&
        (tab === 'infra' ? (
          <Capacity data={data as Stats} />
        ) : tab === 'users' ? (
          <Accounts data={data as UsersData} submit={submit} busy={busy} />
        ) : (
          <Analysis data={data as Insights} />
        ))}
    </div>
  );
}

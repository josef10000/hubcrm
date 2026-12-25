import { useEffect, useState, useRef } from 'react';
import {
  Cloud,
  ShieldCheck,
  Database,
  Sun,
  Mail,
  Youtube,
  Wallet,
  ChartLine,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { vaultRequest } from './vaultRequest';
import { Button } from '@shared/design-system';
import { Modal, Field } from '../components/OperationsElements';
import { services181, type Overview181, type Row181, type Service181 } from '@/shared/operations/migration181';
import { dateTime } from './helpers';
const labels = {
  activate: 'Ativar no Hub',
  finish: 'Desligar reserva',
  pause: 'Pausar serviço',
  resume: 'Retomar serviço',
  rollback: 'Voltar à Vercel',
  rotate: 'Trocar chave',
  import: 'Preparar cópia',
  verify: 'Testar acesso',
};
const icons = {
  asaas: Wallet,
  brapi: ChartLine,
  r2: Cloud,
  d1: Database,
  hubcrm: Sun,
  resend: Mail,
  youtube: Youtube,
};
type Act = keyof typeof labels;
const source = { environment: 'Vercel', dual: 'Hub + reserva', vault: 'Hub Secrets' };
function warnings(r: Row181) {
  const days = Math.ceil((r.expires - Date.now()) / 86400000);
  if (r.blocked) return 'Pausado';
  if (r.expires && days <= 30)
    return days <= 0
      ? 'Expirada'
      : days <= 1
        ? 'Vence em até 24h'
        : days <= 7
          ? 'Vence nesta semana'
          : days <= 15
            ? 'Vence em até 15 dias'
            : 'Vence em até 30 dias';
  if (r.fallback && r.mode === 'dual') return 'Reserva utilizada';
  if (r.tested && !r.valid) return 'Teste inconclusivo';
  if (r.candidate) return r.valid ? 'Pronta para ativar' : 'Validar cópia';
  if (
    (r.lastUse && Date.now() - r.lastUse > 2592e6) ||
    (!r.lastUse && r.created && Date.now() - r.created > 2592e6)
  )
    return 'Sem uso há 30 dias';
  return r.active ? 'Em uso' : r.present ? 'Origem atual' : 'Sem configuração';
}
export function Infrastructure({ orgId, proof, locked }: { orgId: string; proof: string; locked: boolean }) {
  const [data, set] = useState<Overview181>();
  const [busy, wait] = useState(false);
  const [notice, say] = useState('');
  const [dialog, show] = useState<{ r: Row181; a: Act }>();
  const pending = useRef<AbortController | null>(null);
  async function run(action: Act | 'inventory' | 'initial', r?: Row181, fields?: FormData) {
    pending.current?.abort();
    const ctrl = new AbortController();
    pending.current = ctrl;
    wait(true);
    say('');
    try {
      const response = await vaultRequest(
        'infrastructure',
        {
          orgId,
          action,
          id: r?.id,
          version: r?.version,
          value: fields?.get('value'),
          second: fields?.get('second'),
          expires: fields?.get('expires') ? Date.parse(String(fields.get('expires'))) : 0,
        },
        proof,
        ctrl.signal,
      );
      const json = await response.json();
      if (ctrl.signal.aborted) return;
      if (!response.ok || !Array.isArray(json.rows)) {
        say(
          response.status === 409
            ? json.error
            : 'Não foi possível atualizar. Reabra o cofre e tente novamente.',
        );
        return;
      }
      set(json);
      show(undefined);
      if (action === 'verify')
        say(
          json.rows.find((row: Row181) => row.id === r?.id)?.valid
            ? 'A consulta de leitura foi aprovada.'
            : 'Teste inconclusivo. Confira o escopo da chave e a disponibilidade do provedor. A origem foi preservada.',
        );
      else if (action !== 'inventory') say('Configuração salva. As variáveis da Vercel foram preservadas.');
    } catch {
      if (!ctrl.signal.aborted) say('Não foi possível consultar a infraestrutura.');
    } finally {
      if (!ctrl.signal.aborted) wait(false);
    }
  }
  useEffect(() => {
    if (!locked) void run('inventory');
    return () => pending.current?.abort();
  }, [locked, orgId, proof]);
  if (locked) return <p>Desbloqueie o cofre para consultar a infraestrutura.</p>;
  const count = data?.rows.filter((r) => r.active).length || 0;
  const rows = data?.rows || [];
  const feedback = <p role="status">{busy ? 'Consultando…' : notice}</p>;
  return (
    <section className="hs-infra">
      <div className="hs-row">
        <h3 className="hs-grow">Migração dos serviços</h3>
        <Button disabled={busy} variant="ghost" onClick={() => run('inventory')}>
          <RefreshCw size={15} /> Atualizar
        </Button>
      </div>
      <p>
        A primeira rotina diária testa e migra cópias idênticas aprovadas. Clima e D1 precisam de revisão
        individual.
      </p>
      {!!rows.length && (
        <>
          <small>
            {count} de {rows.length} no Hub · {rows.filter((r) => r.candidate).length} em preparação
          </small>
          <progress aria-label="Progresso da migração" value={count} max={rows.length} />
        </>
      )}
      {rows.some((r) => r.candidate && r.version === 1 && !['d1', 'hubcrm'].includes(r.id)) && (
        <Button variant="outline" disabled={busy} onClick={() => run('initial')}>
          Testar e migrar cópias elegíveis agora
        </Button>
      )}
      {!dialog && feedback}
      {rows.map((r) => {
        const s = services181[r.id],
          Icon = icons[r.id];
        const button = (a: Act) => (
          <Button
            type="button"
            disabled={busy}
            variant={a === 'activate' || a === 'verify' ? 'primary' : 'outline'}
            onClick={() => (a === 'verify' ? run(a, r) : show({ r, a }))}
          >
            {labels[a]}
          </Button>
        );
        return (
          <details key={r.id} className="hs-line">
            <summary>
              <Icon size={19} />
              <strong>{s.label}</strong>
              <small>{source[r.mode]}</small>
              <span>{warnings(r)}</span>
              <ChevronRight size={16} />
            </summary>
            <p>{s.keys.join(r.id === 'r2' ? ' + ' : ' ou ')}</p>
            <p>
              <strong>Se pausar</strong> · {s.impact.join(' · ')} ficarão sem esta integração.
            </p>
            <small>
              {r.uses} solicitações da chave · Último uso {dateTime(r.lastUse)} {r.source && '· ' + r.source}
            </small>
            {r.active && (
              <p>
                {r.matches
                  ? "A chave ativa coincide com a variável de ambiente. A verificação de leitura testa o acesso ao serviço."
                  : "Sem variável de ambiente idêntica à chave ativa. O retorno automático para esse valor está indisponível."}
              </p>
            )}
            {r.id === 'd1' && !r.active && (
              <p>Por segurança, cadastre um token novo em Trocar chave antes de migrar o D1.</p>
            )}
            {r.id === 'hubcrm' && !r.active && (
              <p>A chave antiga era enviada ao navegador. Prefira uma nova chave do OpenWeather.</p>
            )}
            {r.tested > 0 && (
              <p>
                {r.candidate ? 'Candidata' : 'Chave ativa'} ·{' '}
                {r.valid ? 'Leitura aprovada' : 'Leitura não confirmada'} · {dateTime(r.tested)}
              </p>
            )}
            {r.expires > 0 && <p>Validade atual · {dateTime(r.expires)}</p>}
            {r.nextExpires > 0 && <p>Validade da candidata · {dateTime(r.nextExpires)}</p>}
            <div className="hs-row">
              {r.blocked ? (
                button('resume')
              ) : (
                <>
                  {(r.candidate || r.active) && button('verify')}
                  {r.candidate && r.valid && button('activate')}
                  {r.mode === 'dual' && !r.candidate && r.valid && button('finish')}
                  {r.present && !['d1', 'hubcrm'].includes(r.id) && !r.active && button('import')}
                  {button('rotate')}
                  {r.matches && r.active && button('rollback')}
                  {(r.present || r.active) && button('pause')}
                </>
              )}
            </div>
          </details>
        );
      })}
      {data && (
        <>
          <details className="hs-line">
            <summary>
              <ShieldCheck size={18} /> Outras variáveis
            </summary>
            {(
              [
                ['protected', 'Inicialização, autenticação e webhooks'],
                ['config', 'Identificadores e endereços'],
                ['publicNames', 'Configuração pública do navegador'],
                ['unused', 'Sem uso confirmado no código'],
              ] as const
            ).map(([k, title]) => (
              <p key={k}>
                <strong>{title}</strong>
                <br />
                {data[k].join(' · ') || 'Nenhuma'}
              </p>
            ))}
          </details>
          <details className="hs-line">
            <summary>Histórico de migração</summary>
            {data.history.map((h, i) => (
              <p key={i}>
                {services181[h.id as Service181]?.label} · {h.action} · {dateTime(h.at)}
              </p>
            ))}
          </details>
        </>
      )}
      {dialog && (
        <Modal
          title={labels[dialog.a] + ' · ' + services181[dialog.r.id].label}
          onClose={() => {
            show(undefined);
            say('');
          }}
          busy={busy}
        >
          <form
            className="hs-modal"
            onSubmit={(e) => {
              e.preventDefault();
              const fields = new FormData(e.currentTarget);
              e.currentTarget.reset();
              void run(dialog.a, dialog.r, fields);
            }}
          >
            <p>Serviços afetados · {services181[dialog.r.id].impact.join(' · ')}</p>
            {dialog.a === 'rotate' ? (
              <>
                <p>
                  A nova chave substitui apenas a candidata. Depois de testar e ativar, revogue a antiga no
                  provedor.
                </p>
                <Field label={dialog.r.id === 'r2' ? 'ID de acesso' : 'Nova chave'}>
                  <input
                    autoComplete="new-password"
                    type="password"
                    name="value"
                    required
                    minLength={8}
                    maxLength={16000}
                  />
                </Field>
                {dialog.r.id === 'r2' && (
                  <Field label="Segredo do R2">
                    <input autoComplete="new-password" type="password" name="second" required minLength={8} />
                  </Field>
                )}
                <Field label="Vencimento opcional">
                  <input type="datetime-local" name="expires" />
                </Field>
              </>
            ) : (
              <p>
                {
                  {
                    activate:
                      'O Hub passa a atender novas chamadas. A reserva só funciona com uma cópia idêntica. Uma chave diferente substitui a anterior sem retorno automático.',
                    pause: 'Todas as novas chamadas deste serviço serão bloqueadas, inclusive pela reserva.',
                    resume: 'O serviço poderá voltar a usar a origem anterior.',
                    finish: 'O Hub passa a ser a única fonte. A variável da Vercel permanece intacta.',
                    rollback: 'As próximas chamadas voltam a usar a cópia idêntica da Vercel.',
                    import:
                      'Uma nova cópia cifrada substituirá a candidata anterior. A origem em uso será mantida.',
                    verify: '',
                  }[dialog.a]
                }
              </p>
            )}
            {feedback}
            <Button disabled={busy}>{labels[dialog.a]}</Button>
          </form>
        </Modal>
      )}
    </section>
  );
}

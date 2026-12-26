import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Globe } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Client } from '@/types';
import { toast } from 'sonner';

const date = (value?: number) => (value ? new Date(value).toLocaleString('pt-BR') : 'Sem leitura');
const label = (value?: string) =>
  value === 'up'
    ? 'Disponível'
    : value === 'down'
      ? 'Indisponível'
      : value === 'paused'
        ? 'Pausado'
        : 'Aguardando verificação';
export default function MonitoringView({ clients }: { clients: Client[] }) {
  const { orgId, can, isOwner } = useOrgQueryScope();
  const hidden = useHubPrivacy();
  const [busy, setBusy] = useState('');
  const [issues, filter] = useState(false);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const sites = clients.filter((c) => c.siteLink && c.status !== 'Cancelado');
  const stale = (c: Client) => !c.monitoring?.lastChecked || now - c.monitoring.lastChecked > 30 * 60000;
  const warning = (c: Client) =>
    c.isMonitored &&
    (c.monitoring?.status !== 'up' ||
      stale(c) ||
      [c.monitoring.sslExpiresAt, c.monitoring.domainExpiresAt].some((t) => t && t < now + 30 * 86400000));
  const attention = sites.filter(warning);
  async function toggle(c: Client) {
    if (!orgId || busy || !can('MANAGE_CLIENTS')) return;
    setBusy(c.id);
    try {
      await updateDoc(doc(db, 'organizations', orgId, 'clients', c.id), {
        isMonitored: !c.isMonitored,
        'monitoring.status': c.isMonitored ? 'paused' : 'checking',
        'monitoring.lastChecked': null,
      });
      toast.success(c.isMonitored ? 'Monitoramento pausado' : 'Monitor ativado. Aguardando o agendador.');
    } catch {
      toast.error('Não foi possível atualizar o monitoramento.');
    } finally {
      setBusy('');
    }
  }
  if (hidden) return <p className="p-6">Hub Shield · ****</p>;
  return (
    <section className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="flex gap-2 text-primary-400">
            <ShieldCheck />
            Hub Shield
          </span>
          <h1 className="text-2xl font-bold">Disponibilidade dos sites</h1>
        </div>
        {isOwner && (
          <Link className="text-primary-400" to="/operations?tab=health">
            APIs, dependências e sinais da VPS →
          </Link>
        )}
      </header>
      <p className="text-sm text-text-muted">
        Última leitura registrada pelo agendador. Após 30 minutos sem atualização, confirme o estado do site.
      </p>
      <div className="flex flex-wrap gap-3">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            className="rounded-xl p-3 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
            aria-pressed={v === issues}
            onClick={() => filter(v)}
          >
            {v ? 'Atenção · ' + attention.length : 'Todos · ' + sites.length}
          </button>
        ))}
      </div>
      {!(issues ? attention : sites).length && (
        <p className="hub-panel p-6">
          {issues
            ? 'Nenhuma pendência entre os sites monitorados.'
            : 'Cadastre o site na ficha do cliente para acompanhar a disponibilidade.'}
        </p>
      )}
      {(issues ? attention : sites).map((c) => {
        const m = c.monitoring;
        return (
          <article key={c.id} className="hub-panel space-y-3 p-4">
            <div className="flex flex-wrap justify-between gap-3">
              <div className="min-w-0 break-all">
                <strong className="flex gap-2">
                  <Globe size={18} />
                  {c.name}
                </strong>
                <p className="text-sm text-text-muted">{c.siteLink}</p>
              </div>
              {can('MANAGE_CLIENTS') && (
                <button disabled={!!busy} className="text-primary-400" onClick={() => void toggle(c)}>
                  {busy === c.id ? 'Salvando…' : c.isMonitored ? 'Pausar' : 'Monitorar'}
                </button>
              )}
            </div>
            {c.isMonitored && (
              <>
                <div className="flex flex-wrap gap-3 text-sm">
                  <strong className={warning(c) ? 'text-amber-400' : 'text-emerald-400'}>
                    {m?.lastChecked && stale(c) ? 'Leitura antiga · ' : ''}
                    {label(m?.status)}
                  </strong>
                  {m?.lastChecked && m.latency != null && <span>{m.latency} ms</span>}
                  <span>{date(m?.lastChecked)}</span>
                </div>
                <details>
                  <summary className="cursor-pointer">Certificado, domínio e histórico</summary>
                  <p>Término do SSL · {date(m?.sslExpiresAt)}</p>
                  <p>Vencimento do domínio · {date(m?.domainExpiresAt)}</p>
                  {!m?.history?.length && <p>Aguardando mudanças de estado.</p>}
                  {m?.history
                    ?.slice()
                    .reverse()
                    .map((row) => (
                      <p key={row.at}>
                        {date(row.at)} · {label(row.status)}
                      </p>
                    ))}
                </details>
              </>
            )}
          </article>
        );
      })}
    </section>
  );
}

import { useState, useEffect } from 'react';
import { Server, HardDrive, MonitorPlay } from 'lucide-react';
import { services, type Health } from './bridge';
import { bytes } from './types';
export function ServiceMap({
  health,
  connected,
  go,
}: {
  health?: Health;
  connected: boolean;
  go: (s: string) => void;
}) {
  const [history, set] = useState<{ time: string; state: string }[]>([]);
  const failed = health?.services.filter((s) => s.state === 'failed').map((s) => services[s.kind]);
  const state = !health
    ? 'Sem leitura'
    : failed?.length
      ? 'Falha em ' + failed.join(', ')
      : health.services.some((s) => s.state === 'ready')
        ? 'Serviços configurados disponíveis'
        : 'Sem serviços ativos';
  useEffect(() => {
    if (!connected) {
      set([]);
      return;
    }
    const time = new Date().toLocaleString('pt-BR');
    set((prev) => (prev[0]?.state === state ? prev : [{ time, state }, ...prev].slice(0, 25)));
  }, [state, connected]);
  const used =
    health && health.total > 0 ? Math.max(0, Math.min(100, 100 * (1 - health.available / health.total))) : null;
  const elapsed =
    (Date.now() - new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()) / 86400000;
  const days =
    health?.month?.volume && elapsed >= 1
      ? Math.floor((health.available * elapsed) / health.month.volume)
      : null;
  return (
    <section className="hub-panel space-y-4 p-5">
      <h2>Mapa da infraestrutura</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {(
          [
            ['VPS', connected ? state : 'Aguardando conexão', 'infra', Server],
            [
              'Storage Box',
              used === null ? 'Sem leitura' : bytes(health!.available) + ' livres',
              'storage',
              HardDrive,
            ],
            [
              'Distribuição',
              health?.services
                .filter((s) => s.state === 'ready')
                .map((s) => services[s.kind])
                .join(' · ') || 'Jellyfin e Navidrome · aguardando',
              'processing',
              MonitorPlay,
            ],
          ] as const
        ).map(([title, note, slug, Icon]) => (
          <button
            key={slug}
            onClick={() => go(slug)}
            className="!grid min-w-0 !justify-items-start !p-3 text-left hover:text-primary-400"
          >
            <Icon size={20} />
            <strong>{title} ↗</strong>
            <span className="text-xs text-text-muted">{note}</span>
          </button>
        ))}
      </div>
      {used !== null && (
        <>
          <progress aria-label="Ocupação do volume" className="w-full" value={used} max={100} />
          <p>
            {used.toFixed(1)}% ocupado ·{' '}
            {days === null
              ? 'Aguardando um dia completo e dados de entrada'
              : days + ' dias de capacidade ao ritmo de entrada deste mês, sem descontar remoções'}
          </p>
        </>
      )}
      {connected && (
        <details>
          <summary className="cursor-pointer">Alterações de disponibilidade nesta sessão</summary>
          {history.map((entry, i) => (
            <p className="py-2 text-sm" key={i}>
              {entry.time} · {entry.state}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}

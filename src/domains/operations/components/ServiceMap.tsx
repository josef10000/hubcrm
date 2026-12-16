import { useEffect, useState } from 'react';
import { Network, ArrowDown } from 'lucide-react';
import { Button } from '@shared/design-system';
import type { Overview, ProviderId } from '@/shared/operations/contracts';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { gatewayIsFresh } from '../operationsSync';
import { providerMeta, formatDate } from '../operationsMeta';
import { Modal, Status } from './OperationsElements';

const groups: { title: string; keys: ProviderId[] }[] = [
  { title: 'Mensagens autorizadas', keys: ['evolution', 'telegram'] },
  { title: 'Hub Central ↔ fila de pedidos e resultados', keys: ['vps'] },
  { title: 'Execução na VPS', keys: ['hermes'] },
  { title: 'Modelo escolhido pelo agente', keys: ['opencode-go', 'auxiliary'] },
  { title: 'Conectores planejados', keys: ['github', 'vercel', 'n8n'] },
];
const edges: Partial<Record<ProviderId, ProviderId[]>> = {
  evolution: ['vps'],
  telegram: ['vps'],
  vps: ['evolution', 'telegram', 'hermes'],
  hermes: ['vps', 'opencode-go', 'auxiliary'],
  auxiliary: ['hermes'],
  'opencode-go': ['hermes'],
};
const observations = {
  ready: 'Disponível',
  unavailable: 'Indisponível',
  unknown: 'Sem confirmação',
  error: 'Erro informado',
};
export function ServiceMap({
  data,
  active,
  configure,
}: {
  data: Overview;
  active: ProviderId;
  configure: (id: ProviderId) => void;
}) {
  const [selected, choose] = useState<ProviderId | null>(null);
  const privateMode = useHubPrivacy();
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    if (!selected) return;
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [selected]);
  const fresh = gatewayIsFresh(data.runtime, clock);
  const dependencies = [
    ['ai-memory', 'AI Memory'],
    ['postgres', 'PostgreSQL'],
    ['backup', 'Backup'],
    ['stt', 'Voz'],
  ] as const;
  const service = selected ? data.runtime?.services?.[selected] : undefined;
  const item = data.connections.find((c) => c.id === selected);
  const near = selected ? (edges[selected] ?? []) : [];
  const agents = data.agents.filter((a) => a.provider === selected || a.id === item?.agentId);
  return (
    <>
      <button
        type="button"
        className="ops-text-button inline-flex items-center gap-2"
        onClick={() => choose(active)}
      >
        <Network size={16} />
        Mapa de infraestrutura
      </button>
      {selected && (
        <Modal title="Mapa de infraestrutura" onClose={() => choose(null)}>
          <p className="ops-note">
            Selecione um serviço para destacar suas dependências. As setas mostram o caminho dos pedidos.
          </p>
          <div className="text-center">
            {groups.map(({ title, keys }, i) => (
              <div key={title} className={i === 4 ? 'border-t border-current/15 mt-3 pt-3' : ''}>
                {i > 0 && i < 4 && <ArrowDown className="mx-auto my-1 text-primary-400" size={16} />}
                <p className="text-xs text-text-muted mb-1">{title}</p>
                <div className="flex justify-center flex-wrap gap-2">
                  {keys.map((id) => {
                    const Icon = providerMeta[id].icon;
                    const saved = data.connections.find((c) => c.id === id);
                    return (
                      <button
                        type="button"
                        key={id}
                        aria-pressed={selected === id}
                        onClick={() => choose(id)}
                        className={
                          'flex flex-col items-center rounded-xl border py-2 px-3 text-xs gap-1 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400 ' +
                          (near.includes(id) || selected === id ? 'border-primary-400' : 'border-current/15')
                        }
                      >
                        <Icon size={18} />
                        {providerMeta[id].name}
                        {saved && <Status value={saved.status} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div aria-live="polite" className="space-y-2 text-sm">
            <strong>{providerMeta[selected].name}</strong>
            <p>{providerMeta[selected].description}</p>
            {near.length > 0 && <p>Conexões diretas · {near.map((id) => providerMeta[id].name).join(' · ')}</p>}
            {agents.length > 0 && !privateMode && (
              <p>Agentes vinculados · {agents.map((a) => a.name).join(', ')}</p>
            )}
            <p className="ops-note">
              {providerMeta[selected].preparationOnly
                ? 'Adaptador pendente'
                : !fresh
                  ? 'Sem sinal recente da VPS'
                  : selected === 'vps'
                    ? 'Sinal da VPS recebido'
                    : service
                      ? observations[service.status]
                      : 'Sem medição direta para este serviço'}
            </p>
            {!privateMode && item?.lastCheckedAtMs && (
              <p>Última verificação · {formatDate(item.lastCheckedAtMs)}</p>
            )}
          </div>
          {(selected === 'vps' || selected === 'hermes') && (
            <div className="space-y-2">
              <strong>Serviços de apoio</strong>
              <ul className="grid grid-cols-2 gap-2">
                {dependencies.map(([id, name]) => {
                  const report = data.runtime?.services?.[id];
                  return (
                    <li key={id} className="rounded-xl border border-current/10 p-2 text-xs">
                      <div>{name}</div>
                      <span
                        className={fresh && report?.status === 'ready' ? 'text-emerald-400' : 'text-text-muted'}
                      >
                        {fresh && report ? observations[report.status] : 'Sem medição recente'}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {!privateMode && data.runtime && (
                <p className="ops-note">Último sinal · {formatDate(data.runtime.lastSeenAtMs)}</p>
              )}
            </div>
          )}
          {item && (
            <Button
              onClick={() => {
                configure(selected);
                choose(null);
              }}
            >
              Abrir configuração
            </Button>
          )}
        </Modal>
      )}
    </>
  );
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, History, Search, Plus, X, ShieldCheck, ChevronRight } from 'lucide-react';
import { Button } from '@shared/design-system';
import type { Connection, Overview, ProviderId } from '@/shared/operations/contracts';
import { dismissDialogBackdrop } from '@/shared/utils/dialogBackdrop';
import { providerMeta, formatDate, statusLabels } from '../operationsMeta';
import { Empty, Modal, Status } from './OperationsElements';
import './connectionGallery.css';

const logos: Partial<Record<ProviderId, string>> = {
  github: 'github',
  telegram: 'telegram',
  evolution: 'whatsapp',
  vercel: 'vercel',
  n8n: 'n8n',
  'opencode-go': 'opencode',
};
const captions: Record<ProviderId, string> = {
  vps: 'Servidor e entrega de tarefas',
  hermes: 'Sessões e ferramentas dos agentes',
  auxiliary: 'Modelos de IA complementares',
  'opencode-go': 'Modelos para programação',
  github: 'Repositórios de código',
  vercel: 'Publicação de projetos',
  n8n: 'Fluxos de automação',
  evolution: 'Mensagens e atendimento',
  telegram: 'Pedidos por voz e texto',
};
function Brand({ id }: { id: ProviderId }) {
  const name = logos[id];
  const Icon = providerMeta[id].icon;
  return (
    <span className="oc-brand" data-service={id} aria-hidden="true">
      {name ? <i style={{ maskImage: 'url(/logos/platforms/' + name + '.svg)' }} /> : <Icon size={22} />}
    </span>
  );
}
const filters = ['Todas', 'Conectadas', 'Pendentes', 'Disponíveis'] as const;
function group(c: Connection) {
  if (c.status === 'connected') return 'Conectadas';
  if (c.status === 'not_configured' && !c.credentialConfigured) return 'Disponíveis';
  return 'Pendentes';
}
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const events: Record<string, string> = {
  connection_saved: 'Configuração salva',
  credential_rotated: 'Credencial cadastrada ou substituída',
  credential_removed: 'Credencial removida',
  connection_test: 'Teste de conexão',
  evolution_pairing_requested: 'Pareamento solicitado',
  evolution_webhook_configured: 'Webhook configurado',
};
export function ConnectionHistory({ id, data }: { id: ProviderId; data: Overview }) {
  const recent = (data.events || [])
    .filter((e) => e.entityId === id && Object.hasOwn(events, e.action))
    .sort((a, b) => b.atMs - a.atMs);
  return (
    <details className="oc-history">
      <summary>
        <History size={16} /> Histórico recente · {recent.length}
        <ChevronRight size={15} />
      </summary>
      {!recent.length && <p className="ops-note">Nenhum evento desta conexão nos registros recentes.</p>}
      {recent.map((e) => (
        <div key={e.id}>
          <span>
            {events[e.action]}
            {e.action === 'connection_test' &&
              Object.hasOwn(statusLabels, e.detail) &&
              ' · ' + statusLabels[e.detail]}
          </span>
          <small>{formatDate(e.atMs)}</small>
        </div>
      ))}
    </details>
  );
}
export function ConnectionDrawer({
  item,
  onClose,
  children,
  busy,
}: {
  item: Connection;
  onClose: () => void;
  children: ReactNode;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className="ops-dialog oc-drawer"
      data-dock-suppress="true"
      ref={ref}
      aria-labelledby="oc-title"
      onCancel={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          if (!busy) onClose();
        }
      }}
      onClick={(e) => dismissDialogBackdrop(e, onClose, busy)}
    >
      <header>
        <Brand id={item.id} />
        <div>
          <h2 id="oc-title">{providerMeta[item.id].name}</h2>
          <Status value={item.status} />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Fechar conexão"
          disabled={busy}
          onClick={onClose}
        >
          <X size={18} />
        </Button>
      </header>
      {children}
    </dialog>
  );
}

export function ConnectionGallery({
  items,
  select,
}: {
  items: Connection[];
  select: (id: ProviderId) => void;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('Todas');
  const [query, search] = useState('');
  const [choosing, choose] = useState(false);
  const available = items.filter((item) => group(item) === 'Disponíveis');
  const results = items.filter(
    (item) =>
      (filter === 'Todas' || group(item) === filter) &&
      normalize(
        [
          providerMeta[item.id].name,
          item.id,
          item.label,
          captions[item.id],
          item.id === 'auxiliary' ? 'OpenAI OpenRouter Groq Gemini DeepSeek' : '',
        ].join(' '),
      ).includes(normalize(query)),
  );
  return (
    <section aria-label="Conexões disponíveis" className="oc-gallery">
      <div className="oc-heading">
        <h2>Conexões</h2>
        <Button type="button" className="gap-2" variant="outline" size="sm" onClick={() => choose(true)}>
          <Plus size={16} /> Nova conexão
        </Button>
      </div>
      <div className="oc-toolbar">
        <div className="oc-filters" role="group" aria-label="Filtrar conexões">
          {filters.map((f) => (
            <button
              type="button"
              key={f}
              aria-pressed={filter === f}
              aria-label={f}
              onClick={() => setFilter(f)}
            >
              {f} <span>{f === 'Todas' ? items.length : items.filter((i) => group(i) === f).length}</span>
            </button>
          ))}
        </div>
        <label className="oc-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label="Buscar integração"
            placeholder="Buscar integração"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && (
            <button type="button" aria-label="Limpar busca de integrações" onClick={() => search('')}>
              <X size={16} />
            </button>
          )}
        </label>
      </div>
      <div className="oc-grid">
        {results.map((c) => (
          <button
            className="oc-tile"
            key={c.id}
            type="button"
            aria-label={providerMeta[c.id].name}
            aria-describedby={'oc-state-' + c.id}
            onClick={() => select(c.id)}
            aria-haspopup="dialog"
          >
            <Brand id={c.id} />
            <span className="oc-title">{providerMeta[c.id].name}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
            <span className="oc-caption">{captions[c.id]}</span>
            <span className="oc-state" id={'oc-state-' + c.id}>
              <Status value={c.status} />
              {providerMeta[c.id].preparationOnly ? (
                <small>Planejada</small>
              ) : c.credentialConfigured ? (
                <ShieldCheck size={15} aria-label="Credencial protegida" />
              ) : null}
            </span>
          </button>
        ))}
      </div>
      {!results.length && (
        <Empty
          title="Sem conexões nesta seleção"
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFilter('Todas');
                search('');
              }}
            >
              Mostrar todas
            </Button>
          }
        >
          Experimente outro nome ou filtro.
        </Empty>
      )}
      {choosing && (
        <Modal title="Nova conexão" onClose={() => choose(false)}>
          <p className="ops-note">
            {available.length
              ? 'Escolha o serviço que deseja configurar. Cada serviço tem uma configuração por organização.'
              : 'Todos os serviços já possuem uma configuração. Escolha uma conexão na galeria para editar.'}
          </p>
          <div className="oc-choice">
            {available.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  choose(false);
                  select(c.id);
                }}
              >
                <Brand id={c.id} />
                <span>
                  {providerMeta[c.id].name}
                  {providerMeta[c.id].preparationOnly && <small>Planejada</small>}
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </section>
  );
}

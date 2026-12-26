import { useState, useMemo } from 'react';
import { useAuth } from '@auth';
import { Link, useSearchParams } from 'react-router-dom';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { Bell, Search, Info, Users, Send, Hand } from 'lucide-react';
import { useCRM } from '@crm';
import { PaymentSyncPanel } from './PaymentSyncPanel';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { ClientNotificationCard } from '@crm';
import { timestampToMillis } from '@shared/timestamps';

export default function NotificationsView() {
  const { businessAlerts, markAlertAsRead, userProfile, unreadAlertsCount } = useAuth();
  const hidden = useHubPrivacy();
  const [params, change] = useSearchParams();
  const financial = params.get('tab') === 'finance';
  const { clients } = useCRM();
  const { isOwner, uid, orgId } = useOrgQueryScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');

  const filteredClients = useMemo(() => {
    return clients
      .filter((client) => {
        const matchesSearch =
          client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          client.whatsapp?.includes(searchTerm);

        const matchesStatus = statusFilter === 'Todos' || client.status === statusFilter;

        return matchesSearch && matchesStatus && client.status !== 'Cancelado';
      })
      .sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
  }, [clients, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const total = clients.filter((c) => c.status !== 'Cancelado').length;
    const asaasOn = clients.filter((c) => c.status !== 'Cancelado' && c.asaasNotificationsEnabled).length;
    return { total, asaasOn, asaasOff: total - asaasOn };
  }, [clients]);

  return (
    <div className="flex-1 overflow-y-auto p-3 md:p-6 bg-transparent custom-scrollbar relative z-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="space-y-4">
          <h1 className="text-2xl font-bold">Central de notificações</h1>
          <nav aria-label="Notificações" className="flex flex-wrap items-center gap-2 text-sm">
            {[false, true].map((f) => (
              <button
                key={String(f)}
                aria-pressed={financial === f}
                onClick={() => change(f ? { tab: 'finance' } : {})}
                className="rounded-xl p-3 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400"
              >
                {f
                  ? 'Comunicação financeira'
                  : 'Alertas do Hub' + (unreadAlertsCount && !hidden ? ' · ' + unreadAlertsCount : '')}
              </button>
            ))}
            <Link className="p-2 text-primary-400" to="/monitoring">
              Hub Shield ↗
            </Link>
            {isOwner && (
              <Link className="p-2 text-primary-400" to="/business?tab=decisoes">
                Aprovações ↗
              </Link>
            )}
          </nav>
        </header>
        {hidden ? (
          <p>Privacidade ativa · ****</p>
        ) : !financial ? (
          <section className="space-y-3">
            {!businessAlerts.length && (
              <div className="hub-panel p-6">
                <Bell className="mb-3 text-primary-400" />
                Nenhum alerta para exibir. Avisos da operação aparecem aqui.
              </div>
            )}
            {businessAlerts.map((alert) => (
              <article className="hub-panel space-y-2 break-words p-4" key={alert.id}>
                <small>{new Date(alert.createdAt).toLocaleString('pt-BR')}</small>
                <h2 className="font-bold">{alert.title}</h2>
                <p>{alert.message}</p>
                {!userProfile?.readAlerts?.includes(alert.id) && (
                  <button className="text-primary-400" onClick={() => void markAlertAsRead(alert.id)}>
                    Marcar como lido
                  </button>
                )}
              </article>
            ))}
          </section>
        ) : (
          <>
            <div className="hub-metric-grid grid sm:grid-cols-3">
              {[
                ['Clientes ativos', stats.total],
                ['Asaas ativo', stats.asaasOn],
                ['Envio manual', stats.asaasOff],
              ].map(([title, count], i) => (
                <div className="hub-metric-tile" key={title}>
                  {i === 0 ? (
                    <Users size={16} data-hub-metric-icon />
                  ) : i === 1 ? (
                    <Send size={16} data-hub-metric-icon />
                  ) : (
                    <Hand size={16} data-hub-metric-icon />
                  )}
                  <span data-hub-metric-label>{title}</span>
                  <strong data-hub-metric-value className="block text-xl">
                    {count}
                  </strong>
                </div>
              ))}
            </div>
            {isOwner && uid && orgId && <PaymentSyncPanel key={uid + ':' + orgId} scope={uid + ':' + orgId} />}

            {/* Toolbar de Busca e Filtros */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:max-w-md">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Buscar cliente para notificação..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm focus:ring-2 focus:ring-primary-500/50 outline-none transition-all placeholder:text-gray-600"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap pb-1 w-full md:w-auto custom-scrollbar">
                {['Todos', 'Ativo', 'Inadimplente', 'Em Desenvolvimento'].map((status) => (
                  <button
                    key={status}
                    aria-pressed={statusFilter === status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                      statusFilter === status
                        ? 'bg-primary-500 border-primary-500 text-gray-900'
                        : 'bg-white/5 border-white/10 text-gray-500 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid de Cards */}
            {filteredClients.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {filteredClients.map((client) => (
                  <ClientNotificationCard key={client.id} client={client} />
                ))}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-gray-700">
                  <Search size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nenhum cliente encontrado</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Tente ajustar seus filtros ou termo de busca.
                  </p>
                </div>
              </div>
            )}

            {/* Tips Footer */}
            <div className="bg-primary-500/5 border border-primary-500/10 rounded-3xl p-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center text-primary-500 shrink-0">
                <Info size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-sm mb-1">Dica de Operação</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  O interruptor <strong>ASAAS ATIVO</strong> controla se o gateway de pagamento envia e-mails
                  automáticos. Para controle total e personalizado, desative o modo automático e utilize os
                  botões de disparo manual acima. Todos os envios manuais ficam registrados no histórico
                  individual do card.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Edit2, Trash2, Plus, RefreshCw, Link as LinkIcon, Copy } from 'lucide-react';
import { useCRM } from '@crm';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { toast } from 'sonner';
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ProductLinks } from '../components/ProductLinks';
import { productKindLabels } from '@/shared/products/productConfiguration';
import { restoreDefaultOffers } from '../services/restoreDefaultOffers';

const ProductContext = React.lazy(() => import('../components/ProductContext'));

interface ProductOrder {
  id: string;
  offerId?: string;
  amount?: number;
  status?: string;
  fulfillmentStatus?: string;
  createdAt?: number;
  attribution?: { utmSource?: string; utmCampaign?: string };
}

export default function ProductsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isOwner, can } = useOrgQueryScope();
  const { 
    offers, 
    effectiveOrgId,
    setEditingOffer, 
    setIsOfferModalOpen, 
    setOfferToDelete, 
    setIsDeleteOfferConfirmOpen,
  } = useCRM();
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [isRestoringOffers, setIsRestoringOffers] = useState(false);
  const context = searchParams.get('context');
  const showContext = !!context || searchParams.has('opportunities');
  const canReadOrders = !showContext && can('MANAGE_FINANCE');
  const canManageProducts = can('MANAGE_CLIENTS');

  useEffect(() => {
    const offerId = searchParams.get('offerId');
    if (!offerId) return;
    const offer = offers.find(item => item.id === offerId);
    if (!offer) return;
    setEditingOffer(offer);
    setIsOfferModalOpen(true);
    const next = new URLSearchParams(searchParams); next.delete('offerId'); setSearchParams(next, { replace: true });
  }, [offers, searchParams, setEditingOffer, setIsOfferModalOpen, setSearchParams]);

  useEffect(() => {
    if (!effectiveOrgId || !canReadOrders) { setOrders([]); return; }
    return onSnapshot(query(collection(db, 'organizations', effectiveOrgId, 'orders'), orderBy('createdAt', 'desc'), limit(200)), snapshot => {
      setOrders(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as ProductOrder)));
    }, error => {
      console.error('[ProductsView] Não foi possível carregar os pedidos recentes.', error);
    });
  }, [effectiveOrgId, canReadOrders]);

  async function handleRestoreDefaults() {
    if (!canManageProducts || !effectiveOrgId || isRestoringOffers) return;
    setIsRestoringOffers(true);
    try {
      await restoreDefaultOffers(effectiveOrgId, offers);
      toast.success('Ofertas padrão restauradas.');
    } catch (error) {
      console.error('Erro ao restaurar ofertas padrão:', error);
      toast.error('Não foi possível restaurar as ofertas padrão.');
    } finally {
      setIsRestoringOffers(false);
    }
  }

  const handleCopyCheckoutLink = async (offerId: string, offerName: string) => {
    const url = new URL(`/checkout/${encodeURIComponent(effectiveOrgId)}`, window.location.origin);
    url.searchParams.set('offerId', offerId);
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success(`Link do checkout de "${offerName}" copiado.`);
    } catch {
      toast.error('O navegador não permitiu copiar o link do checkout.');
    }
  };

  const markOrderDelivered = async (order: ProductOrder) => {
    if (!effectiveOrgId || !isOwner || order.status !== 'paid') return;
    try {
      await updateDoc(doc(db, 'organizations', effectiveOrgId, 'orders', order.id), {
        fulfillmentStatus: 'delivered',
        deliveredAt: Date.now(),
        updatedAt: Date.now(),
      });
      toast.success('Entrega registrada no pedido.');
    } catch (error) {
      console.error('[ProductsView] Não foi possível atualizar a entrega.', error);
      toast.error('Não foi possível registrar a entrega.');
    }
  };

  if (showContext) return <React.Suspense fallback={<p role="status">Carregando contexto…</p>}>
    <ProductContext offers={offers} selected={context}/>
  </React.Suspense>;

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-transparent custom-scrollbar relative z-10">
      <div className="max-w-4xl mx-auto"><Link className="mr-4 text-teal-300" to="/operation-desk?view=distribution">Revisar semana</Link><Link className="mr-4 text-teal-300" to="/growth">Crescimento e jornada</Link><Link to="/operation-desk" className="mb-4 inline-flex rounded-xl bg-teal-400/10 px-4 py-3 text-teal-300">Checklists de lançamento e aprovações →</Link>
        <div className="bg-black/20 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-lg mb-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
            <Package className="mr-2 text-primary-500" size={20} />
            Ofertas e Produtos
          </h3>
          <Link className="mb-3 inline-flex text-sm font-semibold text-primary-400" to="/products?opportunities=1">Central de oportunidades →</Link>
          
          <div className="space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {canManageProducts 
                ? 'Organize produtos, páginas, planos e entregas em um só lugar.'
                : 'Visualize os produtos e seus links.'}
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {offers.map((offer) => (
                (() => {
                  const productOrders = orders.filter(order => order.offerId === offer.id);
                  const paidOrders = productOrders.filter(order => order.status === 'paid');
                  const paidTotal = paidOrders.reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
                  const sources = new Set(paidOrders.map(order => order.attribution?.utmSource).filter(Boolean));
                  return (
                <div key={offer.id} className="bg-white dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-2xl p-5 flex flex-col justify-between hover:border-primary-500/50 transition-colors">
                  <div className="flex flex-wrap justify-between gap-3">
                  {isOwner ? <Link className="mb-3 text-sm font-semibold text-primary-400" to={'/business?tab=dna&offerId='+encodeURIComponent(offer.id)}>DNA do produto →</Link> : <Link className="mb-3 text-sm font-semibold text-primary-400" to={'/products?context='+encodeURIComponent(offer.id)}>Ver contexto →</Link>}
                  <Link className="mb-3 text-sm text-teal-300" to={'/growth?product='+encodeURIComponent(offer.id)}>Desempenho</Link>
                  </div>
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-gray-900 dark:text-white text-lg">{offer.name}</h4>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md ${offer.active ? 'bg-emerald-500/20 text-emerald-500' : 'bg-gray-500/20 text-gray-500'}`}>
                          {offer.active ? 'Ativa' : 'Inativa'}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1 mb-4">
                      {offer.productConfig && <p className="text-xs text-teal-400">{productKindLabels[offer.productConfig.kind] || 'Produto'}{offer.productConfig.planName ? ' · '+offer.productConfig.planName : ''}</p>}
                      <ProductLinks offer={offer}/>
                      {canReadOrders && <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-primary-500/5 p-3">
                        <div><p className="text-[10px] text-gray-500">Pedidos pagos*</p><p className="text-sm font-bold text-gray-900 dark:text-white">{paidOrders.length}</p></div>
                        <div><p className="text-[10px] text-gray-500">Valor bruto*</p><p className="text-sm font-bold text-gray-900 dark:text-white">R$ {paidTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p></div>
                        <div><p className="text-[10px] text-gray-500">Origens identificadas*</p><p className="text-sm font-bold text-gray-900 dark:text-white">{sources.size}</p></div>
                      </div>}
                      {canReadOrders && productOrders.slice(0, 2).map(order => (
                        <div key={order.id} className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-gray-200/70 p-2 dark:border-white/10">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-gray-800 dark:text-gray-200">{order.status === 'paid' ? 'Pago' : order.status === 'overdue' ? 'Vencido' : 'Pendente'} · R$ {(Number(order.amount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            <p className="truncate text-[10px] text-gray-500">Origem: {order.attribution?.utmSource || 'Não identificada'}{order.attribution?.utmCampaign ? ` · ${order.attribution.utmCampaign}` : ''}</p>
                          </div>
                          {isOwner && order.status === 'paid' && order.fulfillmentStatus !== 'delivered' && <button type="button" onClick={() => void markOrderDelivered(order)} className="shrink-0 rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Registrar entrega</button>}
                          {order.fulfillmentStatus === 'delivered' && <span className="shrink-0 text-[10px] text-emerald-600 dark:text-emerald-400">Entregue</span>}
                        </div>
                      ))}
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Tipo:</span> {offer.type === 'SUBSCRIPTION' ? (offer.productConfig?.billingInterval === 'yearly' ? 'Assinatura anual' : 'Assinatura mensal') : 'Pagamento Único'}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Exibição:</span> {
                          offer.displayContext === 'CHECKOUT' ? 'Apenas Página de Pagamento' : 
                          offer.displayContext === 'BOTH' ? 'CRM e Pagamento' : 'Apenas CRM (Manual)'
                        }
                      </p>
                      {offer.order !== undefined && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-medium">Ordem de Exibição:</span> {offer.order}
                        </p>
                      )}
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Preço:</span> R$ {(offer.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      {offer.type === 'SUBSCRIPTION' && offer.setupPrice !== undefined && offer.setupPrice > 0 && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-medium">Setup:</span> R$ {(offer.setupPrice || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      )}
                      {offer.type === 'SINGLE' && offer.maxInstallments && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-medium">Parcelamento:</span> Até {offer.maxInstallments}x
                        </p>
                      )}
                      {canManageProducts && offer.commissionValue !== undefined && offer.commissionValue > 0 && (
                        <p className="text-sm text-emerald-600 dark:text-emerald-400 font-bold">
                          <span className="font-medium text-gray-600 dark:text-gray-400">Comissão vendedor:</span> R$ {offer.commissionValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      )}
                      {offer.orderBumps && offer.orderBumps.length > 0 && (
                        <p className="text-xs text-amber-500 font-bold flex items-center gap-1 mt-1">
                          ⚡ {offer.orderBumps.length} Order Bump(s) Ativo(s)
                        </p>
                      )}
                    </div>
                  </div>
                  {canManageProducts && (
                    <div className="flex justify-end items-center gap-4 pt-4 border-t border-gray-100 dark:border-white/5">
                      {offer.active && (offer.displayContext === 'CHECKOUT' || offer.displayContext === 'BOTH') && <button
                        onClick={() => void handleCopyCheckoutLink(offer.id, offer.name)}
                        className="mr-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary-500 hover:text-primary-400 bg-primary-500/10 hover:bg-primary-500/20 rounded-xl transition-all"
                        title="Copiar Link de Pagamento deste Produto"
                      >
                        <LinkIcon size={14} />
                        <span>Link de Pagamento</span>
                      </button>}
                      <div className="flex gap-2">
                        <button 
                          onClick={() => { setEditingOffer(offer); setIsOfferModalOpen(true); }}
                          className="p-2 text-gray-500 hover:text-primary-500 transition-colors rounded-lg hover:bg-primary-500/10"
                          title="Editar Oferta"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => { setOfferToDelete(offer.id); setIsDeleteOfferConfirmOpen(true); }}
                          className="p-2 text-gray-500 hover:text-red-500 transition-colors rounded-lg hover:bg-red-500/10"
                          title="Excluir Oferta"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                  );
                })()
              ))}
            </div>
            {canReadOrders && <p className="mt-3 text-[10px] text-gray-500">* Indicadores dos últimos 200 pedidos recebidos. Valor bruto de pedidos pagos, antes das taxas do meio de pagamento.</p>}

            {canManageProducts && (
              <div className="flex mt-6 gap-3">
                <button
                  onClick={() => { setEditingOffer(null); setIsOfferModalOpen(true); }}
                  className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-primary-500 to-primary-400 hover:from-primary-600 hover:to-primary-600 text-gray-900 dark:text-white rounded-xl transition-all font-medium shadow-lg shadow-primary-500/20 hover:scale-105 active:scale-95"
                >
                  <Plus size={18} />
                  Novo Produto
                </button>
                <button
                  onClick={handleRestoreDefaults}
                  disabled={isRestoringOffers}
                  className="flex items-center gap-2 px-5 py-3 bg-gray-200 dark:bg-white/5 hover:bg-gray-300 dark:hover:bg-white/10 text-gray-900 dark:text-white rounded-xl transition-all font-medium border border-gray-200 dark:border-white/10"
                >
                  <RefreshCw size={18} />
                  {isRestoringOffers ? 'Restaurando...' : 'Restaurar Padrões'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

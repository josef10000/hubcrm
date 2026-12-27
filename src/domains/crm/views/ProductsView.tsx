import FiscalBridge188 from '@/shared/components/FiscalBridge188';
import {useProductContext} from '@/shared/context26';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Edit2, Trash2, Plus, RefreshCw, Link as LinkIcon } from 'lucide-react';
import { useCRM } from '@crm';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { toast } from 'sonner';
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PrivateMoney } from '@/shared/components/PrivateValues';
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
  const {inspect,brandId,brandProductIds}=useProductContext();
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
  const visible=brandId?offers.filter(o=>brandProductIds.includes(o.id)):offers;
  const [orderState, setOrderState] = useState('loading');
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [isRestoringOffers, setIsRestoringOffers] = useState(false);
  const context = searchParams.get('context');
  const showContext = !!context || searchParams.has('opportunities');
  const canReadOrders = !!context && searchParams.get('section') === 'delivery' && can('MANAGE_FINANCE');
  const canManageProducts = can('MANAGE_CLIENTS');

  useEffect(() => {
    const offerId = searchParams.get('offerId');
    if (!offerId) return;
    const offer = offers.find((item) => item.id === offerId);
    if (!offer) return;
    setEditingOffer(offer);
    setIsOfferModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('offerId');
    setSearchParams(next, { replace: true });
  }, [offers, searchParams, setEditingOffer, setIsOfferModalOpen, setSearchParams]);

  useEffect(() => {
    if (!effectiveOrgId || !canReadOrders) {
      setOrders([]);
      return;
    }
    setOrderState('loading');
    return onSnapshot(
      query(
        collection(db, 'organizations', effectiveOrgId, 'orders'),
        orderBy('createdAt', 'desc'),
        limit(200),
      ),
      (snapshot) => {
        setOrderState('ready');
        setOrders(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as ProductOrder));
      },
      (error) => {
        setOrderState('error');
        console.error('[ProductsView] Não foi possível carregar os pedidos recentes.', error);
      },
    );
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

  if (showContext)
    return (
      <React.Suspense fallback={<p role="status">Carregando contexto…</p>}>
        {context && isOwner && <FiscalBridge188 ids={[context]} />}
        <ProductContext
          offers={offers}
          selected={context}
          delivery={
            canReadOrders && (
              <section className="hub-panel p-4 space-y-3">
                <h3 className="font-semibold">Entregas deste produto</h3>
                <p className="text-xs text-text-muted">Entre os 200 pedidos mais recentes da empresa.</p>
                {orderState === 'loading' ? (
                  <p>Consultando pedidos…</p>
                ) : orderState === 'error' ? (
                  <p role="alert">Pedidos indisponíveis.</p>
                ) : !orders.some((o) => o.offerId === context) ? (
                  <p>Nenhum pedido na amostra.</p>
                ) : (
                  <>
                    {' '}
                    {canReadOrders &&
                      orders
                        .filter((o) => o.offerId === context)
                        .map((order) => (
                          <div
                            key={order.id}
                            className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-gray-200/70 p-2 dark:border-white/10"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
                                {order.status === 'paid'
                                  ? 'Pago'
                                  : order.status === 'overdue'
                                    ? 'Vencido'
                                    : order.status === 'refunded'
                                      ? 'Estornado'
                                      : 'Sem confirmação'}{' '}
                                · <PrivateMoney value={Number(order.amount) || 0} />
                              </p>
                              <p className="truncate text-[10px] text-gray-500">
                                Origem: {order.attribution?.utmSource || 'Não identificada'}
                                {order.attribution?.utmCampaign ? ` · ${order.attribution.utmCampaign}` : ''}
                              </p>
                            </div>
                            {isOwner && order.status === 'paid' && order.fulfillmentStatus !== 'delivered' && (
                              <button
                                type="button"
                                onClick={() => void markOrderDelivered(order)}
                                className="shrink-0 rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                              >
                                Registrar entrega
                              </button>
                            )}
                            {order.fulfillmentStatus === 'delivered' && (
                              <span className="shrink-0 text-[10px] text-emerald-600 dark:text-emerald-400">
                                Entregue
                              </span>
                            )}
                          </div>
                        ))}
                  </>
                )}
              </section>
            )
          }
        />
      </React.Suspense>
    );

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar relative z-10">
      <main className="max-w-5xl mx-auto pb-20">
        <h2 className="text-2xl font-semibold flex items-center gap-3">
          <Package className="text-primary-400" size={23} />
          Ofertas e Produtos
        </h2>
        <p className="mt-2 text-sm text-text-muted">
          Abra um produto para consultar vendas, campanhas, entregas e histórico.
        </p>
        {canManageProducts && (
          <div className="flex flex-wrap my-5 gap-3">
            <button
              onClick={() => {
                setEditingOffer(null);
                setIsOfferModalOpen(true);
              }}
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-primary-500 to-primary-400 hover:from-primary-600 hover:to-primary-600 text-gray-900 dark:text-white rounded-xl transition-all font-medium shadow-lg shadow-primary-500/20 hover:scale-105 active:scale-95"
            >
              <Plus size={18} />
              Novo produto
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

        <nav className="flex flex-wrap gap-4 text-sm text-primary-400 my-5">
          <Link to="/products?opportunities=1">Oportunidades →</Link>
          {can('MANAGE_SETTINGS') && (
            <>
              <Link to="/growth">Crescimento e jornada →</Link>
              <Link to="/operation-desk?view=distribution">Revisar semana →</Link>
              <Link to="/operation-desk">Lançamentos e aprovações →</Link>
              <Link to="/admin?tab=sales">Configurar checkout →</Link>
              {isOwner && <Link to="/business?tab=dna">DNA e estoque físico →</Link>}
            </>
          )}
        </nav>
        {!visible.length && <p className="hub-panel p-5">Nenhum produto disponível.</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((offer) => (
            <article
              key={offer.id}
              className="hub-panel min-w-0 flex flex-col justify-between hover:border-primary-500/50"
            >
              <Link
                className="p-5 space-y-2 block break-words"
                to={'/products?context=' + encodeURIComponent(offer.id)}
              >
                <p className="text-xs text-text-muted">
                  {offer.productConfig ? productKindLabels[offer.productConfig.kind] : 'Produto'} ·{' '}
                  {offer.active ? 'Ativo' : 'Inativo'}
                </p>
                <h3 className="font-semibold text-lg">{offer.name}</h3>
                <p>
                  <PrivateMoney value={offer.price} />{' '}
                  {offer.type === 'SUBSCRIPTION'
                    ? offer.productConfig?.billingInterval === 'yearly'
                      ? '/ ano'
                      : '/ mês'
                    : '· pagamento único'}
                </p>
                <p className="text-primary-400 text-sm">Abrir produto →</p>
              </Link>
              <button type="button" className="mx-5 mb-3 text-left text-sm text-primary-400" onClick={()=>inspect('product',offer.id)}>Resumo e contexto →</button>
              {canManageProducts && (
                <div className="flex flex-wrap justify-end items-center gap-2 p-3 border-t border-gray-100 dark:border-white/5">
                  {offer.active && (offer.displayContext === 'CHECKOUT' || offer.displayContext === 'BOTH') && (
                    <button
                      onClick={() => void handleCopyCheckoutLink(offer.id, offer.name)}
                      className="mr-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary-500 hover:text-primary-400 bg-primary-500/10 hover:bg-primary-500/20 rounded-xl transition-all"
                      title="Copiar Link de Pagamento deste Produto"
                    >
                      <LinkIcon size={14} />
                      <span>Link de Pagamento</span>
                    </button>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingOffer(offer);
                        setIsOfferModalOpen(true);
                      }}
                      className="p-2 text-gray-500 hover:text-primary-500 transition-colors rounded-lg hover:bg-primary-500/10"
                      title="Editar Oferta"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => {
                        setOfferToDelete(offer.id);
                        setIsDeleteOfferConfirmOpen(true);
                      }}
                      className="p-2 text-gray-500 hover:text-red-500 transition-colors rounded-lg hover:bg-red-500/10"
                      title="Excluir Oferta"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

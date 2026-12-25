import {SectionNav} from '@/shared/experience/SectionNav'
import {dismissDialogBackdrop} from '@/shared/utils/dialogBackdrop'
import {Catalog19,PriceTimeline} from './CatalogBrowser'
import {available} from './catalog19'
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { Warehouse, Dispatch, StockAnalysis } from './WarehousePanels';
import { expired } from './warehouse';
import { Replenishment } from './Replenishment';
import { CommerceHealth, OrderExport } from './CommerceHealth';
import { PricingPanel, priceForChannel, channelOptions } from './PricingPanel';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowDownToLine, ArrowUpRight, Boxes, Check, ChevronRight, CircleDollarSign, ClipboardList, ImagePlus, Package, Pencil, Plus, Search, ShoppingBag, Truck, X, Cable, ExternalLink, Store } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCRM } from '@crm';
import type { CommerceData, CommerceOrder, CommerceProduct, CommerceProductType, CommerceStoreLink, CommerceSupplier, InventoryItem, PurchaseOrder, VariantStock } from './contracts';
import { brl, cents, productTypeLabel, storedCents, tracksInventory } from './contracts';
import { adjustStock, cancelPurchase, createCommerceOrder, createPurchase, getStoreLinks, receivePurchase, removeProduct, saveChannelSettings, saveProduct, saveSupplier, updateOrderStatus } from './commerceRepository';
import { uploadCommerceProductImage } from './imageUpload';
import './ecommerce.css';
import { useCommerceData } from './useCommerceData';
import { netOrderRevenue } from './orderEconomics';
import { StoreLinksPanel } from './StoreLinksPanel';
import { HubSelect } from '@/shared/components/HubSelect';
import { HubAutocomplete } from '@/shared/components/HubAutocomplete';

type Tab = 'today' | 'catalog' | 'storefront' | 'inventory' | 'purchases' | 'orders' | 'suppliers' | 'pricing' | 'stores' | 'connectors';
const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
  { id: 'today', label: 'Hoje', icon: Activity }, { id: 'catalog', label: 'Catálogo', icon: Package }, { id: 'storefront', label: 'Vitrine', icon: ImagePlus },
  { id: 'inventory', label: 'Estoque', icon: Boxes }, { id: 'purchases', label: 'Compras', icon: ArrowDownToLine },
  { id: 'orders', label: 'Pedidos', icon: ShoppingBag }, { id: 'suppliers', label: 'Fornecedores', icon: Truck }, { id: 'pricing', label: 'Precificação', icon: CircleDollarSign }, { id: 'stores', label: 'Lojas', icon: Store }, { id: 'connectors', label: 'Canais e APIs', icon: Cable },
];
const groups:Record<Tab,string>={today:'Operação',orders:'Operação',purchases:'Operação',catalog:'Produtos',storefront:'Produtos',pricing:'Produtos',inventory:'Logística',suppliers:'Logística',stores:'Comercial',connectors:'Comercial'}
const sections=tabs.map(t=>({...t,group:groups[t.id]}))
const newVariant = (): VariantStock => ({ id: crypto.randomUUID(), sku: '', barcode: '', color: '', size: '', costCents: 0, priceCents: 0, minPriceCents: 0, reorderPoint: 2 });
const dateLabel = (time: number) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(time);

function Dialog({title,onClose,children,wide=false,drawer=false}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean;drawer?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return ()=>dialog.close()},[])
 return <dialog ref={ref} className={'ecom-dialog c19-dialog '+(wide?'ecom-dialog-wide ':'')+(drawer?'c19-drawer':'')} data-dock-suppress="true" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>dismissDialogBackdrop(e,onClose)} aria-label={title}><header><div><span className="ecom-eyebrow">HUB COMMERCE</span><h2>{title}</h2></div><button type="button" aria-label="Fechar" onClick={onClose}><X size={18}/></button></header>{children}</dialog>
}
function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: typeof Package }) { return <article className="ecom-metric hub-metric-tile"><div className="ecom-metric-icon" data-hub-metric-icon="true"><Icon size={16}/></div><span data-hub-metric-label="true">{label}</span><strong data-hub-metric-value="true">{value}</strong><small data-hub-metric-note="true">{note}</small></article>; }
function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) { return <div className="ecom-empty"><div className="ecom-empty-icon"><Package size={22}/></div><h3>{title}</h3><p>{detail}</p>{action}</div>; }

export default function EcommerceView() {
  const { effectiveOrgId, hasPermission } = useCRM();
  const allowed = hasPermission('MANAGE_SETTINGS');
  return <CommerceWorkspace key={allowed ? effectiveOrgId : ''} effectiveOrgId={effectiveOrgId} allowed={allowed}/>;
}

function CommerceWorkspace({ effectiveOrgId, allowed }: { effectiveOrgId: string; allowed: boolean }) {
  const [params, setParams] = useSearchParams();
  const [storeLinks, setStoreLinks] = useState<CommerceStoreLink[] | null>();
  const linksRequest = useRef(0);
  const {uid}=useOrgQueryScope();
  const tab=tabs.find(t=>t.id===params.get('tab'))?.id??'today';
  const [forecast,setForecast]=useState(false);
  const feed = useCommerceData(allowed ? effectiveOrgId : '', tab, forecast);
  const { data } = feed;
  const setTab = (next: Tab) => { feed.reset(); setParams(p=>{const q=new URLSearchParams(p);q.set("tab",next);q.delete("productId");return q}); };
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<'product' | 'supplier' | 'purchase' | 'order' | 'adjust' | 'receive' | 'return' | null>(null);
  const [editingProduct, setEditingProduct] = useState<CommerceProduct | null>(null);
  const [previewProduct, setPreviewProduct] = useState<CommerceProduct | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<CommerceSupplier | null>(null);
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseOrder | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<CommerceOrder | null>(null);
  const [selectedStock, setSelectedStock] = useState<{ product: CommerceProduct; variant: VariantStock; stock: InventoryItem } | null>(null);
  const refreshStoreLinks = useCallback(() => {
    if (!effectiveOrgId) return;
    const request = ++linksRequest.current;
    setStoreLinks(undefined);
    void getStoreLinks(effectiveOrgId).then(links => {
      if (request === linksRequest.current) setStoreLinks(links);
    }).catch(() => {
      if (request === linksRequest.current) setStoreLinks(null);
    });
  }, [effectiveOrgId]);
  useEffect(() => { if (tab === 'stores') refreshStoreLinks(); }, [tab, refreshStoreLinks]);
  const productById = useMemo(() => new Map(data.products.map(product => [product.id, product])), [data.products]);
  const stockByVariant = useMemo(() => new Map(data.inventory.map(stock => [`${stock.productId}:${stock.variantId}`, stock])), [data.inventory]);
  const activeProducts = data.products.filter(product => product.status === 'active');
  const missingStock = data.products.filter(tracksInventory).flatMap(product =>
    product.variants.filter(variant => !stockByVariant.has(product.id + ':' + variant.id))).length;
  const lowStock = data.products.filter(tracksInventory).flatMap(product => product.variants.map(variant => ({ product, variant, stock: stockByVariant.get(`${product.id}:${variant.id}`) })).filter(row => row.stock && row.stock.onHand - row.stock.reserved - expired(row.stock) <= row.variant.reorderPoint));
  const todayOrders = data.orders;
  const todayRevenue = todayOrders.reduce((sum, order) => sum + netOrderRevenue(order), 0);
  const stockCapital = data.products.filter(tracksInventory).reduce((sum, product) => sum + product.variants.reduce((part, variant) => part + ((stockByVariant.get(`${product.id}:${variant.id}`)?.onHand || 0) * variant.costCents), 0), 0);

  const run = async (action: () => Promise<unknown>, successTab?: Tab) => {
    setBusy(true); setError('');
    try { await action(); setModal(null); if (successTab) setTab(successTab); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível salvar. Revise os campos e tente novamente.'); }
    finally { setBusy(false); }
  };
  useEffect(() => {
    const productId = params.get('productId');
    if (allowed && !productId && params.get("action")==="new-product" && !feed.waiting && !feed.offline && !feed.error) {
      setEditingProduct(null)
      setModal('product')
      const next=new URLSearchParams(params)
      next.delete("action")
      next.set("tab","catalog")
      setParams(next,{replace:true})
      return
    }
    if (!allowed || !productId) return;
    const product = data.products.find(item => item.id === productId);
    if (!product) return;
    feed.reset();
    setEditingProduct(product);
    setModal('product');
    const next = new URLSearchParams(params);
    next.delete('productId');next.set('tab','catalog');
    setParams(next, { replace: true });
  }, [params, setParams, data.products, allowed, feed.waiting, feed.offline, feed.error]);

  if (!allowed) return <main className="ecommerce-page"><EmptyState title="Área restrita" detail="O Hub Commerce está disponível para a administração da operação."/></main>;
  if (!effectiveOrgId) return <main className="ecommerce-page"><EmptyState title="Organização indisponível" detail="Aguarde o carregamento do espaço de trabalho."/></main>;

  const startNewProduct = () => { setEditingProduct(null); setModal('product'); };
  const startNewSupplier = () => { setEditingSupplier(null); setModal('supplier'); };
  return <main className="ecommerce-page" data-dock-suppress={modal ? 'true' : undefined}>
    <header className="ecommerce-hero"><div><span className="ecom-eyebrow">GESTÃO DE PRODUTOS FÍSICOS</span><h1>Hub Commerce</h1><p>Roupas, acessórios, casa, eletrônicos e qualquer outra categoria de produto físico.</p></div><div className="ecom-hero-actions"><button type="button" className="ecom-button ecom-button-secondary" disabled={feed.waiting || !!feed.error || feed.offline || !activeProducts.length} onClick={() => setModal('order')}><ShoppingBag size={17}/> Registrar pedido</button><button type="button" className="ecom-button" disabled={feed.waiting || !!feed.error || feed.offline} onClick={startNewProduct}><Plus size={18}/> Novo produto</button></div></header>
    <div className="mb-5"><SectionNav name="Hub Commerce" value={tab} items={sections.map(s=>s.id==='inventory'&&lowStock.length?{...s,badge:lowStock.length}:s)} onChange={id=>{setSearch('');setTab(id as Tab)}}/></div>
    {error && <div className="ecom-alert" role="alert"><AlertTriangle size={16}/><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Fechar aviso"><X size={16}/></button></div>}
    {tab==='inventory' && <Warehouse data={data} org={effectiveOrgId}/>}
    {tab==='inventory' && <button type="button" className="ecom-button ecom-button-secondary mb-3" aria-expanded={forecast} onClick={()=>setForecast(!forecast)}>{forecast?'Fechar previsão':'Análises, expansão e reposição'}</button>}
    {feed.report && <div className="flex flex-wrap items-center gap-3 text-sm mb-4">
      <span>Por data de criação do pedido, incluindo hoje</span>
      <HubSelect aria-label="Período dos pedidos" value={feed.days} onChange={e => feed.setDays(Number(e.target.value))}>
        {[7, 30, 90, 365].map(days => <option key={days} value={days}>Últimos {days} dias</option>)}
      </HubSelect>
      {!feed.waiting && !feed.error && !feed.offline && <OrderExport orders={data.orders} days={feed.days}/>}
    </div>}
    {feed.error || feed.offline ? <div className="ecom-alert" role="alert">
      {feed.error || 'Sem conexão. Os valores serão exibidos após a atualização.'}
      <button type="button" className="ecom-text-button" onClick={feed.retry}>Tentar novamente</button>
    </div> : feed.waiting ? <div className="ecom-inline-note" role="status">Atualizando dados da loja…</div> : <>
    {tab === 'today' && <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">CENTRO DE OPERAÇÃO</span><h2>O que merece atenção hoje</h2><p>Indicadores derivados do catálogo, estoque e pedidos reais registrados no Hub.</p></div><button className="ecom-text-button" onClick={() => setTab('orders')}>Abrir pedidos <ChevronRight size={16}/></button></div>
      <div className="ecom-metrics hub-metric-grid"><Metric label="Pedidos de hoje" value={String(todayOrders.length)} note={`${todayOrders.filter(order => order.status === 'awaiting_payment').length} aguardando pagamento`} icon={ShoppingBag}/><Metric label="Receita reconhecida" value={brl(todayRevenue)} note="Pedidos de hoje pagos, após reembolsos" icon={CircleDollarSign}/><Metric label="Capital em estoque" value={missingStock ? "Parcial" : brl(stockCapital)} note={missingStock ? missingStock + " variantes sem saldo cadastrado" : "Custo cadastrado × unidades físicas"} icon={Boxes}/><Metric label="Reposição necessária" value={String(lowStock.length)} note="Variantes no ponto de reposição" icon={AlertTriangle}/></div>
      <CommerceHealth products={data.products} inventory={data.inventory} edit={product => { setEditingProduct(product); setModal('product'); }} inspect={() => setTab('inventory')}/>
      <div className="ecom-dashboard-grid"><section className="ecom-panel"><div className="ecom-panel-heading"><div><h3>Estoque em atenção</h3><p>Variantes que chegaram ao ponto de reposição</p></div><button className="ecom-text-button" onClick={() => setTab('inventory')}>Ver estoque <ChevronRight size={15}/></button></div>{lowStock.length ? <div className="ecom-attention-list">{lowStock.slice(0, 6).map(({ product, variant, stock }) => <div className="ecom-attention-row" key={variant.id}><div className="ecom-sku-dot"/><div className="ecom-row-main"><strong>{product.name}</strong><small>{variant.color} · {variant.size} · {variant.sku}</small></div><span className="ecom-stock-low">{Math.max(0, (stock?.onHand || 0) - (stock?.reserved || 0) - (stock ? expired(stock) : 0))} disponíveis</span><button type="button" aria-label={`Criar compra de ${product.name}`} onClick={() => { setTab('purchases'); setModal('purchase'); }}><Plus size={16}/></button></div>)}</div> : <EmptyState title={missingStock ? "Faltam dados de estoque" : "Estoque saudável"} detail={missingStock ? "Confira os saldos antes de comprar." : "Nenhuma variante está abaixo do ponto de reposição."}/>}</section>
        <section className="ecom-panel"><div className="ecom-panel-heading"><div><h3>Pedidos de hoje</h3><p>Acompanhe pagamento e expedição</p></div><button className="ecom-text-button" onClick={() => setTab('orders')}>Todos <ChevronRight size={15}/></button></div>{data.orders.length ? <div className="ecom-recent-orders">{data.orders.slice(0, 5).map(order => <OrderRow key={order.id} order={order}/>)}</div> : <EmptyState title="Nenhum pedido hoje" detail="Registre sua primeira venda para começar a acompanhar a operação." action={<button className="ecom-button ecom-button-small" onClick={() => setModal('order')}><Plus size={15}/> Registrar pedido</button>}/>}</section></div>
      <div className="ecom-quick-actions"><button onClick={startNewProduct}><Package size={18}/><span><b>Cadastrar produto</b><small>Crie variantes, SKU e preço</small></span><ChevronRight size={16}/></button><button onClick={startNewSupplier}><Truck size={18}/><span><b>Adicionar fornecedor</b><small>Cadastre contato e prazo</small></span><ChevronRight size={16}/></button><button onClick={() => { setTab('inventory'); }}><ClipboardList size={18}/><span><b>Conferir estoque</b><small>Locais, ajustes e histórico</small></span><ChevronRight size={16}/></button></div>
    </section>}
    {tab === 'catalog' && <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">CADASTRO MESTRE</span><h2>Catálogo de produtos</h2><p>Somente produtos físicos. As categorias são livres, e o estoque distingue itens próprios, afiliados e kits.</p></div></div>{data.products.length?<Catalog19 key={uid} scope={JSON.stringify([uid,effectiveOrgId])} products={data.products} balances={stockByVariant} preview={setPreviewProduct} edit={product=>{setEditingProduct(product);setModal('product')}} render={(product,show,manage)=><ProductCard product={product} inventory={data.inventory} balances={stockByVariant} onPreview={show} onEdit={manage} onArchive={()=>void run(()=>removeProduct(effectiveOrgId,product.id,data.inventory))}/>}/>:<EmptyState title="Seu catálogo começa aqui" detail="Cadastre qualquer categoria de produto físico."/>}</section>}
    {tab === 'storefront' && <StorefrontPanel inventory={data.inventory} products={data.products} onPreview={setPreviewProduct} onEdit={product => { setEditingProduct(product); setModal('product'); }}/ >}
    {tab==='inventory' && forecast && <StockAnalysis data={data}/>}
    {tab==='inventory' && forecast && <Replenishment data={data} days={feed.days}/> }
    {tab === 'inventory' && <InventoryPanel data={data} orgId={effectiveOrgId} search={search} setSearch={setSearch} onAdjust={(product, variant, stock) => { setSelectedStock({ product, variant, stock }); setModal('adjust'); }}/ >}
    {tab === 'purchases' && <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">ABASTECIMENTO</span><h2>Compras e recebimentos</h2><p>Registre pedidos ao fornecedor e só some unidades ao estoque quando receber.</p></div><button className="ecom-button" onClick={() => setModal('purchase')} disabled={!activeProducts.some(tracksInventory) || !data.suppliers.length}><Plus size={17}/> Nova compra</button></div>{!data.suppliers.length && <div className="ecom-inline-note">Cadastre um fornecedor antes de abrir uma compra. <button onClick={startNewSupplier}>Adicionar fornecedor</button></div>}{data.purchases.length ? <div className="ecom-table-wrap"><table className="ecom-table"><thead><tr><th>Compra</th><th>Fornecedor</th><th>Itens</th><th>Valor estimado</th><th>Status</th><th/></tr></thead><tbody>{data.purchases.map(purchase => <tr key={purchase.id}><td data-label="Compra"><b>{purchase.id.slice(-7).toUpperCase()}</b><small>{dateLabel(purchase.createdAt)}</small></td><td data-label="Fornecedor">{purchase.supplierName}</td><td data-label="Itens">{purchase.lines.reduce((sum, line) => sum + line.qtyOrdered, 0)} unidades</td><td data-label="Valor estimado">{brl(purchase.lines.reduce((sum, line) => sum + line.qtyOrdered * line.unitCostCents, 0) + purchase.freightCents)}</td><td data-label="Status"><StatusPill value={purchase.status}/></td><td data-label="Ações"><div className="ecom-row-actions">{purchase.status !== 'received' && purchase.status !== 'cancelled' && <><button className="ecom-button ecom-button-small ecom-button-secondary" onClick={() => { setSelectedPurchase(purchase); setModal('receive'); }}>Receber itens</button><button className="ecom-button ecom-button-small ecom-button-danger" onClick={() => void run(() => cancelPurchase(effectiveOrgId, purchase), 'purchases')}>Cancelar</button></>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="Nenhuma compra registrada" detail="Monte seu primeiro pedido ao fornecedor e acompanhe recebimentos parciais."/>}</section>}
    {tab === 'orders' && <Dispatch data={data} org={effectiveOrgId}/>}
    {tab === 'orders' && <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">VENDAS E EXPEDIÇÃO</span><h2>Pedidos</h2><p>Registre pedidos manuais e acompanhe pagamento, separação e envio.</p></div><button className="ecom-button" onClick={() => setModal('order')} disabled={!activeProducts.length}><Plus size={17}/> Registrar pedido</button></div>{data.orders.length ? <div className="ecom-order-list">{data.orders.map(order => <OrderCard key={order.id} order={order} products={productById} busy={busy} onStatus={(status, tracking) => void run(() => updateOrderStatus(effectiveOrgId, order, status, tracking))} onReturn={() => { setSelectedReturn(order); setModal('return'); }}/>)}</div> : <EmptyState title="Nenhum pedido por enquanto" detail="Pedidos podem ser registrados manualmente agora. Checkout e integrações com canais serão ativados quando conectarmos os provedores." action={<button className="ecom-button" onClick={() => setModal('order')}><Plus size={17}/> Registrar primeiro pedido</button>}/>}</section>}
    {tab === 'suppliers' && <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">REDE DE ABASTECIMENTO</span><h2>Fornecedores</h2><p>Contatos, prazo de reposição e condições ficam ligados às compras.</p></div><button className="ecom-button" onClick={startNewSupplier}><Plus size={17}/> Novo fornecedor</button></div>{data.suppliers.length ? <div className="ecom-supplier-grid">{data.suppliers.map(supplier => <article className="ecom-supplier-card" key={supplier.id}><div className="ecom-supplier-avatar"><Truck size={20}/></div><div className="ecom-supplier-top"><div><h3>{supplier.name}</h3><p>{supplier.taxId || 'Fornecedor sem documento fiscal cadastrado'}</p></div><button aria-label={`Editar ${supplier.name}`} onClick={() => { setEditingSupplier(supplier); setModal('supplier'); }}><Pencil size={15}/></button></div><div className="ecom-supplier-details"><span>{supplier.contact || 'Contato não informado'}</span><span>{supplier.phone || supplier.email || 'Sem telefone ou e-mail'}</span><span>Prazo médio <b>{supplier.leadDays} dias</b></span><span>Pedido mínimo <b>{brl(supplier.minimumOrderCents)}</b></span></div></article>)}</div> : <EmptyState title="Cadastre seus fornecedores" detail="Guarde contato, prazo médio e pedido mínimo para planejar reposições." action={<button className="ecom-button" onClick={startNewSupplier}><Plus size={17}/> Cadastrar fornecedor</button>}/>}</section>}
    {tab === 'pricing' && <PricingPanel data={data} onSaveChannel={settings => void run(() => saveChannelSettings(effectiveOrgId, settings))} onSaveVariant={(product, variant, channelId, priceCents) => { const { id, ...rest } = product; const updated = { ...rest, variants: product.variants.map(item => item.id === variant.id ? { ...item, channelPrices: { ...item.channelPrices, [channelId]: priceCents } } : item) }; void run(() => saveProduct(effectiveOrgId, updated, id), 'pricing'); }}/ >}
    {tab === 'stores' && (storeLinks === undefined
      ? <div role="status">Carregando lojas…</div>
      : storeLinks === null
        ? <div role="alert" className="ecom-alert">Falha ao carregar lojas.<button className="ecom-text-button" onClick={refreshStoreLinks}>Tentar novamente</button></div>
        : <StoreLinksPanel orgId={effectiveOrgId} stores={storeLinks} onChanged={refreshStoreLinks}/>)}
    {tab === 'connectors' && <ConnectorsPanel data={data}/>}

    {(tab === 'orders' || tab === 'purchases') && (feed.page > 1 || feed.forward) && (
      <nav aria-label="Paginação" className="my-5 flex flex-wrap justify-center gap-4 items-center">
        <button className="ecom-button ecom-button-secondary" disabled={feed.page === 1} onClick={feed.back}>Anterior</button>
        <span aria-live="polite">Página {feed.page}</span>
        <button className="ecom-button ecom-button-secondary" disabled={!feed.forward} onClick={feed.forward}>Próxima</button>
      </nav>
    )}
    </>}
    {modal === 'product' && <ProductDialog key={editingProduct?.id || 'new'} orgId={effectiveOrgId} product={editingProduct} products={data.products.filter(item => item.id !== editingProduct?.id)} suppliers={data.suppliers} busy={busy} onClose={() => setModal(null)} onSave={(product, id) => void run(() => saveProduct(effectiveOrgId, product, editingProduct?.id, id), 'catalog')}/>}
    {modal === 'supplier' && <SupplierDialog key={editingSupplier?.id || 'new'} supplier={editingSupplier} busy={busy} onClose={() => setModal(null)} onSave={supplier => void run(() => saveSupplier(effectiveOrgId, supplier, editingSupplier?.id), 'suppliers')}/>}
    {modal === 'purchase' && <PurchaseDialog products={activeProducts.filter(tracksInventory)} suppliers={data.suppliers} busy={busy} onClose={() => setModal(null)} onSave={purchase => void run(() => createPurchase(effectiveOrgId, purchase), 'purchases')}/>}
    {modal === 'order' && <OrderDialog products={activeProducts} inventory={data.inventory} busy={busy} onClose={() => setModal(null)} onSave={order => void run(() => createCommerceOrder(effectiveOrgId, order, data.products), 'orders')}/>}
    {modal === 'adjust' && selectedStock && <StockAdjustDialog selected={selectedStock} busy={busy} onClose={() => setModal(null)} onSave={(delta, note, location) => void run(() => adjustStock(effectiveOrgId, selectedStock.product, selectedStock.variant, delta, note, location), 'inventory')}/>}
    {modal === 'receive' && selectedPurchase && <ReceiveDialog purchase={selectedPurchase} busy={busy} onClose={() => setModal(null)} onSave={quantities => void run(() => receivePurchase(effectiveOrgId, selectedPurchase, quantities), 'purchases')}/>}
    {modal === 'return' && selectedReturn && <ReturnDialog order={selectedReturn} busy={busy} onClose={() => setModal(null)} onSave={details => void run(() => updateOrderStatus(effectiveOrgId, selectedReturn, 'returned', undefined, details), 'orders')}/>}
    {previewProduct && <StorefrontPreview product={previewProduct} onClose={() => setPreviewProduct(null)}/>}
  </main>;
}

function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) { return <label className="ecom-search"><Search size={17}/><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}/>{value && <button onClick={() => onChange('')} aria-label="Limpar busca"><X size={15}/></button>}</label>; }
function ProductCard({ product, inventory, balances, onEdit, onArchive, onPreview }: { balances?:Map<string,InventoryItem>;product: CommerceProduct; inventory: InventoryItem[]; onEdit: () => void; onArchive?: () => void; onPreview: () => void }) {
  const {isOwner}=useOrgQueryScope();
  const qty=available(product,balances??new Map(inventory.map(i=>[i.productId+':'+i.variantId,i])));
  const range = product.variants.map(variant => variant.priceCents).filter(Boolean);
  const priceLabel = range.length ? (range.length > 1 ? brl(Math.min(...range)) + ' – ' + brl(Math.max(...range)) : brl(range[0])) : 'Preço não definido';
  return <article className="ecom-product-card"><div className="ecom-product-photo"><button type="button" className="c19-cover" aria-label={"Ver "+product.name} onClick={onPreview}/>{qty!==null&&<span className="c19-stock">{qty} disponíveis</span>}{product.imageUrls[0] ? <img src={product.imageUrls[0]} alt={product.name} loading="lazy"/> : <div className="ecom-photo-placeholder"><Package size={25}/></div>}<StatusPill value={product.status}/></div><div className="ecom-product-info"><div className="ecom-product-meta">{productTypeLabel(product.productType)}{product.category && ' · ' + product.category}</div><h3>{product.name}</h3><div className="ecom-product-price">{priceLabel}</div><small>{tracksInventory(product) ? (qty??'—') + ' disponíveis · ' + product.variants.length + ' SKU(s)' : product.productType === 'bundle' ? 'Kit físico · estoque dos componentes' : 'Afiliado físico · estoque do parceiro'}</small><div className="ecom-product-actions">{isOwner&&<Link className="ecom-button ecom-button-small ecom-button-secondary" to={'/business?tab=dna&physicalId='+encodeURIComponent(product.id)}>DNA</Link>}<button type="button" className="ecom-button ecom-button-small ecom-button-secondary" onClick={onPreview}><ImagePlus size={13}/> Prévia</button><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" onClick={onEdit}><Pencil size={13}/> Editar</button>{onArchive && <button type="button" className="ecom-button ecom-button-small ecom-button-danger" onClick={onArchive}>Arquivar</button>}</div></div></article>;
}

function StorefrontPanel({ products, inventory, onPreview, onEdit }: { inventory:InventoryItem[]; products: CommerceProduct[]; onPreview: (product: CommerceProduct) => void; onEdit: (product: CommerceProduct) => void }) {
  const eligible = products.filter(product => product.status === 'active');
  const listed = eligible.filter(product => product.storefrontEnabled);
  return <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">PRÉVIA INTERNA</span><h2>Vitrine de produtos</h2><p>Confira como o catálogo pode aparecer em uma loja responsiva. Esta prévia não publica nem processa pagamentos.</p></div><span className="ecom-prepared-chip"><ImagePlus size={15}/> Loja preparada, ainda privada</span></div><div className="ecom-storefront-summary"><div><b>{listed.length}</b><span>incluídos na futura vitrine</span></div><div><b>{eligible.length - listed.length}</b><span>ativos ainda não incluídos</span></div><p>Para incluir ou tirar um item da vitrine, edite o produto e altere essa opção. Toda categoria pode aparecer aqui.</p></div>{listed.length ? <div className="ecom-product-grid">{listed.map(product => <div key={product.id} className="ecom-storefront-item"><ProductCard product={product} inventory={inventory} onPreview={() => onPreview(product)} onEdit={() => onEdit(product)}/><button type="button" className="ecom-button ecom-button-small" onClick={() => onPreview(product)}>Ver prévia</button></div>)}</div> : <EmptyState title="A vitrine ainda está vazia" detail="Edite um produto ativo e marque “Incluir na futura vitrine”. Nada será publicado até a conexão de uma loja."/>}</section>;
}

function StorefrontPreview({ product, onClose }: { product: CommerceProduct; onClose: () => void }) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [index,pick]=useState(0)
  const variant = product.variants[index];
  const photo=variant?.imageUrl||product.imageUrls[0];
  return <Dialog title="Prévia da vitrine" onClose={onClose} wide><div className="ecom-preview-controls"><span>Prévia interna — sem checkout ativo</span><div><button className={device === 'desktop' ? 'active' : ''} onClick={() => setDevice('desktop')}>Computador</button><button className={device === 'mobile' ? 'active' : ''} onClick={() => setDevice('mobile')}>Celular</button></div></div><article className={'ecom-store-preview ecom-store-preview-' + device}><div className="ecom-store-preview-image">{photo ? <img src={photo} alt={product.name}/> : <Package size={42}/>}</div><div className="ecom-store-preview-copy"><span>{product.category || productTypeLabel(product.productType)}</span><h2>{product.name}</h2><p>{product.description || 'Adicione uma descrição para apresentar melhor este item.'}</p> {product.variants.length>1&&<HubSelect aria-label="Opção do produto" value={index} onChange={e=>pick(+e.target.value)}>{product.variants.map((v,i)=><option key={v.id} value={i}>{[v.sku,v.color,v.size].filter(Boolean).join(' · ')}</option>)}</HubSelect>}<strong>{variant ? brl(variant.priceCents) : 'Preço a definir'}</strong>{variant && (variant.color || variant.size) && <small>{[variant.color, variant.size].filter(Boolean).join(' · ')}</small>}<button type="button" disabled>Comprar — checkout será conectado depois</button><small>{product.fulfillmentInstructions || 'Configure as informações de entrega, acesso ou retirada no cadastro.'}</small></div></article><PriceTimeline product={product}/></Dialog>;
}

function InventoryPanel({ data, orgId, search, setSearch, onAdjust }: { data: CommerceData; orgId: string; search: string; setSearch: (value: string) => void; onAdjust: (product: CommerceProduct, variant: VariantStock, stock: InventoryItem) => void }) {
  const rows = data.products.filter(product => product.status !== 'archived' && tracksInventory(product)).flatMap(product => product.variants.map(variant => ({ product, variant, stock: data.inventory.find(item => item.productId === product.id && item.variantId === variant.id) })).filter(row => `${row.product.name} ${row.variant.sku} ${row.variant.barcode || ''} ${row.variant.color} ${row.variant.size} ${row.stock?.location}`.toLowerCase().includes(search.toLowerCase())));
  return <section className="ecom-section"><div className="ecom-section-heading"><div><span className="ecom-eyebrow">ESTOQUE CONTROLADO</span><h2>Visão por SKU</h2><p>Unidades físicas, reservas, disponível para venda e localização.</p></div><span className="ecom-stock-legend"><i/> Disponível = físico − reservado − vencido</span></div><SearchBar value={search} onChange={setSearch} placeholder="Buscar produto, SKU ou localização"/>{rows.length ? <div className="ecom-table-wrap"><table className="ecom-table ecom-inventory-table"><thead><tr><th>Produto / variante</th><th>SKU</th><th>Local</th><th>Físico</th><th>Reservado</th><th>Disponível</th><th>Preço</th><th/></tr></thead><tbody>{rows.map(({ product, variant, stock }) => { const current = stock || { id: `${product.id}__${variant.id}`, productId: product.id, variantId: variant.id, onHand: 0, reserved: 0, location: '', updatedAt: Date.now() }; const available = Math.max(0,current.onHand - current.reserved - expired(current)); return <tr key={variant.id}><td data-label="Produto / variante"><div className="ecom-variant-cell">{product.imageUrls[0] ? <img src={product.imageUrls[0]} alt=""/> : <div className="ecom-mini-placeholder"><Package size={14}/></div>}<span><b>{product.name}</b><small>{[variant.color, variant.size].filter(Boolean).join(' · ') || 'Variante base'}</small></span></div></td><td data-label="SKU"><code>{variant.sku || '—'}</code></td><td data-label="Local">{current.location || <span className="ecom-soft">Sem endereço</span>}</td><td data-label="Físico">{current.onHand}</td><td data-label="Reservado">{current.reserved}</td><td data-label="Disponível"><b className={available <= variant.reorderPoint ? 'ecom-danger-text' : 'ecom-good-text'}>{available}</b></td><td data-label="Preço">{brl(variant.priceCents)}</td><td data-label="Ações"><button className="ecom-button ecom-button-small ecom-button-secondary" onClick={() => onAdjust(product, variant, current)}>Ajustar</button></td></tr>; })}</tbody></table></div> : <EmptyState title="Cadastre um produto para iniciar" detail="Cada SKU terá saldo, reservas e localização próprios."/>}<InventoryMovements movements={data.movements} products={data.products} orgId={orgId}/></section>;
}
function InventoryMovements({ movements, products }: { movements: CommerceData['movements']; products: CommerceProduct[]; orgId?: string }) { const names = new Map(products.map(product => [product.id, product.name])); return <section className="ecom-panel ecom-movement-panel"><div className="ecom-panel-heading"><div><h3>Movimentações recentes</h3><p>Registro auditável de entradas, vendas e ajustes</p></div></div>{movements.length ? <div className="ecom-movement-list">{movements.slice(0, 10).map(move => <div key={move.id}><span className={`ecom-movement-icon ecom-movement-${move.kind}`}>{move.quantity > 0 ? <ArrowDownToLine size={15}/> : <ArrowUpRight size={15}/>}</span><span className="ecom-row-main"><b>{names.get(move.productId) || 'Produto removido'}</b><small>{move.sku} · {move.note || move.kind}</small></span><strong className={move.quantity > 0 ? 'ecom-good-text' : move.quantity < 0 ? 'ecom-danger-text' : 'ecom-soft'}>{move.quantity > 0 ? '+' : ''}{move.quantity || 'Reserva liberada'}</strong><time>{dateLabel(move.createdAt)}</time></div>)}</div> : <p className="ecom-soft ecom-no-movement">As movimentações serão listadas aqui.</p>}</section>; }
function OrderRow({ order }: { order: CommerceOrder }) { return <div className="ecom-order-row"><span className="ecom-order-code">{order.code}</span><span className="ecom-row-main"><b>{order.customerName || 'Pedido sem nome'}</b><small>{order.lines.reduce((sum, line) => sum + line.qty, 0)} itens · {dateLabel(order.createdAt)}</small></span><b>{brl(order.totalCents)}</b><StatusPill value={order.status}/></div>; }
function OrderCard({ order, products, busy, onStatus, onReturn }: { order: CommerceOrder; products: Map<string, CommerceProduct>; busy: boolean; onStatus: (status: CommerceOrder['status'], tracking?: string) => void; onReturn: () => void }) {
  const [tracking, setTracking] = useState(order.trackingCode || '');
  const next: Partial<Record<CommerceOrder['status'], { status: CommerceOrder['status']; label: string }>> = { awaiting_payment: { status: 'paid', label: 'Confirmar pagamento' }, paid: { status: 'picking', label: 'Separar pedido' }, picking: { status: 'shipped', label: 'Marcar como enviado' }, shipped: { status: 'delivered', label: 'Confirmar entrega' } };
  const action = next[order.status];
  return <article className="ecom-order-card"><div className="ecom-order-card-head"><span className="ecom-order-code">{order.code}</span><StatusPill value={order.status}/><time>{dateLabel(order.createdAt)}</time></div><div className="ecom-order-card-body"><div><b>{order.customerName || 'Cliente não informado'}</b><small>{order.channel} · {order.lines.map(line => line.qty + '× ' + (line.productName || products.get(line.productId)?.name || line.sku)).join(', ')}</small>{order.source && <small>Origem: {order.source}{order.campaign ? ' · campanha: ' + order.campaign : ''}{order.content ? ' · conteúdo: ' + order.content : ''}</small>}{order.customerContact && <small>{order.customerContact}</small>}{order.shippingAddress && <small>{order.shippingMethod || 'Entrega'} · {order.shippingAddress}</small>}{order.trackingCode && <small>Rastreio: {order.trackingCode}</small>}</div><strong>{brl(order.totalCents)}</strong></div>{order.notes && <p className="ecom-order-note">{order.notes}</p>}{order.returnDetails && <div className="ecom-return-summary"><b>Devolução: {order.returnDetails.reason}</b><span>{order.returnDetails.condition === 'resellable' ? 'Retornou ao estoque vendável' : order.returnDetails.condition === 'damaged' ? 'Item avariado, fora do estoque vendável' : 'Sem retorno físico'}</span><span>Reembolso registrado: {brl(order.returnDetails.refundCents)}</span>{order.returnDetails.note && <small>{order.returnDetails.note}</small>}</div>}{order.status === 'picking' && <label className="ecom-tracking-field"><span>Código de rastreio (se disponível)</span><input value={tracking} onChange={event => setTracking(event.target.value)} placeholder="Pode preencher agora ou depois"/></label>}{order.status === 'delivered' && <p className="ecom-form-hint">Registre o motivo e o valor do reembolso. Só itens em condição de revenda voltam ao estoque.</p>}<div className="ecom-order-card-actions">{action && <button className="ecom-button ecom-button-small" disabled={busy} onClick={() => onStatus(action.status, order.status === 'picking' ? tracking : undefined)}><Check size={14}/>{action.label}</button>}{order.status === 'delivered' && <button className="ecom-button ecom-button-small ecom-button-secondary" disabled={busy} onClick={onReturn}>Registrar devolução</button>}{['awaiting_payment', 'paid', 'picking'].includes(order.status) && <button disabled={busy} className="ecom-button ecom-button-small ecom-button-danger" onClick={() => onStatus('cancelled')}>Cancelar e liberar estoque</button>}</div></article>;
}
function StatusPill({ value }: { value: string }) { const labels: Record<string, string> = { active: 'Ativo', draft: 'Rascunho', archived: 'Arquivado', ordered: 'Pedido enviado', partial: 'Parcial', received: 'Recebido', cancelled: 'Cancelado', awaiting_payment: 'Aguardando pagamento', paid: 'Pago', picking: 'Separando', shipped: 'Enviado', delivered: 'Entregue', returned: 'Devolvido' }; return <span className={`ecom-pill ecom-pill-${value}`}>{labels[value] || value}</span>; }

function ProductDialog({ orgId, product, products, suppliers, busy, onClose, onSave }: { orgId: string; product: CommerceProduct | null; products: CommerceProduct[]; suppliers: CommerceSupplier[]; busy: boolean; onClose: () => void; onSave: (product: Omit<CommerceProduct, 'id'>, id: string) => void }) {
  const [productType, setProductType] = useState<CommerceProductType>(product?.productType || 'physical');
  const [salesModel, setSalesModel] = useState<'owned' | 'affiliate'>(product?.salesModel || 'owned');
  const [trackInventory, setTrackInventory] = useState(product?.trackInventory ?? (product?.salesModel !== 'affiliate' && product?.productType !== 'bundle'));
  const [bundleComponents, setBundleComponents] = useState(product?.bundleComponents || []);
  const [bundleProductId, setBundleProductId] = useState(products.find(item => tracksInventory(item))?.id || '');
  const [bundleVariantId, setBundleVariantId] = useState(products.find(item => item.id === bundleProductId)?.variants[0]?.id || '');
  const [variants, setVariants] = useState<VariantStock[]>(product?.variants || [newVariant()]);
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>(() => Object.fromEntries((product?.variants || []).flatMap(variant => [['cost:' + variant.id, (variant.costCents / 100).toFixed(2).replace('.', ',')], ['price:' + variant.id, (variant.priceCents / 100).toFixed(2).replace('.', ',')], ['minimum:' + variant.id, (variant.minPriceCents / 100).toFixed(2).replace('.', ',')]])));
  const [photos, setPhotos] = useState<string[]>(product?.imageUrls || []);
  const [files, setFiles] = useState<File[]>([]);
  const previews = useMemo(() => files.map(file => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError('');
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') || '').trim();
    if (!name) return setFormError('Informe o nome do produto.');
    if (!variants.length || variants.length > 100) return setFormError('Cadastre entre 1 e 100 opções de produto.');
    if (productType === 'bundle' && !bundleComponents.length) return setFormError('Adicione ao menos um componente físico ao kit.');
    if (trackInventory && variants.some(variant => !variant.sku.trim())) return setFormError('Cada SKU controlado em estoque precisa ter um código.');
    if (variants.some(variant => storedCents(priceInputs['cost:' + variant.id] ?? '') < 0 || storedCents(priceInputs['price:' + variant.id] ?? '') < 0 || storedCents(priceInputs['minimum:' + variant.id] ?? '') < 0 || (storedCents(priceInputs['minimum:' + variant.id] ?? '') > 0 && storedCents(priceInputs['price:' + variant.id] ?? '') < storedCents(priceInputs['minimum:' + variant.id] ?? '')))) return setFormError('Custos e preços precisam ser válidos. O preço deve ficar no mínimo cadastrado ou acima.');
    const skuValues = variants.map((variant, index) => variant.sku.trim().toLowerCase() || productType + '-' + (index + 1));
    if (new Set(skuValues).size !== skuValues.length) return setFormError('Cada SKU ou opção precisa ser única dentro do produto.');
    const codes = variants.map(v => v.barcode?.trim()).filter(Boolean);
    if (new Set(codes).size !== codes.length || products.some(p => p.id !== product?.id && p.variants.some(v => v.barcode && codes.includes(v.barcode.trim())))) return setFormError('Código de barras já cadastrado.');
    const temporaryId = product?.id || crypto.randomUUID();
    setUploading(true);
    try {
      const uploaded = await Promise.all(files.map(file => uploadCommerceProductImage(file, orgId, temporaryId)));
      const imageUrls = [...photos, ...uploaded].slice(0, 8);
      onSave({
        name, description: String(form.get('description') || ''), category: String(form.get('category') || '').trim(), brand: String(form.get('brand') || '').trim(),
        supplierId: String(form.get('supplierId') || ''), status: String(form.get('status') || 'draft') as CommerceProduct['status'], productType, salesModel,
        trackInventory: productType === 'bundle' ? false : salesModel === 'affiliate' ? false : trackInventory,
        affiliateUrl: String(form.get('affiliateUrl') || '').trim(),
        affiliateCommissionPercent: Math.min(100, Math.max(0, Number(form.get('affiliateCommissionPercent')) || 0)),
        bundleComponents: productType === 'bundle' ? bundleComponents : [],
        variants: variants.map((variant, index) => ({
          ...variant,
          sku: variant.sku.trim() || productType.slice(0, 3).toUpperCase() + '-' + (index + 1) + '-' + temporaryId.slice(0, 5).toUpperCase(),
          barcode: variant.barcode?.trim() || '', color: variant.color.trim(), size: variant.size.trim(),
          costCents: productType === 'bundle' && bundleComponents.length ? bundleComponents.reduce((sum, component) => { const item = products.find(row => row.id === component.productId); return sum + (item?.variants.find(row => row.id === component.variantId)?.costCents || 0) * component.quantity; }, 0) : storedCents(priceInputs['cost:' + variant.id] ?? ''),
          priceCents: storedCents(priceInputs['price:' + variant.id] ?? ''), minPriceCents: storedCents(priceInputs['minimum:' + variant.id] ?? ''), reorderPoint: Math.max(0, Number(variant.reorderPoint) || 0),
        })),
        imageUrls, tags: String(form.get('tags') || '').split(',').map(tag => tag.trim()).filter(Boolean),
        material: String(form.get('material') || ''), composition: String(form.get('composition') || ''), weightGrams: Math.max(0, Number(form.get('weightGrams')) || 0),
        publicSlug: String(form.get('publicSlug') || '').trim(), seoTitle: String(form.get('seoTitle') || '').trim(), seoDescription: String(form.get('seoDescription') || '').trim(),
        storefrontEnabled: form.get('storefrontEnabled') === 'on', fulfillmentInstructions: String(form.get('fulfillmentInstructions') || '').trim(),
        createdAt: product?.createdAt || Date.now(), updatedAt: Date.now(),
      }, temporaryId);
    } catch (failure) {
      setFormError(failure instanceof Error ? failure.message : 'Não foi possível enviar as imagens.');
    } finally {
      setUploading(false);
    }
  }
  const dirty=useRef(false)
  const [confirmDiscard,ask]=useState(false)
  function close(){if(!uploading&&!busy){if(dirty.current)ask(true);else onClose()}}
  return <Dialog title={product ? 'Editar produto físico' : 'Cadastrar produto físico'} onClose={close} wide drawer>
    {confirmDiscard&&<Dialog title="Descartar alterações?" onClose={()=>ask(false)}><div className="c19-tools"><button className="ecom-button" onClick={()=>ask(false)}>Continuar editando</button><button className="ecom-button ecom-button-danger" onClick={onClose}>Descartar</button></div></Dialog>}
    {product&&<PriceTimeline product={product}/>}
    <form className="ecom-form" onChangeCapture={()=>{dirty.current=true}} onClickCapture={e=>{if((e.target as Element).closest("button[type=button]:not([aria-haspopup],.ecom-dialog-actions button)"))dirty.current=true}} onSubmit={event => void submit(event)}>
      <div className="ecom-form-grid">
        <label className="ecom-field"><span>Nome *</span><input name="name" required defaultValue={product?.name} placeholder="Ex.: Camiseta, luminária, fone…" autoFocus/></label>
        <label className="ecom-field"><span>Formato do catálogo</span><HubSelect value={productType} onChange={event => { const next = event.target.value as CommerceProductType; setProductType(next); if (next === 'bundle') setTrackInventory(false); else setTrackInventory(salesModel === 'owned'); }}><option value="physical">Produto físico</option><option value="bundle">Kit / combo físico</option></HubSelect></label>
        {productType !== 'bundle' && <label className="ecom-field"><span>Origem da venda</span><HubSelect value={salesModel} onChange={event => { const next = event.target.value as 'owned' | 'affiliate'; setSalesModel(next); setTrackInventory(next === 'owned'); }}><option value="owned">Produto próprio</option><option value="affiliate">Produto físico afiliado</option></HubSelect></label>}
        <label className="ecom-field"><span>Categoria livre</span><HubAutocomplete name="category" options={['Roupas e calçados', 'Acessórios', 'Casa e decoração', 'Eletrônicos', 'Beleza e cuidados pessoais', 'Esporte e lazer', 'Brinquedos', 'Alimentos e bebidas', 'Pet', 'Papelaria', 'Automotivo']} defaultValue={product?.category} placeholder="Roupas, casa, eletrônicos…"/></label>
        <label className="ecom-field"><span>Marca / fornecedor</span><input name="brand" defaultValue={product?.brand} placeholder="Marca ou parceiro"/></label>
        <label className="ecom-field"><span>Fornecedor principal</span><HubSelect name="supplierId" defaultValue={product?.supplierId || ''}><option value="">Sem fornecedor definido</option>{suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</HubSelect></label>
        <label className="ecom-field"><span>Status</span><HubSelect name="status" defaultValue={product?.status || 'draft'}><option value="draft">Rascunho</option><option value="active">Ativo para venda</option><option value="archived">Arquivado</option></HubSelect></label>
        <label className="ecom-field ecom-field-span"><span>Descrição</span><textarea name="description" rows={3} defaultValue={product?.description} placeholder="Detalhes para apresentar e vender este produto físico"/></label>
        <label className="ecom-field ecom-field-span"><span>Instruções de envio ou retirada</span><textarea name="fulfillmentInstructions" rows={2} defaultValue={product?.fulfillmentInstructions} placeholder="Embalagem, retirada, cuidados de transporte…"/></label>
        <label className="ecom-field"><span>Material</span><input name="material" defaultValue={product?.material} placeholder="Ex.: algodão, madeira"/></label>
        <label className="ecom-field"><span>Composição / especificações</span><input name="composition" defaultValue={product?.composition} placeholder="Composição, modelo ou características"/></label>
        <label className="ecom-field"><span>Peso em gramas</span><input type="number" min="0" name="weightGrams" defaultValue={product?.weightGrams || ''} placeholder="180"/></label>
        <label className="ecom-field"><span>Etiquetas</span><input name="tags" defaultValue={product?.tags.join(', ')} placeholder="coleção, campanha, nicho"/></label>
        {salesModel === 'affiliate' && productType !== 'bundle' && <><label className="ecom-field ecom-field-span"><span>Link do produto afiliado</span><input name="affiliateUrl" type="url" defaultValue={product?.affiliateUrl} placeholder="https://…"/></label><label className="ecom-field"><span>Comissão esperada (%)</span><input name="affiliateCommissionPercent" type="number" min="0" max="100" step="0.1" defaultValue={product?.affiliateCommissionPercent || 0}/></label></>}
        {productType !== 'bundle' && <div className="ecom-inline-note ecom-field-span">{salesModel === 'owned' ? 'Produto físico próprio: cada opção terá saldo controlado no estoque.' : 'Produto físico afiliado: registre preço, link e comissão, sem controlar o estoque do parceiro.'}</div>}
      </div>
      {productType === 'bundle' && <div className="ecom-variant-editor"><div className="ecom-dialog-subhead"><div><h3>Componentes físicos do kit</h3><p>Ao vender, o Hub reserva e baixa os SKUs componentes do estoque.</p></div></div><div className="ecom-bundle-add"><HubSelect value={bundleProductId} onChange={event => { const item = products.find(row => row.id === event.target.value); setBundleProductId(event.target.value); setBundleVariantId(item?.variants[0]?.id || ''); }}>{products.filter(tracksInventory).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect><HubSelect value={bundleVariantId} onChange={event => setBundleVariantId(event.target.value)}>{products.find(item => item.id === bundleProductId)?.variants.map(item => <option key={item.id} value={item.id}>{item.sku} · {item.color} {item.size}</option>)}</HubSelect><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" disabled={!bundleProductId || !bundleVariantId} onClick={() => setBundleComponents(rows => [...rows, { productId: bundleProductId, variantId: bundleVariantId, quantity: 1 }])}><Plus size={14}/>Adicionar</button></div>{bundleComponents.length ? <div className="ecom-bundle-list">{bundleComponents.map((component, index) => { const item = products.find(row => row.id === component.productId); const variant = item?.variants.find(row => row.id === component.variantId); return <div key={component.productId + component.variantId + index}><span>{item?.name || 'Produto removido'} · {variant?.sku || 'SKU removido'}</span><label>Qtd. <input type="number" min="1" value={component.quantity} onChange={event => setBundleComponents(rows => rows.map((row, position) => position === index ? { ...row, quantity: Math.max(1, Number(event.target.value)) } : row))}/></label><button type="button" aria-label="Remover componente" onClick={() => setBundleComponents(rows => rows.filter((_, position) => position !== index))}><X size={14}/></button></div>; })}</div> : <p className="ecom-form-hint">Adicione ao menos um SKU físico próprio para compor o kit.</p>}</div>}
      <div className="ecom-variant-editor">
        <div className="ecom-dialog-subhead"><div><h3>Variações físicas e preços</h3><p>{trackInventory ? 'Cada SKU controla custo, preço e saldo próprios.' : 'Defina modelos ou opções do produto físico afiliado.'}</p></div><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" disabled={variants.length >= 100} onClick={() => { const variant = newVariant(); setVariants(current => [...current, variant]); setPriceInputs(current => ({ ...current, ['cost:' + variant.id]: '', ['price:' + variant.id]: '', ['minimum:' + variant.id]: '' })); }}><Plus size={14}/> Adicionar variação</button></div>
        <div className="ecom-variant-rows">{variants.map((variant, index) => <div className="ecom-variant-row" key={variant.id}><div className="ecom-variant-number">{String(index + 1).padStart(2, '0')}</div><div><label><span>SKU {trackInventory ? '*' : '(opcional)'}</span><input required={trackInventory} value={variant.sku} placeholder={trackInventory ? 'SKU-001' : 'Modelo padrão'} onChange={event => setVariants(rows => rows.map(row => row.id === variant.id ? { ...row, sku: event.target.value } : row))}/></label><label><span>Código de barras</span><input maxLength={80} value={variant.barcode??''} onKeyDown={event=>{if(event.key==='Enter') event.preventDefault()}} onChange={event=>setVariants(rows=>rows.map(row=>row.id===variant.id?{...row,barcode:event.target.value}:row))}/></label></div><label><span>Cor</span><input value={variant.color} placeholder="Preta" onChange={event => setVariants(rows => rows.map(row => row.id === variant.id ? { ...row, color: event.target.value } : row))}/></label><label><span>Tamanho / modelo</span><input value={variant.size} placeholder="M, 128 GB…" onChange={event => setVariants(rows => rows.map(row => row.id === variant.id ? { ...row, size: event.target.value } : row))}/></label><label><span>Custo (R$)</span><input inputMode="decimal" value={priceInputs['cost:' + variant.id] ?? ''} placeholder="0,00" onChange={event => setPriceInputs(current => ({ ...current, ['cost:' + variant.id]: event.target.value }))}/></label><label><span>Preço (R$)</span><input inputMode="decimal" value={priceInputs['price:' + variant.id] ?? ''} placeholder="0,00" onChange={event => setPriceInputs(current => ({ ...current, ['price:' + variant.id]: event.target.value }))}/></label><label><span>Preço mínimo</span><input inputMode="decimal" value={priceInputs['minimum:' + variant.id] ?? ''} placeholder="0,00" onChange={event => setPriceInputs(current => ({ ...current, ['minimum:' + variant.id]: event.target.value }))}/></label>{trackInventory && <><label><span>Reposição</span><input type="number" min="0" value={variant.reorderPoint} onChange={event => setVariants(rows => rows.map(row => row.id === variant.id ? { ...row, reorderPoint: Number(event.target.value) } : row))}/></label></>}<button type="button" className="ecom-remove-variant" disabled={variants.length === 1} aria-label="Remover variação" onClick={() => setVariants(rows => rows.filter(row => row.id !== variant.id))}><X size={15}/></button></div>)}</div>
        {salesModel!=='affiliate'&&<div className="c19-margin">{variants.map((v,i)=>{
 const price=storedCents(priceInputs['price:'+v.id]??'')
 const cost=productType==='bundle'?bundleComponents.reduce((total,c)=>total+(products.find(p=>p.id===c.productId)?.variants.find(x=>x.id===c.variantId)?.costCents??0)*c.quantity,0):storedCents(priceInputs['cost:'+v.id]??'')
 return <output key={v.id}>{v.sku||'Opção '+(i+1)} · {price>0?'Margem bruta '+((price-cost)*100/price).toFixed(1)+'% ('+brl(price-cost)+')':'Informe o preço'}</output>
 })}<small>Antes de impostos, taxas e frete. Simule por canal em Precificação.</small></div>}
        <div className="ecom-variant-matrix-note">O catálogo aceita qualquer categoria de produto físico — roupas, acessórios, eletrônicos, itens para casa, beleza, esporte, brinquedos e outras. Crie uma categoria própria quando precisar.</div>
      </div>
      <div className="ecom-panel ecom-storefront-fields"><div className="ecom-dialog-subhead"><div><h3>Preparação para a vitrine</h3><p>Campos internos para uma futura loja física. Salvar não publica o item.</p></div></div><div className="ecom-form-grid"><label className="ecom-field"><span>Endereço curto</span><input name="publicSlug" defaultValue={product?.publicSlug} placeholder="nome-do-produto"/></label><label className="ecom-field"><span>Título para busca</span><input name="seoTitle" defaultValue={product?.seoTitle} placeholder="Título exibido em buscadores"/></label><label className="ecom-field ecom-field-span"><span>Descrição para busca e compartilhamento</span><textarea name="seoDescription" rows={2} defaultValue={product?.seoDescription} placeholder="Resumo curto do produto físico"/></label><label className="ecom-field ecom-check-field"><input type="checkbox" name="storefrontEnabled" defaultChecked={product?.storefrontEnabled || false}/><span>Incluir na futura vitrine (não publica ainda)</span></label></div></div>
      <div className="ecom-image-editor"><div><h3>Imagens do produto</h3><p>Até 8 imagens. Comprimidas para WebP e enviadas ao R2.</p></div><label className="ecom-upload-button"><ImagePlus size={16}/>Adicionar imagens<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => setFiles(current => [...current, ...Array.from(event.target.files || [])].slice(0, 8 - photos.length))}/></label>{(photos.length > 0 || files.length > 0) && <div className="ecom-image-thumbs">{photos.map(url => <div key={url}><img src={url} alt="Imagem cadastrada"/><button type="button" onClick={() => setPhotos(current => current.filter(item => item !== url))}><X size={13}/></button></div>)}{files.map((file, index) => <div key={file.name + '-' + index}><img src={previews[index]} alt={file.name}/><button type="button" onClick={() => setFiles(current => current.filter((_, item) => item !== index))}><X size={13}/></button></div>)}</div>}</div>
      {formError && <p className="ecom-form-error">{formError}</p>}
      <footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={close}>Cancelar</button><button className="ecom-button" disabled={busy || uploading}>{uploading ? 'Enviando imagens…' : busy ? 'Salvando…' : <><Check size={16}/>Salvar produto</>}</button></footer>
    </form>
  </Dialog>;
}

function SupplierDialog({ supplier, busy, onClose, onSave }: { supplier: CommerceSupplier | null; busy: boolean; onClose: () => void; onSave: (supplier: Omit<CommerceSupplier, 'id'>) => void }) { return <Dialog title={supplier ? 'Editar fornecedor' : 'Novo fornecedor'} onClose={onClose}><form className="ecom-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); onSave({ name: String(form.get('name') || '').trim(), contact: String(form.get('contact') || ''), email: String(form.get('email') || ''), phone: String(form.get('phone') || ''), taxId: String(form.get('taxId') || ''), leadDays: Math.max(0, Number(form.get('leadDays')) || 0), minimumOrderCents: cents(String(form.get('minimum') || '0')), notes: String(form.get('notes') || ''), createdAt: supplier?.createdAt || Date.now(), updatedAt: Date.now() }); }}><label className="ecom-field"><span>Nome ou razão social *</span><input name="name" required defaultValue={supplier?.name} autoFocus/></label><div className="ecom-form-grid"><label className="ecom-field"><span>Contato</span><input name="contact" defaultValue={supplier?.contact}/></label><label className="ecom-field"><span>CNPJ / CPF</span><input name="taxId" defaultValue={supplier?.taxId}/></label><label className="ecom-field"><span>Telefone / WhatsApp</span><input name="phone" defaultValue={supplier?.phone}/></label><label className="ecom-field"><span>E-mail</span><input name="email" type="email" defaultValue={supplier?.email}/></label><label className="ecom-field"><span>Prazo médio (dias)</span><input name="leadDays" type="number" min="0" defaultValue={supplier?.leadDays || 0}/></label><label className="ecom-field"><span>Pedido mínimo (R$)</span><input name="minimum" inputMode="decimal" defaultValue={supplier ? (supplier.minimumOrderCents / 100).toFixed(2).replace('.', ',') : ''}/></label></div><label className="ecom-field"><span>Observações e condições</span><textarea name="notes" rows={3} defaultValue={supplier?.notes}/></label><footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy}><Check size={16}/>{busy ? 'Salvando…' : 'Salvar fornecedor'}</button></footer></form></Dialog>; }

function PurchaseDialog({ products, suppliers, busy, onClose, onSave }: { products: CommerceProduct[]; suppliers: CommerceSupplier[]; busy: boolean; onClose: () => void; onSave: (purchase: Omit<PurchaseOrder, 'id'>) => void }) { const [supplierId, setSupplierId] = useState(suppliers[0]?.id || ''); const [lines, setLines] = useState<{ productId: string; variantId: string; qtyOrdered: number; unitCostCents: number }[]>([{ productId: products[0]?.id || '', variantId: products[0]?.variants[0]?.id || '', qtyOrdered: 1, unitCostCents: products[0]?.variants[0]?.costCents || 0 }]); return <Dialog title="Nova compra" onClose={onClose} wide><form className="ecom-form" onSubmit={event => { event.preventDefault(); const supplier = suppliers.find(item => item.id === supplierId); if (!supplier) return; const form = new FormData(event.currentTarget); const formattedLines = lines.map(line => { const product = products.find(item => item.id === line.productId)!; const variant = product.variants.find(item => item.id === line.variantId)!; return { ...line, sku: variant.sku, productName: product.name, qtyReceived: 0 }; }); onSave({ supplierId, supplierName: supplier.name, status: 'ordered', lines: formattedLines, freightCents: cents(String(form.get('freight') || '0')), notes: String(form.get('notes') || ''), createdAt: Date.now(), updatedAt: Date.now() }); }}><div className="ecom-form-grid"><label className="ecom-field"><span>Fornecedor *</span><HubSelect required value={supplierId} onChange={event => setSupplierId(event.target.value)}>{suppliers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect></label><label className="ecom-field"><span>Frete da compra (R$)</span><input name="freight" inputMode="decimal" placeholder="0,00"/></label></div><div className="ecom-dialog-subhead"><div><h3>Itens da compra</h3><p>A entrada no estoque ocorre no recebimento.</p></div><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" onClick={() => { const product = products[0]; if (product) setLines(items => [...items, { productId: product.id, variantId: product.variants[0].id, qtyOrdered: 1, unitCostCents: product.variants[0].costCents }]); }}>Adicionar item</button></div>{lines.map((line, index) => { const product = products.find(item => item.id === line.productId); return <div className="ecom-purchase-line" key={index}><HubSelect value={line.productId} onChange={event => { const selected = products.find(item => item.id === event.target.value); setLines(rows => rows.map((row, i) => i === index ? { ...row, productId: event.target.value, variantId: selected?.variants[0]?.id || '', unitCostCents: selected?.variants[0]?.costCents || 0 } : row)); }}>{products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect><HubSelect value={line.variantId} onChange={event => { const selectedVariant = product?.variants.find(variant => variant.id === event.target.value); setLines(rows => rows.map((row, i) => i === index ? { ...row, variantId: event.target.value, unitCostCents: selectedVariant?.costCents || 0 } : row)); }}>{product?.variants.map(variant => <option value={variant.id} key={variant.id}>{variant.sku} · {variant.color} {variant.size}</option>)}</HubSelect><input aria-label="Quantidade" type="number" min="1" value={line.qtyOrdered} onChange={event => setLines(rows => rows.map((row, i) => i === index ? { ...row, qtyOrdered: Math.max(1, Number(event.target.value)) } : row))}/><input aria-label="Custo unitário (R$)" type="number" required min="0" step="0.01" key={line.variantId} defaultValue={line.unitCostCents/100} onChange={event=>setLines(rows=>rows.map((row,i)=>i===index?{...row,unitCostCents:cents(event.target.value)}:row))}/><button type="button" aria-label="Remover linha" onClick={() => setLines(rows => rows.length > 1 ? rows.filter((_, i) => i !== index) : rows)}><X size={15}/></button></div>; })}<label className="ecom-field"><span>Observações</span><textarea name="notes" rows={2} placeholder="Previsão de entrega, condição de pagamento…"/></label><footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy || !supplierId || !products.length}><Check size={16}/>{busy ? 'Salvando…' : 'Registrar compra'}</button></footer></form></Dialog>; }

function OrderDialog({ products, inventory, busy, onClose, onSave }: { products: CommerceProduct[]; inventory: InventoryItem[]; busy: boolean; onClose: () => void; onSave: (order: Omit<CommerceOrder, 'id'>) => void }) {
  const firstProduct = products[0], firstVariant = firstProduct?.variants[0];
  const [orderChannel, setOrderChannel] = useState(channelOptions[0].name);
  const [lines, setLines] = useState<{ productId: string; variantId: string; qty: number; unitCostCents: number; priceInput: string }[]>([{ productId: firstProduct?.id || '', variantId: firstVariant?.id || '', qty: 1, unitCostCents: firstVariant?.costCents || 0, priceInput: ((firstVariant ? priceForChannel(firstVariant, channelOptions[0].name) : 0) / 100).toFixed(2).replace('.', ',') }]);
  return <Dialog title="Registrar pedido" onClose={onClose} wide><form className="ecom-form" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const orderLines = lines.map(line => {
      const product = products.find(item => item.id === line.productId)!;
      const variant = product.variants.find(item => item.id === line.variantId)!;
      return { ...line, unitPriceCents: cents(line.priceInput), unitCostCents: product.salesModel === 'affiliate' ? 0 : line.unitCostCents, ...(product.salesModel === 'affiliate' ? { affiliateCommissionPercent: product.affiliateCommissionPercent || 0 } : {}), sku: variant.sku, productName: product.name };
    });
    const subtotal = orderLines.reduce((sum, line) => sum + line.qty * line.unitPriceCents, 0);
    const discount = cents(String(form.get('discount') || '0'));
    const shipping = cents(String(form.get('shipping') || '0'));
    onSave({
      code: 'HC-' + new Date().toISOString().slice(2, 10).replaceAll('-', '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      channel: String(form.get('channel') || 'Venda direta'),
      source: String(form.get('source') || '').trim(),
      campaign: String(form.get('campaign') || '').trim(),
      content: String(form.get('content') || '').trim(),
      customerName: String(form.get('customer') || '').trim(),
      customerContact: String(form.get('contact') || '').trim(),
      shippingAddress: String(form.get('address') || '').trim(),
      shippingMethod: String(form.get('shippingMethod') || 'Retirada'),
      status: 'awaiting_payment',
      lines: orderLines,
      subtotalCents: subtotal,
      discountCents: discount,
      shippingCents: shipping,
      totalCents: Math.max(0, subtotal - discount + shipping),
      notes: String(form.get('notes') || ''),
      trackingCode: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }}>
    <div className="ecom-form-grid">
      <label className="ecom-field"><span>Cliente (opcional)</span><input name="customer" placeholder="Nome para identificar o pedido"/></label>
      <label className="ecom-field"><span>Contato (opcional)</span><input name="contact" placeholder="Telefone ou e-mail"/></label>
      <label className="ecom-field"><span>Canal de venda</span><HubSelect name="channel" value={orderChannel} onChange={event => { setOrderChannel(event.target.value); setLines(rows => rows.map(line => { const item = products.find(product => product.id === line.productId)?.variants.find(variant => variant.id === line.variantId); return item ? { ...line, priceInput: (priceForChannel(item, event.target.value) / 100).toFixed(2).replace('.', ',') } : line; })); }}>{channelOptions.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}</HubSelect></label>
      <label className="ecom-field"><span>Forma de entrega</span><HubSelect name="shippingMethod"><option>Retirada</option><option>Entrega local</option><option>Correios</option><option>Transportadora</option><option>Frete por conta do vendedor</option></HubSelect></label>
      <label className="ecom-field"><span>Origem / UTM source</span><input name="source" placeholder="instagram, youtube, blog…"/></label>
      <label className="ecom-field"><span>Campanha / UTM campaign</span><input name="campaign" placeholder="nome da campanha"/></label>
      <label className="ecom-field ecom-field-span"><span>Conteúdo / UTM content</span><input name="content" placeholder="post, vídeo, criativo ou link de origem"/></label>
      <label className="ecom-field ecom-field-span"><span>Endereço / instruções de entrega (se aplicável)</span><textarea name="address" rows={2} placeholder="Preencha quando houver envio físico"/></label>
    </div>
    <div className="ecom-dialog-subhead"><div><h3>Itens do pedido</h3><p>Produtos próprios reservam estoque; produtos físicos afiliados registram a venda sem controlar o estoque do parceiro.</p></div><button type="button" className="ecom-button ecom-button-small ecom-button-secondary" onClick={() => { const item = products[0]; const variant = item?.variants[0]; if (item && variant) setLines(rows => [...rows, { productId: item.id, variantId: variant.id, qty: 1, unitCostCents: item.salesModel === 'affiliate' ? 0 : variant.costCents, priceInput: (priceForChannel(variant, orderChannel) / 100).toFixed(2).replace('.', ',') }]); }}><Plus size={14}/>Adicionar item</button></div>
    {lines.map((line, index) => {
      const product = products.find(item => item.id === line.productId);
      const variant = product?.variants.find(item => item.id === line.variantId);
      const available = product && variant ? availableForSale(product, variant.id, inventory, products) : 0;
      return <div className="ecom-order-line" key={index}>
        <HubSelect value={line.productId} onChange={event => { const selected = products.find(item => item.id === event.target.value); const item = selected?.variants[0]; setLines(rows => rows.map((row, i) => i === index ? { productId: event.target.value, variantId: item?.id || '', qty: 1, unitCostCents: item?.costCents || 0, priceInput: ((item ? priceForChannel(item, orderChannel) : 0) / 100).toFixed(2).replace('.', ',') } : row)); }}>
          {products.map(item => <option value={item.id} key={item.id}>{item.name} · {productTypeLabel(item.productType)}</option>)}
        </HubSelect>
        <HubSelect value={line.variantId} onChange={event => { const item = product?.variants.find(row => row.id === event.target.value); setLines(rows => rows.map((row, i) => i === index ? { ...row, variantId: event.target.value, unitCostCents: item?.costCents || 0, priceInput: ((item ? priceForChannel(item, orderChannel) : 0) / 100).toFixed(2).replace('.', ',') } : row)); }}>
          {product?.variants.map(item => <option value={item.id} key={item.id}>{item.sku || 'Padrão'} · {[item.color, item.size].filter(Boolean).join(' ') || 'opção padrão'}{tracksInventory(product) || product.productType === 'bundle' ? ' · ' + availableForSale(product, item.id, inventory, products) + ' disp.' : ''}</option>)}
        </HubSelect>
        <label><span>Qtd.</span><input type="number" min="1" max={product && (tracksInventory(product) || product.productType === 'bundle') ? Math.max(1, available) : 999999} value={line.qty} onChange={event => setLines(rows => rows.map((row, i) => i === index ? { ...row, qty: Math.max(1, Number(event.target.value)) } : row))}/></label>
        <label><span>Preço un. (R$)</span><input inputMode="decimal" value={line.priceInput} onChange={event => setLines(rows => rows.map((row, i) => i === index ? { ...row, priceInput: event.target.value } : row))}/></label>
        <b>{brl(line.qty * cents(line.priceInput))}</b>
        <button type="button" aria-label="Remover item" onClick={() => setLines(rows => rows.length > 1 ? rows.filter((_, i) => i !== index) : rows)}><X size={15}/></button>
      </div>;
    })}
    <div className="ecom-form-grid"><label className="ecom-field"><span>Desconto do pedido (R$)</span><input name="discount" inputMode="decimal" defaultValue="0,00"/></label><label className="ecom-field"><span>Frete cobrado (R$)</span><input name="shipping" inputMode="decimal" defaultValue="0,00"/></label></div>
    <label className="ecom-field"><span>Observações</span><textarea name="notes" rows={2}/></label>
    <div className="ecom-inline-note"><AlertTriangle size={15}/> Os pedidos são registrados no Hub; cobrança e publicação só serão ativadas ao conectar os canais.</div>
    <footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy || !products.length || lines.some(line => !line.productId || !line.variantId)}><Check size={16}/>{busy ? 'Criando pedido…' : 'Criar pedido'}</button></footer>
  </form></Dialog>;
}
function availableForSale(product: CommerceProduct, variantId: string, inventory: InventoryItem[], products: CommerceProduct[]) {
  if (product.productType === 'bundle') {
    const components = product.bundleComponents || [];
    if (!components.length) return 0;
    return Math.min(...components.map(component => {
      const item = products.find(row => row.id === component.productId);
      const stock = inventory.find(row => row.productId === component.productId && row.variantId === component.variantId);
      return item && tracksInventory(item) ? Math.floor(Math.max(0, (stock?.onHand || 0) - (stock?.reserved || 0) - (stock ? expired(stock) : 0)) / Math.max(1, component.quantity)) : Infinity;
    }));
  }
  if (!tracksInventory(product)) return 999999;
  const stock = inventory.find(row => row.productId === product.id && row.variantId === variantId);
  return Math.max(0, (stock?.onHand || 0) - (stock?.reserved || 0) - (stock ? expired(stock) : 0));
}

function StockAdjustDialog({ selected, busy, onClose, onSave }: { selected: { product: CommerceProduct; variant: VariantStock; stock: InventoryItem }; busy: boolean; onClose: () => void; onSave: (delta: number, note: string, location: string) => void }) { return <Dialog title="Ajustar estoque" onClose={onClose}><form className="ecom-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); onSave(Number(form.get('delta')), String(form.get('note') || ''), String(form.get('location') || '')); }}><div className="ecom-stock-adjust-summary"><b>{selected.product.name}</b><span>{selected.variant.sku} · {[selected.variant.color, selected.variant.size].filter(Boolean).join(' / ')}</span><strong>{selected.stock.onHand} físicos · {selected.stock.reserved} reservados</strong></div><label className="ecom-field"><span>Ajuste de unidades (+ entrada, − perda; 0 altera só o local)</span><input type="number" name="delta" step="1" placeholder="Ex.: 5, -1 ou 0 para alterar apenas o local" autoFocus/></label><label className="ecom-field"><span>Localização</span><input name="location" defaultValue={selected.stock.location} placeholder="Casa · Estante A · Caixa 03"/></label><label className="ecom-field"><span>Motivo do ajuste</span><input name="note" placeholder="Contagem física, avaria, devolução…"/></label><p className="ecom-form-hint">O saldo não pode ficar abaixo do estoque reservado. Alterações de saldo e localização entram no histórico.</p><footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy}><Check size={16}/>Salvar ajuste</button></footer></form></Dialog>; }
function ReceiveDialog({ purchase, busy, onClose, onSave }: { purchase: PurchaseOrder; busy: boolean; onClose: () => void; onSave: (quantities: Record<string, number>) => void }) { const [quantities, setQuantities] = useState(() => Object.fromEntries(purchase.lines.map(line => [line.variantId, line.qtyOrdered - line.qtyReceived]))); return <Dialog title="Receber compra" onClose={onClose}><form className="ecom-form" onSubmit={event => { event.preventDefault(); onSave(quantities); }}><p className="ecom-form-hint">Informe as unidades que chegaram agora. Só as quantidades recebidas entram no saldo físico.</p>{purchase.lines.map(line => <label className="ecom-receive-row" key={line.variantId}><span><b>{line.productName}</b><small>{line.sku} · faltam receber {line.qtyOrdered - line.qtyReceived}</small></span><input aria-label={`Receber ${line.sku}`} type="number" min="0" max={line.qtyOrdered - line.qtyReceived} value={quantities[line.variantId] ?? 0} onChange={event => setQuantities(current => ({ ...current, [line.variantId]: Math.max(0, Number(event.target.value)) }))}/></label>)}<footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy}><Check size={16}/>Confirmar recebimento</button></footer></form></Dialog>; }

function ReturnDialog({ order, busy, onClose, onSave }: { order: CommerceOrder; busy: boolean; onClose: () => void; onSave: (details: NonNullable<CommerceOrder['returnDetails']>) => void }) {
  return <Dialog title="Registrar devolução" onClose={onClose}><form className="ecom-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); const reason = String(form.get('reason') || '').trim(); if (!reason) return; onSave({ reason, condition: String(form.get('condition') || 'not_applicable') as NonNullable<CommerceOrder['returnDetails']>['condition'], refundCents: Math.max(0, cents(String(form.get('refund') || '0'))), note: String(form.get('note') || '').trim(), processedAt: Date.now() }); }}><div className="ecom-return-summary"><b>Pedido {order.code}</b><span>Total registrado: {brl(order.totalCents)}</span><span>O reembolso pode ser total ou parcial.</span></div><label className="ecom-field"><span>Motivo da devolução *</span><HubSelect name="reason" required><option value="">Selecione</option><option>Desistência</option><option>Produto com defeito</option><option>Item incorreto</option><option>Entrega atrasada</option><option>Problema com produto físico</option><option>Outro</option></HubSelect></label><label className="ecom-field"><span>Condição do item</span><HubSelect name="condition"><option value="resellable">Pode voltar ao estoque vendável</option><option value="damaged">Avariado, não revendável</option><option value="not_applicable">Reembolso sem retorno físico</option></HubSelect></label><label className="ecom-field"><span>Valor reembolsado (R$)</span><input name="refund" type="number" min="0" max={(order.totalCents / 100).toFixed(2)} step="0.01" defaultValue={(order.totalCents / 100).toFixed(2)}/></label><label className="ecom-field"><span>Observações</span><textarea name="note" rows={2} placeholder="Condição recebida, número de protocolo ou detalhe do caso"/></label><footer className="ecom-dialog-actions"><button type="button" className="ecom-button ecom-button-secondary" onClick={onClose}>Cancelar</button><button className="ecom-button" disabled={busy}><Check size={16}/>Confirmar devolução</button></footer></form></Dialog>;
}

const connectorRows = [
  { name: 'Loja própria / checkout físico', group: 'Venda e pagamento', detail: 'Checkout com variantes, endereço de entrega, cálculo de frete, reserva e confirmação de pagamento.', needs: 'Definir plataforma ou checkout, domínio, política de frete e credenciais do provedor.' },
  { name: 'WhatsApp', group: 'Venda e atendimento', detail: 'Entrada de pedidos e atualização de conversa vinculada ao pedido.', needs: 'Evolution API na VPS, número configurado, webhook assinado e mapeamento de status.' },
  { name: 'Instagram e Facebook', group: 'Canais sociais', detail: 'Catálogo, links de produto e pedidos vindos de mensagens/loja social.', needs: 'Meta Business, permissões de catálogo e APIs autorizadas para a conta.' },
  { name: 'TikTok e Kwai', group: 'Canais sociais', detail: 'Vincular conteúdo, origem da venda e catálogo quando as APIs suportarem.', needs: 'Contas comerciais, elegibilidade local e conectores oficiais disponíveis.' },
  { name: 'Pinterest e Google', group: 'Descoberta', detail: 'Feeds de produto e atribuição das vendas por campanha/canal.', needs: 'Feed validado, domínio, Merchant Center e/ou conta comercial.' },
  { name: 'Marketplaces', group: 'Canais de venda', detail: 'Sincronização futura de anúncio, preço, disponibilidade e pedidos.', needs: 'Credenciais independentes de cada marketplace e resolução de conflitos de estoque.' },
  { name: 'Correios e transportadoras', group: 'Expedição', detail: 'Cotação, etiqueta, rastreio e atualização automática de entrega.', needs: 'Contrato/API, origem de postagem, dimensões e peso confiáveis por SKU.' },
  { name: 'Asaas', group: 'Pagamento', detail: 'A conta existente do Hub Financeiro pode servir de base para cobrança do checkout físico.', needs: 'Definir fluxo físico, confirmação de webhook e conciliação separada por pedido. Nenhuma cobrança física é iniciada nesta versão.' },
];
function ConnectorsPanel({ data }: { data: CommerceData }) {
  const active = data.products.filter(product => product.status === 'active');
  const readyForShowcase = active.filter(product => product.name.trim() && product.description.trim() && product.imageUrls.length > 0 && product.variants.some(variant => variant.priceCents > 0));
  const missing = active.length - readyForShowcase.length;
  const trackingProducts = active.filter(tracksInventory).length;
  const salesWithSource = data.orders.filter(order => order.source || order.campaign || order.content).length;
  return <section className="ecom-section">
    <div className="ecom-section-heading"><div><span className="ecom-eyebrow">CAMADA DE CONEXÕES</span><h2>Canais e integrações</h2><p>Prepare catálogo e regras sem credenciais fictícias. Conexões aparecem como inativas até uma autorização real.</p></div><span className="ecom-prepared-chip"><Cable size={15}/> Estrutura preparada</span></div>
    <div className="ecom-sync-readiness"><article><span>Itens ativos</span><b>{active.length}</b><small>{readyForShowcase.length} com descrição, imagem e preço para futura vitrine</small></article><article><span>Estoque monitorado</span><b>{trackingProducts}</b><small>Produtos com saldo físico controlado</small></article><article><span>Pedidos com origem</span><b>{salesWithSource}</b><small>No período, por data do pedido</small></article><article className={missing ? 'attention' : ''}><span>Revisar antes de publicar</span><b>{missing}</b><small>Itens ativos sem foto, descrição ou preço</small></article></div>
    <div className="ecom-inline-note"><AlertTriangle size={15}/> A comparação de preço e estoque entre Hub e marketplace será ativada depois de conectar as contas. Esta tela não inventa status de sincronização nem publica nada agora.</div>
    <div className="ecom-connector-grid">{connectorRows.map(row => <details className="ecom-connector-card" key={row.name}><summary><span className="ecom-connector-icon"><ExternalLink size={17}/></span><span className="ecom-connector-title"><small>{row.group}</small><b>{row.name}</b></span><span className="ecom-connector-status"><i/>Não conectado</span></summary><div className="ecom-connector-details"><p>{row.detail}</p><div><b>Para ativar</b><span>{row.needs}</span></div></div></details>)}</div>
  </section>;
}

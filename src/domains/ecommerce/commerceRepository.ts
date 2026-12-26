import { moveToTrash } from '@/shared/growth/recoveryClient';
import {logPrices} from './catalog19';
import {consumeLots,expired,validateLayout} from './warehouse';
import { addDoc, collection, doc, getDocs, orderBy, query, runTransaction, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { CommerceChannelSettings, CommerceOrder, CommerceProduct, CommerceStoreLink, CommerceSupplier, InventoryItem, InventoryMovement, PurchaseOrder, VariantStock } from './contracts';
import { tracksInventory } from './contracts';

const root = (orgId: string, name: string) => collection(db, 'organizations', orgId, name);
const inventoryId = (productId: string, variantId: string) => `${productId}__${variantId}`;
const stamp = () => Date.now();

export async function saveProduct(orgId: string, product: Omit<CommerceProduct, 'id'>, existingId?: string, newId?: string) {
  const inventoryTracked = tracksInventory(product as CommerceProduct);
  if (existingId) {
    const productRef = doc(root(orgId, 'ecommerce_products'), existingId);
    await runTransaction(db, async tx => {
      const oldProduct = await tx.get(productRef);
      const refs = product.variants.map(variant => doc(root(orgId, 'ecommerce_inventory'), inventoryId(existingId, variant.id)));
      const nextIds = new Set(product.variants.map(variant => variant.id));
      const removed = (Array.isArray(oldProduct.data()?.variants) ? oldProduct.data()?.variants as VariantStock[] : []).filter(variant => !nextIds.has(variant.id));
      const removedRefs = removed.map(variant => doc(root(orgId, 'ecommerce_inventory'), inventoryId(existingId, variant.id)));
      const [snapshots, removedSnapshots] = await Promise.all([
        Promise.all(refs.map(ref => tx.get(ref))),
        Promise.all(removedRefs.map(ref => tx.get(ref))),
      ]);
      if (!inventoryTracked && snapshots.some(snapshot => snapshot.exists() && ((Number(snapshot.data().onHand) || 0) > 0 || (Number(snapshot.data().reserved) || 0) > 0))) {
        throw new Error('Zere o estoque e libere reservas antes de transformar este produto em item sem controle de estoque.');
      }
      if (removedSnapshots.some(snapshot => snapshot.exists() && ((Number(snapshot.data().onHand) || 0) > 0 || (Number(snapshot.data().reserved) || 0) > 0))) {
        throw new Error('Esta variante ainda tem unidades físicas ou reservadas. Zere o saldo antes de removê-la.');
      }
      tx.update(productRef, { ...product, priceHistory: logPrices(oldProduct.data() as CommerceProduct,product.variants,stamp()), updatedAt: stamp() });
      if (inventoryTracked) snapshots.forEach((snapshot, index) => { if (!snapshot.exists()) tx.set(refs[index], { productId: existingId, variantId: product.variants[index].id, onHand: 0, reserved: 0, location: '', createdAt: stamp(), updatedAt: stamp() }); });
    });
    return existingId;
  }
  const ref = newId ? doc(root(orgId, 'ecommerce_products'), newId) : doc(root(orgId, 'ecommerce_products'));
  const batch = writeBatch(db);
  batch.set(ref, { ...product, priceHistory: logPrices(undefined,product.variants,stamp()), createdAt: stamp(), updatedAt: stamp() });
  if (inventoryTracked) for (const variant of product.variants) batch.set(doc(root(orgId, 'ecommerce_inventory'), inventoryId(ref.id, variant.id)), { productId: ref.id, variantId: variant.id, onHand: 0, reserved: 0, location: '', createdAt: stamp(), updatedAt: stamp() });
  await batch.commit();
  return ref.id;
}
export async function removeProduct(orgId: string, productId: string, inventory: InventoryItem[]) {
  if (inventory.some(item => item.productId === productId && (item.onHand !== 0 || item.reserved !== 0))) throw new Error('Zere ou transfira o estoque antes de arquivar este produto.');
  await updateDoc(doc(root(orgId, 'ecommerce_products'), productId), { status: 'archived', updatedAt: stamp() });
}
export async function saveSupplier(orgId: string, supplier: Omit<CommerceSupplier, 'id'>, existingId?: string) {
  if (existingId) { await updateDoc(doc(root(orgId, 'ecommerce_suppliers'), existingId), { ...supplier, updatedAt: stamp() }); return existingId; }
  return (await addDoc(root(orgId, 'ecommerce_suppliers'), { ...supplier, createdAt: stamp(), updatedAt: stamp() })).id;
}
export async function saveChannelSettings(orgId: string, settings: CommerceChannelSettings) {
  const safeId = settings.id.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  if (!safeId || !settings.name.trim()) throw new Error('Informe um nome válido para o canal.');
  const percentages = [settings.marketplacePercent, settings.paymentPercent, settings.taxPercent, settings.returnRatePercent];
  if (percentages.some(value => !Number.isFinite(value) || value < 0 || value > 100)) throw new Error('As taxas devem ficar entre 0 e 100%.');
  if ([settings.packingCents, settings.shippingSubsidyCents].some(value => !Number.isFinite(value) || value < 0)) throw new Error('Os custos fixos não podem ser negativos.');
  const ref = doc(root(orgId, 'ecommerce_channel_settings'), safeId);
  await setDoc(ref, { ...settings, id: safeId, name: settings.name.trim(), createdAt: stamp(), updatedAt: stamp() }, { merge: true });
}
export async function saveStoreLink(orgId: string, store: Omit<CommerceStoreLink, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) {
  const name = store.name.trim();
  if (!name) throw new Error('Informe um nome para a loja.');
  const safeUrl = (value: string) => {
    const url = value.trim();
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      return parsed.toString();
    } catch {
      throw new Error('Use um endereço válido começando com https:// ou http://.');
    }
  };
  const storefrontUrl = safeUrl(store.storefrontUrl);
  const adminUrl = safeUrl(store.adminUrl);
  if (!storefrontUrl && !adminUrl) throw new Error('Informe o link público da loja ou o link do painel.');
  const payload = { ...store, name, storefrontUrl, adminUrl, notes: store.notes.trim(), integrationStatus: existingId ? store.integrationStatus : 'not_connected', updatedAt: stamp() };
  if (existingId) {
    await updateDoc(doc(root(orgId, 'ecommerce_store_links'), existingId), payload);
    return existingId;
  }
  const ref = doc(root(orgId, 'ecommerce_store_links'));
  await setDoc(ref, { ...payload, id: ref.id, createdAt: stamp() });
  return ref.id;
}
export async function getStoreLinks(orgId: string): Promise<CommerceStoreLink[]> {
  const result = await getDocs(query(root(orgId, 'ecommerce_store_links'), orderBy('createdAt', 'desc')));
  return result.docs.map(item => ({ ...item.data(), id: item.id }) as CommerceStoreLink);
}
export async function deleteStoreLink(orgId: string, storeId: string) {
  await moveToTrash(orgId,'ecommerce_store_links',storeId);
}
export async function createPurchase(orgId: string, purchase: Omit<PurchaseOrder, 'id'>) {
  return (await addDoc(root(orgId, 'ecommerce_purchases'), purchase)).id;
}
export async function receivePurchase(orgId: string, purchase: PurchaseOrder, receivedByVariant: Record<string, number>) {
  const purchaseRef = doc(root(orgId, 'ecommerce_purchases'), purchase.id);
  await runTransaction(db, async tx => {
    const purchaseSnap = await tx.get(purchaseRef);
    if (!purchaseSnap.exists()) throw new Error('A compra não existe mais. Atualize a lista e tente novamente.');
    const currentPurchase = { id: purchaseSnap.id, ...purchaseSnap.data() } as PurchaseOrder;
    if (currentPurchase.status === 'cancelled' || currentPurchase.status === 'received') throw new Error('Esta compra não aceita novos recebimentos.');
    const invRefs = currentPurchase.lines.map(line => doc(root(orgId, 'ecommerce_inventory'), inventoryId(line.productId, line.variantId)));
    const productRefs = [...new Set(currentPurchase.lines.map(line => line.productId))].map(id => doc(root(orgId, 'ecommerce_products'), id));
    const [inventorySnaps, productSnaps] = await Promise.all([
      Promise.all(invRefs.map(ref => tx.get(ref))),
      Promise.all(productRefs.map(ref => tx.get(ref))),
    ]);
    const productData = new Map(productSnaps.filter(snap => snap.exists()).map(snap => [snap.id, (Array.isArray(snap.data().variants) ? snap.data().variants : []) as VariantStock[]]));
    const lines = currentPurchase.lines.map(line => {
      const quantity = Math.max(0, Math.min(line.qtyOrdered - line.qtyReceived, Math.floor(receivedByVariant[line.variantId] ?? 0)));
      return { ...line, quantity };
    });
    if (!lines.some(line => line.quantity > 0)) throw new Error('Informe ao menos uma unidade recebida.');
    const totalOrdered = Math.max(1, currentPurchase.lines.reduce((sum, line) => sum + line.qtyOrdered, 0));
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i], snap = inventorySnaps[i];
      if (!line.quantity) continue;
      const previous = snap.exists() ? Number(snap.data().onHand) || 0 : 0;
      const allocationBefore = Math.round(currentPurchase.freightCents * line.qtyReceived / totalOrdered);
      const allocationAfter = Math.round(currentPurchase.freightCents * (line.qtyReceived + line.quantity) / totalOrdered);
      const landedFreight = allocationAfter - allocationBefore;
      const incomingCost = line.unitCostCents * line.quantity + landedFreight;
      const variants = productData.get(line.productId) || [];
      const variantIndex = variants.findIndex(variant => variant.id === line.variantId);
      if (variantIndex < 0) throw new Error(`A variante ${line.sku} não existe mais no catálogo.`);
      const oldCost = Math.max(0, Number(variants[variantIndex].costCents) || 0);
      const weightedCost = Math.round((previous * oldCost + incomingCost) / Math.max(1, previous + line.quantity));
      const updatedVariants = variants.map((variant, index) => index === variantIndex ? { ...variant, costCents: weightedCost } : variant);
      productData.set(line.productId, updatedVariants);
      tx.set(invRefs[i], { productId: line.productId, variantId: line.variantId, onHand: previous + line.quantity, reserved: snap.exists() ? Number(snap.data().reserved) || 0 : 0, location: snap.exists() ? String(snap.data().location || '') : '', createdAt: snap.exists() ? snap.data().createdAt : stamp(), updatedAt: stamp() }, { merge: true });
      const movement = doc(root(orgId, 'ecommerce_movements'));
      tx.set(movement, { productId: line.productId, variantId: line.variantId, sku: line.sku, kind: 'receipt', quantity: line.quantity, note: `Recebimento de compra ${purchase.id}; frete alocado: ${landedFreight} centavos`, referenceId: purchase.id, createdAt: stamp() });
    }
    for (const [productId, variants] of productData) tx.update(doc(root(orgId, 'ecommerce_products'), productId), { variants, updatedAt: stamp() });
    const nextLines = currentPurchase.lines.map(line => ({ ...line, qtyReceived: line.qtyReceived + (lines.find(x => x.variantId === line.variantId)?.quantity || 0) }));
    const complete = nextLines.every(line => line.qtyReceived >= line.qtyOrdered);
    tx.update(purchaseRef, { lines: nextLines, status: complete ? 'received' : 'partial', updatedAt: stamp() });
  });
}
export async function createCommerceOrder(orgId: string, order: Omit<CommerceOrder, 'id'>, products: CommerceProduct[]) {
  const orderRef = doc(root(orgId, 'ecommerce_orders'));
  const productById = new Map(products.map(product => [product.id, product]));
  const orderWithInventorySnapshot = { ...order, lines: order.lines.map(line => {
    const product = productById.get(line.productId);
    if (!product) throw new Error('Um produto deste pedido não existe mais no catálogo.');
    const variant = product.variants.find(item => item.id === line.variantId);
    if (!variant) throw new Error(`A variante do produto ${product.name} não existe mais.`);
    if (product.productType === 'bundle' && !(product.bundleComponents || []).length) throw new Error(`O kit ${product.name} não tem componentes cadastrados.`);
    if (product.productType === 'bundle' && (product.bundleComponents || []).some(component => { const child = productById.get(component.productId); return !child || !tracksInventory(child) || !child.variants.some(item => item.id === component.variantId) || component.quantity < 1; })) throw new Error(`Revise os componentes físicos do kit ${product.name} antes de vender.`);
    const components = product.productType === 'bundle' ? (product.bundleComponents || []).flatMap(component => {
      const componentProduct = productById.get(component.productId);
      const componentVariant = componentProduct?.variants.find(item => item.id === component.variantId);
      return componentProduct && componentVariant && tracksInventory(componentProduct) ? [{ productId: componentProduct.id, variantId: componentVariant.id, sku: componentVariant.sku, qty: line.qty * Math.max(1, component.quantity) }] : [];
    }) : tracksInventory(product) ? [{ productId: product.id, variantId: variant.id, sku: variant.sku, qty: line.qty }] : [];
    if (product.productType === 'bundle' && !components.length) throw new Error(`O kit ${product.name} precisa ter ao menos um componente com estoque controlado.`);
    return { ...line, inventoryComponents: components };
  }) };
  await runTransaction(db, async tx => {
    const quantities = new Map<string, { productId: string; variantId: string; sku: string; qty: number }>();
    for (const line of orderWithInventorySnapshot.lines) for (const component of line.inventoryComponents || []) {
      const key = inventoryId(component.productId, component.variantId), current = quantities.get(key);
      quantities.set(key, { productId: component.productId, variantId: component.variantId, sku: component.sku, qty: (current?.qty || 0) + component.qty });
    }
    const stockLines = [...quantities.values()];
    const invRefs = stockLines.map(line => doc(root(orgId, 'ecommerce_inventory'), inventoryId(line.productId, line.variantId)));
    const snaps = await Promise.all(invRefs.map(ref => tx.get(ref)));
    for (let i = 0; i < stockLines.length; i++) {
      const line = stockLines[i], snap = snaps[i];
      if (!snap.exists()) throw new Error('Estoque ausente para ' + line.sku + '. Atualize o catálogo antes de vender.');
      const onHand = Number(snap.data().onHand) || 0;
      const reserved = Number(snap.data().reserved) || 0;
      const available = onHand - reserved - expired(snap.data());
      if (available < line.qty) throw new Error(`Estoque insuficiente para ${line.sku}. Disponível: ${Math.max(0,available)}.`);
      tx.set(invRefs[i], { productId: line.productId, variantId: line.variantId, onHand, reserved: reserved + line.qty, location: snap.exists() ? String(snap.data().location || '') : '', createdAt: snap.exists() ? snap.data().createdAt : stamp(), updatedAt: stamp() }, { merge: true });
    }
    const createdAt = stamp();
    tx.set(orderRef, { ...orderWithInventorySnapshot, createdAt, updatedAt: createdAt,
      ...(order.status === 'paid' ? { paidAt: createdAt } : {}),
    });
  });
  return orderRef.id;
}
export async function updateOrderStatus(orgId: string, order: CommerceOrder, nextStatus: CommerceOrder['status'], trackingCode?: string, returnDetails?: CommerceOrder['returnDetails']) {
  const orderRef = doc(root(orgId, 'ecommerce_orders'), order.id);
  const allowedTransitions: Record<CommerceOrder['status'], CommerceOrder['status'][]> = {
    awaiting_payment: ['paid', 'cancelled'], paid: ['picking', 'cancelled'], picking: ['shipped', 'cancelled'],
    shipped: ['delivered', 'returned'], delivered: ['returned'], cancelled: [], returned: [],
  };
  if (!allowedTransitions[order.status].includes(nextStatus)) throw new Error('Esta mudança de status não é válida para o pedido atual. Atualize a tela e tente novamente.');
  const releasing = nextStatus === 'cancelled';
  const consuming = nextStatus === 'shipped';
  const returning = nextStatus === 'returned';
  await runTransaction(db, async tx => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists() || orderSnap.data().status !== order.status) throw new Error('O pedido foi atualizado em outra tela. Atualize e confira o status.');
    if (!releasing && !consuming && !returning) {
      tx.update(orderRef, { status: nextStatus, ...(nextStatus === 'paid' ? { paidAt: stamp() } : {}), ...(trackingCode !== undefined ? { trackingCode: trackingCode.trim() } : {}), updatedAt: stamp() });
      return;
    }
    const quantities = new Map<string, { productId: string; variantId: string; sku: string; qty: number }>();
    for (const line of order.lines) for (const component of line.inventoryComponents ?? [{ productId: line.productId, variantId: line.variantId, sku: line.sku, qty: line.qty }]) {
      const key = inventoryId(component.productId, component.variantId), current = quantities.get(key);
      quantities.set(key, { productId: component.productId, variantId: component.variantId, sku: component.sku, qty: (current?.qty || 0) + component.qty });
    }
    const stockLines = [...quantities.values()];
    const refs = stockLines.map(line => doc(root(orgId, 'ecommerce_inventory'), inventoryId(line.productId, line.variantId)));
    const snaps = await Promise.all(refs.map(ref => tx.get(ref)));
    for (let i = 0; i < stockLines.length; i++) {
      const line = stockLines[i], snap = snaps[i];
      if (!snap.exists()) throw new Error(`Estoque não encontrado para ${line.sku}.`);
      const stock = snap.data(), onHand = Number(stock.onHand) || 0, reserved = Number(stock.reserved) || 0;
      let trace = '';
      if (releasing) tx.update(refs[i], { reserved: Math.max(0, reserved - line.qty), updatedAt: stamp() });
      else if (returning && returnDetails?.condition === 'resellable') tx.update(refs[i], { onHand: onHand + line.qty, updatedAt: stamp() });
      else if (returning) { /* Damaged items are recorded but never returned to sellable stock. */ }
      else {
        if (reserved < line.qty || onHand < line.qty) throw new Error(`Reserva de estoque inconsistente para ${line.sku}.`);
        const pick=consumeLots({onHand,lots:stock.lots},line.qty);
        trace = pick.used.join(', ');
        tx.update(refs[i], { lots:pick.lots, reserved: reserved - line.qty, onHand: onHand - line.qty, updatedAt: stamp() });
      }
      const movement = doc(root(orgId, 'ecommerce_movements'));
      tx.set(movement, { productId: line.productId, variantId: line.variantId, sku: line.sku, kind: returning ? 'return' : releasing ? 'reservation_release' : 'sale', quantity: consuming ? -line.qty : returning && returnDetails?.condition === 'resellable' ? line.qty : 0, note: returning ? `Devolução do pedido ${order.code}; condição: ${returnDetails?.condition || 'não informada'}` : releasing ? `Liberação do pedido ${order.code}` : `Expedição do pedido ${order.code} · ${trace}`, referenceId: order.id, createdAt: stamp() });
    }
    tx.update(orderRef, { status: nextStatus, ...(trackingCode !== undefined ? { trackingCode: trackingCode.trim() } : {}), ...(returning ? { returnDetails: { ...(returnDetails || { reason: 'Não informado', condition: 'not_applicable', refundCents: 0, note: '' }), refundCents: Math.min(order.totalCents, Math.max(0, returnDetails?.refundCents || 0)), processedAt: stamp() }, refundCents: Math.min(order.totalCents, Math.max(0, returnDetails?.refundCents || 0)) } : {}), updatedAt: stamp() });
  });
}
export async function adjustStock(orgId: string, product: CommerceProduct, variant: VariantStock, delta: number, note: string, location: string) {
  if (!Number.isInteger(delta)) throw new Error('Informe uma quantidade inteira.');
  const ref = doc(root(orgId, 'ecommerce_inventory'), inventoryId(product.id, variant.id));
  await runTransaction(db, async tx => {
    const snap = await tx.get(ref), onHand = snap.exists() ? Number(snap.data().onHand) || 0 : 0, reserved = snap.exists() ? Number(snap.data().reserved) || 0 : 0;
    const currentLocation = snap.exists() ? String(snap.data().location || '') : '';
    if (delta === 0 && location.trim() === currentLocation) throw new Error('Informe uma mudança de quantidade ou de localização.');
    if (delta !== 0 && !note.trim()) throw new Error('Informe o motivo do ajuste de quantidade.');
    if (onHand + delta < reserved) throw new Error('O ajuste não pode ficar abaixo da quantidade reservada.');
    tx.set(ref, { productId: product.id, variantId: variant.id, onHand: onHand + delta, reserved, location, ...(delta<0?{lots:consumeLots({onHand,lots:snap.data()?.lots},-delta,true).lots}:{}), createdAt: snap.exists() ? snap.data().createdAt : stamp(), updatedAt: stamp() }, { merge: true });
    const movement = doc(root(orgId, 'ecommerce_movements'));
    tx.set(movement, { productId: product.id, variantId: variant.id, sku: variant.sku, kind: 'adjustment', quantity: delta, note: delta ? note.trim() : `Local atualizado: ${location.trim() || 'não definido'}`, referenceId: '', createdAt: stamp() });
  });
}
export async function cancelPurchase(orgId: string, purchase: PurchaseOrder) {
  if (purchase.status === 'received' || purchase.status === 'cancelled') throw new Error('Esta compra não pode ser cancelada.');
  await updateDoc(doc(root(orgId, 'ecommerce_purchases'), purchase.id), { status: 'cancelled', updatedAt: stamp() });
}

export async function saveLayout(org:string,stock:InventoryItem,location:string,slots:number,lots:NonNullable<InventoryItem['lots']>){
 const ref=doc(root(org,'ecommerce_inventory'),inventoryId(stock.productId,stock.variantId));
 await runTransaction(db,async tx=>{
 const snap=await tx.get(ref);
 if(!snap.exists()||snap.data().updatedAt!==stock.updatedAt)throw new Error('O saldo mudou. Consulte a posição novamente.');
 validateLayout(lots,slots,snap.data().onHand);
 tx.update(ref,{location:location.trim(),slots,lots,updatedAt:stamp()})
 })
}
export async function savePackaging(org:string,order:CommerceOrder,packaging:NonNullable<CommerceOrder['packaging']>){
 if(!packaging.name.trim()||!Number.isSafeInteger(packaging.quantity)||packaging.quantity<1||!Number.isSafeInteger(packaging.unitCostCents)||packaging.unitCostCents<0)throw new Error('Confira os dados da embalagem.')
 const ref=doc(root(org,'ecommerce_orders'),order.id)
 await runTransaction(db,async tx=>{
 const snap=await tx.get(ref)
 if(!snap.exists()||!['paid','picking'].includes(snap.data().status)||snap.data().updatedAt!==order.updatedAt)throw new Error('O pedido mudou. Confira a expedição.')
 tx.update(ref,{packaging,updatedAt:stamp()})
 })
}

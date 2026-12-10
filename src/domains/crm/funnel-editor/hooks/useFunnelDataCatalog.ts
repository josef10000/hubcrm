import { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, type Unsubscribe } from 'firebase/firestore';
import type { FunnelBlueprint, FunnelDataBinding, ICP, Offer } from '@/types';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { safeProductUrl } from '@/shared/products/productConfiguration';
import { funnelDataKey, type FunnelDataRecord, type FunnelDataSource } from '../data/catalogTypes';

type Raw = Record<string, unknown> & { id: string };
type CollectionName = 'ecommerce_products' | 'hubads_creatives' | 'content_publications' | 'supportRequests';
type DocumentCollection = CollectionName | 'offers' | 'icps' | 'funnels';
interface Subscription {
  rows: Raw[];
  ready: boolean;
  error?: string;
  truncated: boolean;
  listeners: Set<() => void>;
  stop?: Unsubscribe;
}
const rowLimit = 500;
const subscriptions = new Map<string, Subscription>();
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const money = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
const url = (value: unknown) => safeProductUrl(value) || undefined;

function retain(key: string, orgId: string, name: CollectionName, changed: () => void) {
  let subscription = subscriptions.get(key);
  if (!subscription) {
    subscription = { rows: [], ready: false, truncated: false, listeners: new Set() };
    subscriptions.set(key, subscription);
  }
  const current = subscription;
  current.listeners.add(changed);
  if (!current.stop) {
    current.stop = onSnapshot(query(collection(db, 'organizations', orgId, name), orderBy('createdAt', 'desc'), limit(rowLimit + 1)), snapshot => {
      current.rows = snapshot.docs.slice(0, rowLimit).map(document => ({ ...document.data(), id: document.id }));
      current.ready = true;
      current.error = undefined;
      current.truncated = snapshot.size > rowLimit;
      current.listeners.forEach(notify => notify());
    }, () => {
      current.rows = [];
      current.ready = false;
      current.error = 'Não foi possível carregar os registros. Confira a conexão e suas permissões.';
      current.listeners.forEach(notify => notify());
    });
  }
  return () => {
    current.listeners.delete(changed);
    if (!current.listeners.size) {
      current.stop?.();
      subscriptions.delete(key);
    }
  };
}

function retainDocument(key: string, orgId: string, name: DocumentCollection, id: string, changed: () => void) {
  let subscription = subscriptions.get(key);
  if (!subscription) {
    subscription = { rows: [], ready: false, truncated: false, listeners: new Set() };
    subscriptions.set(key, subscription);
  }
  const current = subscription;
  current.listeners.add(changed);
  if (!current.stop) {
    current.stop = onSnapshot(doc(db, 'organizations', orgId, name, id), snapshot => {
      current.rows = snapshot.exists() ? [{ ...snapshot.data(), id: snapshot.id }] : [];
      current.ready = true;
      current.error = undefined;
      current.listeners.forEach(notify => notify());
    }, () => {
      current.rows = [];
      current.ready = false;
      current.error = 'Não foi possível consultar o cadastro vinculado.';
      current.listeners.forEach(notify => notify());
    });
  }
  return () => {
    current.listeners.delete(changed);
    if (!current.listeners.size) { current.stop?.(); subscriptions.delete(key); }
  };
}
const documentCollections: Record<FunnelDataSource, DocumentCollection> = {
  offers: 'offers', commerce: 'ecommerce_products', affiliate: 'ecommerce_products', pages: 'funnels',
  funnels: 'funnels', creatives: 'hubads_creatives', channels: 'content_publications',
  publications: 'content_publications', tickets: 'supportRequests', icps: 'icps',
};

function pageImage(value: unknown) {
  const sections = object(value).sections;
  if (!Array.isArray(sections)) return undefined;
  return sections.map(section => url(object(section).imageUrl)).find(Boolean);
}

function boundRecords(source: FunnelDataSource, rows: Raw[], orgId: string): FunnelDataRecord[] {
  if (source === 'offers') return productRecords(rows as unknown as Offer[], orgId);
  if (source === 'icps') return rows.map(row => ({
    key: funnelDataKey(source, row.id), source, id: row.id, kind: 'icp', icp: row as unknown as ICP,
    title: text(row.name), description: [text(row.targetType), text(row.niche), text(row.pitchNotes)].filter(Boolean).join(' · '),
    targetPath: '/icp?icpId=' + encodeURIComponent(row.id), status: row.active === false ? 'inactive' : 'active',
  }));
  if (source === 'pages' || source === 'funnels') return rows.flatMap(row => {
    const page = row.category === 'sales_page' || row.category === 'quiz_funnel';
    if (page !== (source === 'pages')) return [];
    return [{ key: funnelDataKey(source, row.id), source, id: row.id, kind: page ? 'page' as const : 'funnel' as const,
      title: text(row.title), description: text(row.description), status: text(row.status), imageUrl: pageImage(row.pageQuizData),
      targetPath: (page ? '/funnels/page-quiz/' : row.category === 'vsl_script' ? '/funnels/vsl/' : '/funnels/') + encodeURIComponent(row.id) }];
  });
  return externalRecords(documentCollections[source] as CollectionName, rows).filter(record => record.source === source);
}

function productRecords(offers: readonly Offer[], orgId: string): FunnelDataRecord[] {
  return offers.map(offer => {
    const config = offer.productConfig;
    const ownCheckout = offer.active && ['CHECKOUT', 'BOTH'].includes(offer.displayContext || '') ? new URL('/checkout/' + encodeURIComponent(orgId) + '?offerId=' + encodeURIComponent(offer.id), window.location.origin).href : '';
    const links = [
      { label: 'Página de vendas', url: safeProductUrl(config?.salesPageUrl) },
      { label: 'Aplicativo', url: safeProductUrl(config?.appUrl) },
      { label: 'Checkout', url: safeProductUrl(config?.externalCheckoutUrl) || ownCheckout },
      { label: 'Obrigado', url: safeProductUrl(config?.thankYouUrl) },
      { label: 'Suporte', url: safeProductUrl(config?.supportUrl) },
    ].filter(link => link.url);
    return {
      key: funnelDataKey('offers', offer.id), source: 'offers', id: offer.id, kind: 'product', category: 'digital',
      title: offer.name, description: offer.description || '', price: money(offer.price), imageUrl: url(offer.logoUrl),
      url: links.find(link => link.label === 'Página de vendas')?.url || links.find(link => link.label === 'Aplicativo')?.url,
      links, planLabel: [config?.planName, offer.type === 'SUBSCRIPTION' ? config?.billingInterval === 'yearly' ? 'Anual' : 'Mensal' : 'Pagamento único'].filter(Boolean).join(' · '),
      targetPath: '/products?offerId=' + encodeURIComponent(offer.id), status: offer.active ? 'active' : 'inactive',
    };
  });
}

function commerceRecords(rows: Raw[]): FunnelDataRecord[] {
  return rows.flatMap(product => {
    const affiliate = product.salesModel === 'affiliate';
    const source = affiliate ? 'affiliate' as const : 'commerce' as const;
    const variants = Array.isArray(product.variants) ? product.variants.map(object) : [];
    const common = { source, id: product.id, kind: 'product' as const, category: affiliate ? 'affiliate' as const : 'physical' as const,
      description: text(product.description), status: text(product.status), targetPath: '/ecommerce?productId=' + encodeURIComponent(product.id),
      imageUrl: Array.isArray(product.imageUrls) ? url(product.imageUrls[0]) : undefined,
      url: affiliate ? url(product.affiliateUrl) : undefined,
      commissionRate: affiliate ? money(product.affiliateCommissionPercent) : undefined,
    };
    // A product without variants still exists, but has no invented price.
    if (!variants.length) return [{ ...common, key: funnelDataKey(source, product.id), title: text(product.name) }];
    return variants.filter(variant => text(variant.id)).map(variant => {
      const variantId = text(variant.id);
      const variantLabel = [text(variant.color), text(variant.size), text(variant.sku)].filter(Boolean).join(' · ');
      const price = money(variant.priceCents);
      return { ...common, key: funnelDataKey(source, product.id, variantId), variantId,
        title: text(product.name) + (variantLabel ? ' — ' + variantLabel : ''), price: price === undefined ? undefined : price / 100,
        imageUrl: url(variant.imageUrl) || common.imageUrl,
      };
    });
  });
}

function externalRecords(name: CollectionName, rows: Raw[]): FunnelDataRecord[] {
  const records: FunnelDataRecord[] = [];
  if (name === 'ecommerce_products') records.push(...commerceRecords(rows));
  if (name === 'hubads_creatives') {
    records.push(...rows.filter(row => row.origin === undefined || row.origin === 'own').map(row => ({ key: funnelDataKey('creatives', row.id), source: 'creatives' as const, id: row.id, kind: 'creative' as const,
      title: text(row.title), description: [text(row.headline), text(row.copyText), text(row.campaignName)].filter(Boolean).join(' · '),
      url: url(row.sourceUrl), imageUrl: Array.isArray(row.mediaUrls) ? url(row.mediaUrls[0]) : undefined,
      targetPath: '/hub-ads?creativeId=' + encodeURIComponent(row.id), status: text(row.status) })));
  }
  if (name === 'content_publications') {
    const channels = new Map<string, FunnelDataRecord>();
    for (const row of rows) {
      const channel = text(row.channel), profile = text(row.profile);
      const title = [channel, profile, text(row.published)].filter(Boolean).join(' · ');
      records.push({ key: funnelDataKey('publications', row.id), source: 'publications', id: row.id, kind: 'publication', title,
        description: text(row.niche), url: url(row.url), targetPath: '/operation-desk?view=distribution' });
      if (channel) {
        const profileKey = channel + ':' + profile;
        const id = row.id;
        if (!channels.has(profileKey)) channels.set(profileKey, { key: funnelDataKey('channels', id), source: 'channels', id, kind: 'channel', title: [channel, profile].filter(Boolean).join(' · '),
          description: 'Canal e perfil registrados nas publicações da operação.', targetPath: '/operation-desk?view=distribution' });
      }
    }
    records.push(...channels.values());
  }
  if (name === 'supportRequests') records.push(...rows.map(row => ({ key: funnelDataKey('tickets', row.id), source: 'tickets' as const, id: row.id, kind: 'ticket' as const,
    title: [text(row.category) || 'Atendimento', text(row.message).slice(0, 65)].filter(Boolean).join(' · '), description: text(row.message).slice(0, 500), status: text(row.status), targetPath: '/support' })));
  return records;
}

interface CatalogArguments {
  orgId: string | null | undefined;
  offers: readonly Offer[];
  icps: readonly ICP[];
  funnels: readonly FunnelBlueprint[];
  enabledSources?: readonly FunnelDataSource[];
  bindings?: readonly FunnelDataBinding[];
  offersReady?: boolean;
  icpsReady?: boolean;
  funnelsReady?: boolean;
}

export function useFunnelDataCatalog({ orgId, offers, icps, funnels, enabledSources = [], bindings = [], offersReady = true, icpsReady = true, funnelsReady = true }: CatalogArguments) {
  const scope = useOrgQueryScope();
  const validOrg = Boolean(orgId && scope.orgId === orgId && scope.uid);
  const canProducts = validOrg && scope.can('MANAGE_CLIENTS');
  const canCreatives = validOrg && (scope.can('MANAGE_CLIENTS') || scope.can('MANAGE_LEADS'));
  const canSettings = validOrg && scope.can('MANAGE_SETTINGS');
  const canSupport = validOrg && scope.can('MANAGE_SUPPORT');
  const requested = [...new Set(enabledSources)].sort().join(',');
  const [, render] = useState(0);
  const active = useMemo(() => {
    const enabled = new Set(requested.split(','));
    const list: Array<{ collection: CollectionName; sources: FunnelDataSource[]; permitted: boolean }> = [
      { collection: 'ecommerce_products', sources: ['commerce', 'affiliate'], permitted: canSettings },
      { collection: 'hubads_creatives', sources: ['creatives'], permitted: canCreatives },
      { collection: 'content_publications', sources: ['channels', 'publications'], permitted: canSettings },
      { collection: 'supportRequests', sources: ['tickets'], permitted: canSupport },
    ];
    return list.filter(item => item.sources.some(source => enabled.has(source))).map(item => ({ ...item, key: `${orgId}:${scope.uid}:${item.collection}` }));
  }, [requested, orgId, scope.uid, canSettings, canCreatives, canSupport]);
  useEffect(() => {
    if (!orgId) return;
    const stops = active.filter(item => item.permitted).map(item => retain(item.key, orgId, item.collection, () => render(value => value + 1)));
    render(value => value + 1);
    return () => stops.forEach(stop => stop());
  }, [orgId, active]);

  const records: FunnelDataRecord[] = [];
  const loadedSources: FunnelDataSource[] = [];
  const errors: Partial<Record<FunnelDataSource, string>> = {};
  const truncatedSources: FunnelDataSource[] = [];
  if (requested.includes('offers') && !canProducts) errors.offers = 'Seu perfil não tem acesso aos produtos digitais.';
  if (requested.includes('icps') && !canCreatives) errors.icps = 'Seu perfil não tem acesso aos perfis de público.';
  if (canProducts && offersReady) { records.push(...productRecords(offers, orgId!)); loadedSources.push('offers'); }
  if (canCreatives && icpsReady) {
    records.push(...icps.map(icp => ({ key: funnelDataKey('icps', icp.id), source: 'icps' as const, id: icp.id, kind: 'icp' as const,
      icp, title: icp.name, description: [icp.targetType, icp.niche, icp.pitchNotes].filter(Boolean).join(' · '), targetPath: '/icp?icpId=' + encodeURIComponent(icp.id), status: icp.active === false ? 'inactive' : 'active' })));
    loadedSources.push('icps');
  }
  if (validOrg && funnelsReady) {
    for (const funnel of funnels) {
      if (!funnel.id) continue;
      const page = funnel.category === 'sales_page' || funnel.category === 'quiz_funnel';
      const source = page ? 'pages' as const : 'funnels' as const;
      records.push({ key: funnelDataKey(source, funnel.id), source, id: funnel.id, kind: page ? 'page' : 'funnel',
        title: funnel.title, description: funnel.description || '', status: funnel.status, imageUrl: pageImage(funnel.pageQuizData),
        targetPath: (page ? '/funnels/page-quiz/' : funnel.category === 'vsl_script' ? '/funnels/vsl/' : '/funnels/') + encodeURIComponent(funnel.id) });
    }
    loadedSources.push('funnels', 'pages');
  }
  let loading = false;
  for (const item of active) {
    if (!item.permitted) { item.sources.forEach(source => { errors[source] = 'Seu perfil não tem acesso a este cadastro.'; }); continue; }
    const state = subscriptions.get(item.key);
    if (!state || (!state.ready && !state.error)) { loading = true; continue; }
    if (state.error) { item.sources.forEach(source => { errors[source] = state.error; }); continue; }
    loadedSources.push(...item.sources);
    if (state.truncated) item.sources.forEach(source => { truncatedSources.push(source); errors[source] = `Mostrando os ${rowLimit} registros mais recentes. Um vínculo antigo pode estar fora desta lista.`; });
    records.push(...externalRecords(item.collection, state.rows));
  }
  const sourcePermissions: Record<FunnelDataSource, boolean> = { offers: canProducts, commerce: canSettings, affiliate: canSettings, pages: validOrg, funnels: validOrg, creatives: canCreatives, channels: canSettings, icps: canCreatives, tickets: canSupport, publications: canSettings };
  const documentRequests = [...new Map(bindings.filter(binding =>
    Object.hasOwn(documentCollections, binding.source) &&
    sourcePermissions[binding.source] &&
    binding.id && !binding.id.includes('/') && binding.id.length <= 500
  ).map(binding => {
    const name = documentCollections[binding.source];
    const key = `${orgId}:${scope.uid}:doc:${name}:${binding.id}`;
    return [binding.source + ':' + binding.id, { key, name, id: binding.id, source: binding.source }];
  })).values()];
  const requestKey = JSON.stringify([...new Map(documentRequests.map(({ key, name, id }) => [key, { key, name, id }])).values()].sort((a, b) => a.key.localeCompare(b.key)));
  useEffect(() => {
    if (!orgId) return;
    const requests = JSON.parse(requestKey) as Array<{ key: string; name: DocumentCollection; id: string }>;
    const stops = requests.map(request => retainDocument(request.key, orgId, request.name, request.id, () => render(value => value + 1)));
    if (stops.length) render(value => value + 1);
    return () => stops.forEach(stop => stop());
  }, [requestKey, orgId]);
  const pendingSources = new Set<FunnelDataSource>();
  for (const request of documentRequests) {
    // The exact document is authoritative, including deletion; stale list rows must disappear.
    for (let index = records.length - 1; index >= 0; index--) {
      if (records[index].source === request.source && records[index].id === request.id) records.splice(index, 1);
    }
    const state = subscriptions.get(request.key);
    if (!state || (!state.ready && !state.error)) { pendingSources.add(request.source); loading = true; continue; }
    if (state.error) { pendingSources.add(request.source); errors[request.source] = state.error; continue; }
    records.push(...boundRecords(request.source, state.rows, orgId!));
    loadedSources.push(request.source);
  }
  return { records, loading, errors, loadedSources: [...new Set(loadedSources)].filter(source => !pendingSources.has(source)), truncatedSources };
}

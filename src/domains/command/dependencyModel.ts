import type { Offer } from '../../../shared/types';

export interface DependencyAsset { id: string; name: string; kind: string; url?: string; productIds?: string[]; active?: boolean; archived?: boolean }
export interface DependencySite { id: string; name: string; url?: string; productId?: string; trackingEnabled?: boolean; archived?: boolean }
export interface Dependency { id: string; label: string; kind: string; href?: string; relationship: 'vínculo cadastrado' | 'domínio correspondente'; attention?: string }
function hostname(value?: string): string { try { return value ? new URL(value).hostname.toLowerCase() : ''; } catch { return ''; } }
export function dependenciesFor(offer: Offer, sites: DependencySite[], assets: DependencyAsset[]): Dependency[] {
  const result: Dependency[] = [];
  const config = offer.productConfig;
  if (config?.linkedFunnelId) result.push({ id: 'funnel:' + config.linkedFunnelId, label: 'Funil vinculado', kind: 'Funil', href: '/funnels/' + encodeURIComponent(config.linkedFunnelId), relationship: 'vínculo cadastrado' });
  const urls: [string, string, string?][] = [
    ['salesPageUrl', 'Página de vendas', config?.salesPageUrl], ['externalCheckoutUrl', 'Checkout externo', config?.externalCheckoutUrl],
    ['appUrl', 'Aplicativo', config?.appUrl], ['deliveryUrl', 'Entrega', config?.deliveryUrl], ['supportUrl', 'Atendimento', config?.supportUrl],
  ];
  for (const [key, label, value] of urls) if (value && hostname(value)) result.push({ id: 'url:' + key, label: label + ' · ' + hostname(value), kind: label, href: value, relationship: 'vínculo cadastrado' });
  for (const site of sites) if (!site.archived && site.productId === offer.id) result.push({ id: 'site:' + site.id, label: site.name, kind: 'Site', href: site.url, relationship: 'vínculo cadastrado', attention: site.trackingEnabled === false ? 'Rastreamento desligado' : undefined });
  for (const asset of assets) {
    if (asset.archived) continue;
    const explicit = asset.productIds?.includes(offer.id);
    const inferred = !explicit && ['domain', 'website', 'site'].includes(asset.kind) && !!hostname(asset.url) && urls.some(([, , value]) => hostname(value) === hostname(asset.url));
    if (explicit || inferred) result.push({ id: 'asset:' + asset.id, label: asset.name, kind: asset.kind, href: asset.url, relationship: explicit ? 'vínculo cadastrado' : 'domínio correspondente', attention: asset.active === false ? 'Ativo desativado' : undefined });
  }
  return result;
}

import snapshot from './data/b3-assets.json';

export interface CatalogAsset { ticker: string; name: string; category: string }
export const catalogSource = { url: snapshot.source, license: snapshot.license, version: snapshot.version, licenseUrl: snapshot.licenseUrl };
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

/** Local autocomplete: never sends keystrokes to the quote provider. */
export function searchAssetCatalog(query: string): CatalogAsset[] {
  const prefix = normalize(query);
  if (!prefix) return [];
  return snapshot.assets.filter(asset => asset.ticker.startsWith(prefix) || normalize(asset.name).startsWith(prefix))
    .sort((a, b) => Number(b.ticker.startsWith(prefix)) - Number(a.ticker.startsWith(prefix)) || a.ticker.localeCompare(b.ticker))
    .slice(0, 30);
}

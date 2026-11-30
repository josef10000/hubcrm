import { describe, expect, it } from 'vitest';
import { searchAssetCatalog } from './assetCatalog';

describe('local investment autocomplete', () => {
  it('suggests from one letter and only matches ticker or name prefixes', () => {
    const assets = searchAssetCatalog('h');
    expect(assets.some(asset => asset.ticker === 'HGLG11')).toBe(true);
    expect(assets.every(asset => asset.ticker.startsWith('H') || asset.name.toUpperCase().startsWith('H'))).toBe(true);
  });
  it('finds the requested test assets by ticker or name without a provider', () => {
    expect(searchAssetCatalog('petr4')[0].ticker).toBe('PETR4');
    expect(searchAssetCatalog('vale3')[0].ticker).toBe('VALE3');
    expect(searchAssetCatalog('Petrobras').some(asset => asset.ticker === 'PETR4')).toBe(true);
    expect(searchAssetCatalog('')).toEqual([]);
  });
});

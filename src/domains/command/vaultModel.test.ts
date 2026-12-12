import { describe, it, expect } from 'vitest';
import { type Asset, digest, makeTags, matches, nextVersion, usesAsset, vaultUrl } from './vaultModel';

const version = {
  url: 'https://example.com/a.png',
  hash: 'asset',
  at: 0,
  bytes: 4,
  mime: 'image/png',
  text: '',
  name: 'marca.png',
};
const asset: Asset = {
  id: '1',
  title: 'Lançamento de verão',
  category: 'Logo',
  tags: ['evento'],
  notes: '',
  versions: [version],
  current: 0,
  archived: false,
  revision: 1,
  updatedAt: 0,
};

describe('Hub Vault', () => {
  it('rejeita protocolos e credenciais e normaliza a URL', () => {
    expect(vaultUrl('javascript:alert(1)')).toBe('');
    expect(vaultUrl('https://user:password@example.com')).toBe('');
    expect(vaultUrl(' HTTPS://EXAMPLE.COM ')).toBe('https://example.com/');
  });
  it('identifica binários iguais com nomes distintos', async () => {
    expect(await digest(new File(['conteúdo'], 'original.txt'))).toBe(
      await digest(new File(['conteúdo'], 'cópia.txt')),
    );
  });
  it('adiciona uma versão sem apagar a anterior e rejeita repetição', () => {
    const changed = nextVersion(asset, { ...version, hash: 'v2', url: 'https://example.com/b.png' });
    expect(changed.current).toBe(1);
    expect(asset.versions).toHaveLength(1);
    expect(() => nextVersion(changed, version)).toThrow();
    expect(usesAsset({ page: [{ html: '<img src="' + version.url + '">' }] }, changed.versions)).toBe(true);
    expect(usesAsset({ page: 'produto' }, changed.versions)).toBe(false);
  });
  it('busca por várias palavras e adiciona etiquetas de formato', () => {
    expect(makeTags('Logo, Hub,hub', 'Logo', version)).toEqual(['logo', 'png', 'hub']);
    expect(matches(asset, 'verao evento marca')).toBe(true);
    expect(matches(asset, 'verão teste')).toBe(false);
  });
});

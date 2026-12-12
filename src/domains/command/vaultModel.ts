export const categories = [
  'Imagem',
  'Vídeo',
  'Áudio',
  'Documento',
  'Logo',
  'Prompt',
  'Criativo',
  'Template',
  'Produto',
  'Identidade visual',
  'Outro',
];

export type AssetVersion = {
  url: string;
  text: string;
  hash: string;
  at: number;
  name: string;
  mime: string;
  bytes: number;
};
export type Asset = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  notes: string;
  versions: AssetVersion[];
  current: number;
  archived: boolean;
  updatedAt: number;
  revision: number;
};
export const normalize = (value: string) => value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function vaultUrl(value: string) {
  try {
    const u = new URL(value.trim());
    if (u.protocol === 'https:' && !u.password && !u.username && u.href.length <= 2048) return u.href;
  } catch {
    /* Invalid or incomplete URL. */
  }
  return '';
}

export function makeTags(tags: string, category: string, v: AssetVersion) {
  const type = v.mime.split('/')[1] || (v.url ? new URL(v.url).hostname : 'texto');
  return [
    ...new Set(
      [category, type, ...tags.split(',')].map((s) => s.trim().toLowerCase().slice(0, 40)).filter(Boolean),
    ),
  ].slice(0, 20);
}

export function matches(asset: Asset, query: string) {
  const haystack = normalize(
    [
      asset.title,
      asset.category,
      asset.notes,
      ...asset.tags,
      ...asset.versions.flatMap((v) => [v.name, v.text, v.url]),
    ].join(' '),
  );
  return normalize(query)
    .split(/\s+/)
    .every((term) => haystack.includes(term));
}

export async function digest(value: string | File) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : await value.arrayBuffer();
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function usesAsset(data: unknown, versions: AssetVersion[]): boolean {
  if (typeof data === 'string')
    return versions.some((v) => (v.url ? data.includes(v.url) : Boolean(v.text) && data.trim() === v.text));
  return !!data && typeof data === 'object' && Object.values(data).some((x) => usesAsset(x, versions));
}
export function nextVersion(asset: Asset, version: AssetVersion) {
  if (asset.versions.length >= 40) throw new Error('Limite de 40 versões. Cadastre uma nova série.');
  if (asset.versions.some((v) => v.hash === version.hash))
    throw new Error('Conteúdo já cadastrado. Selecione uma versão anterior.');
  return { ...asset, versions: [...asset.versions, version], current: asset.versions.length };
}

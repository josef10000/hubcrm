import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadToR2 } from '@/lib/r2';
import { type Asset, type AssetVersion, digest, nextVersion, usesAsset, vaultUrl, makeTags } from './vaultModel';

const assets = (orgId: string) => collection(db, 'organizations', orgId, 'enterpriseAssets');
const lookup = (orgId: string, hash: string) => doc(assets(orgId), 'hash_' + hash);

export function watchAssets(
  orgId: string,
  count: number,
  success: (rows: Asset[], more: boolean) => void,
  fail: () => void,
) {
  // Digest entries deliberately omit updatedAt so this query only returns assets.
  return onSnapshot(
    query(assets(orgId), orderBy('updatedAt', 'desc'), limit(count + 1)),
    (snap) => {
      success(
        snap.docs.slice(0, count).map((d) => ({ ...d.data(), id: d.id }) as Asset),
        snap.size > count,
      );
    },
    fail,
  );
}

async function save(orgId: string, asset: Asset, claims: string[] = []) {
  const ref = doc(assets(orgId), asset.id);
  const hashes = [...new Set(claims)].map((hash) => lookup(orgId, hash));
  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if ((snapshot.data()?.revision ?? 0) !== asset.revision)
      throw new Error('Alteração em outra aba. Abra o material novamente.');
    for (const h of hashes) {
      if ((await tx.get(h)).exists()) throw new Error('Material já registrado. Verifique também o arquivo.');
    }
    for (const h of hashes) tx.set(h, { assetId: asset.id });
    tx.set(ref, { ...asset, revision: asset.revision + 1, updatedAt: Date.now() });
  });
}

export type Material = { file?: File; url?: string; text?: string };
export type Metadata = { title: string; tags: string; category: string; notes: string };
export async function register(orgId: string, meta: Metadata, original: Asset | undefined, source?: Material) {
  const id = original?.id ?? doc(assets(orgId)).id;
  const title = meta.title.trim();
  if (!title) throw new Error('Dê um nome ao material.');
  let asset: Asset = original ?? {
    id,
    title,
    category: meta.category,
    tags: [],
    notes: '',
    versions: [],
    current: 0,
    archived: false,
    updatedAt: 0,
    revision: 0,
  };
  const claims: string[] = [];
  let uploaded = '';
  if (source) {
    const { file } = source;
    const text = source.text?.trim() || '';
    const link = vaultUrl(source.url || '');
    if (!file && !text && !link)
      throw new Error('Envie um arquivo, insira texto ou informe um link HTTPS válido.');
    if (file && (!file.size || file.size > 80 * 1024 * 1024))
      throw new Error('Escolha um arquivo entre 1 byte e 80 MB.');
    if (asset.versions.length >= 40) throw new Error('Limite de versões atingido. Crie outra série.');
    const hash = await digest(file ?? (text ? 'text:' + text : 'url:' + link));
    const match = (await getDocFromServer(lookup(orgId, hash))).data();
    if (match) {
      const duplicate = (await getDocFromServer(doc(assets(orgId), match.assetId))).data();
      throw new Error(
        'Conteúdo já registrado em “' +
          (duplicate?.title || 'outro material') +
          '”' +
          (duplicate?.archived ? ' nos arquivados.' : '.'),
      );
    }
    claims.push(hash);
    let url = link;
    if (file) {
      const inline =
        /^(image\/(png|jpeg|webp|avif|gif)|video\/(mp4|webm)|audio\/(mpeg|wav|ogg)|application\/pdf)$/.test(
          file.type,
        );
      const upload = inline ? file : new File([file], file.name, { type: 'application/octet-stream' });
      uploaded = vaultUrl(await uploadToR2(upload, 'vault/' + orgId + '/' + id));
      if (!uploaded) throw new Error('O storage não retornou um endereço HTTPS válido.');
      url = uploaded;
      claims.push(await digest('url:' + url));
    }
    const v: AssetVersion = {
      hash,
      url,
      text,
      name: file?.name || '',
      bytes: file?.size || 0,
      mime: file?.type || '',
      at: Date.now(),
    };
    asset = nextVersion(asset, v);
  }
  if (!asset.versions.length) throw new Error('Inclua a primeira versão.');
  const tags = makeTags(meta.tags, meta.category, asset.versions[asset.current]);
  try {
    await save(orgId, { ...asset, title, category: meta.category, notes: meta.notes.trim(), tags }, claims);
  } catch (error) {
    if (uploaded)
      throw new Error('Arquivo enviado, mas sem registro. Guarde o endereço para cadastrar por link. ' + uploaded);
    throw error;
  }
}

export function toggleArchive(orgId: string, asset: Asset) {
  return save(orgId, { ...asset, archived: !asset.archived });
}
export function activate(orgId: string, asset: Asset, current: number) {
  return save(orgId, { ...asset, current });
}

const sources = [
  ['offers', 'Produto', '/products'],
  ['ecommerce_products', 'Produto físico', '/ecommerce'],
  ['hubads_creatives', 'Criativo', '/hub-ads'],
  ['ideas', 'Ideia', '/ideas-studio'],
  ['funnels', 'Funil', '/funnels'],
];
export async function inspectUsage(orgId: string, asset: Asset) {
  const results = await Promise.all(
    sources.map(async ([name, label, path]) => {
      const docs = await getDocsFromServer(query(collection(db, 'organizations', orgId, name), limit(51)));
      return {
        partial: docs.size > 50,
        links: docs.docs.slice(0, 50).flatMap((d) => {
          const data = d.data();
          if (!usesAsset(data, asset.versions)) return [];
          return [
            {
              name: label + ' · ' + String(data.title || data.name || d.id).slice(0, 100),
              href: name === 'funnels' ? path + '/' + encodeURIComponent(d.id) : path,
            },
          ];
        }),
      };
    }),
  );
  return { partial: results.some((r) => r.partial), links: results.flatMap((r) => r.links) };
}

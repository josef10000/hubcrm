import { createItem, type MediaItem } from './types';
const meta = 'catalog',
  data = 'files',
  versions = 'versions';
function db(scope: string) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('hub-media-16:' + scope, 1);
    request.onupgradeneeded = () => {
      for (const store of [meta, data, versions]) request.result.createObjectStore(store);
      request.transaction!.objectStore(meta).createIndex('fingerprint', 'fingerprint', { unique: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Bloqueado'));
  });
}
async function run<T>(
  scope: string,
  stores: string[],
  mode: IDBTransactionMode,
  op: (tx: IDBTransaction, done: (x: T) => void) => void,
) {
  const conn = await db(scope);
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = conn.transaction(stores, mode);
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(tx.error || Error('Operação cancelada'));
      try {
        op(tx, (x) => {
          value = x;
        });
      } catch (e) {
        tx.abort();
        reject(e);
      }
    });
  } finally {
    conn.close();
  }
}
export const catalog = (scope: string) =>
  run<MediaItem[]>(scope, [meta], 'readonly', (tx, done) => {
    const q = tx.objectStore(meta).getAll();
    q.onsuccess = () => done(q.result.sort((a, b) => b.added - a.added));
  });
function read<T>(scope: string, store: string, id: string) {
  return run<T>(scope, [store], 'readonly', (tx, done) => {
    const q = tx.objectStore(store).get(id);
    q.onsuccess = () => done(q.result);
  });
}
export const fileFor = (scope: string, id: string) => read<Blob | undefined>(scope, data, id);
export const historyFor = (scope: string, id: string) => read<MediaItem[] | undefined>(scope, versions, id);
// Read fixed-size slices to cap memory even for large videos. Full content is covered.
export async function fingerprint(file: Blob) {
  const hashes: Uint8Array[] = [];
  for (let start = 0; start < file.size; start += 4 * 1024 * 1024) {
    const bytes = await file.slice(start, start + 4 * 1024 * 1024).arrayBuffer();
    hashes.push(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
  }
  const joined = new Uint8Array(hashes.length * 32);
  hashes.forEach((h, i) => joined.set(h, i * 32));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', joined)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
}
export async function importLocal(scope: string, file: File) {
  if (!file.size) throw Error('Arquivo vazio');
  const item = createItem(file, await fingerprint(file), crypto.randomUUID(), Date.now());
  if (item.kind !== 'file') item.duration = await duration(file, item.kind);
  return run<MediaItem>(scope, [meta, data], 'readwrite', (tx, done) => {
    tx.objectStore(meta).add(item, item.id);
    tx.objectStore(data).add(file, item.id);
    done(item);
  });
}
function duration(file: File, kind: 'video' | 'audio') {
  return new Promise<number>((resolve) => {
    const el = document.createElement(kind),
      url = URL.createObjectURL(file);
    const finish = () => {
      clearTimeout(timer);
      el.onerror = el.onloadedmetadata = null;
      const value = el.duration;
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(value) ? value : 0);
    };
    const timer = setTimeout(finish, 3500);
    el.onloadedmetadata = finish;
    el.onerror = finish;
    el.preload = 'metadata';
    el.src = url;
  });
}
export function change(scope: string, id: string, patch: Partial<MediaItem>, archive = false) {
  return run<MediaItem>(scope, [meta, versions], 'readwrite', (tx, done) => {
    const table = tx.objectStore(meta),
      q = table.get(id);
    q.onsuccess = () => {
      const old = q.result as MediaItem;
      if (!old) {
        tx.abort();
        return;
      }
      if (archive) {
        const store = tx.objectStore(versions),
          v = store.get(id);
        v.onsuccess = () => store.put([old, ...(v.result || [])].slice(0, 5), id);
      }
      const next = { ...old, ...patch, id, fingerprint: old.fingerprint };
      table.put(next, id);
      done(next);
    };
  });
}
export function purge(scope: string, id: string) {
  return run<void>(scope, [meta, versions, data], 'readwrite', (tx, done) => {
    const q = tx.objectStore(meta).get(id);
    q.onsuccess = () => {
      if (!q.result?.deleted) {
        tx.abort();
        return;
      }
      for (const store of [meta, versions, data]) tx.objectStore(store).delete(id);
      done();
    };
  });
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    anchor = document.createElement('a');
  anchor.download = name;
  anchor.href = url;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

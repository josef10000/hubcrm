export type Kind = 'audio' | 'video' | 'file';
export interface MediaItem {
  id: string;
  title: string;
  kind: Kind;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  size: number;
  cover?: string;
  subtitle?: string;
  lyrics?: string;
  name: string;
  mime: string;
  added: number;
  folder: string;
  tags: string;
  product: string;
  favorite: boolean;
  playlists: string[];
  position: number;
  lastPlayed: number;
  plays: number;
  deleted?: number;
  season?: number;
  episode?: number;
  year?: number;
  description?: string;
  category?: string;
  fingerprint: string;
}
export type Section = 'home' | 'music' | 'cinema' | 'files' | 'profiles' | 'servers';
export function classify(file: Pick<File, 'type' | 'name'>): Kind {
  if (file.type.startsWith('video/') || /\.(mp4|webm|mkv|mov|m4v|avi)$/i.test(file.name)) return 'video';
  if (file.type.startsWith('audio/') || /\.(mp3|flac|m4a|wav|ogg|opus|aac)$/i.test(file.name)) return 'audio';
  return 'file';
}
export function createItem(file: File, fingerprint: string, id: string, now: number): MediaItem {
  const title = file.name.replace(/\.[^.]+$/, '') || file.name;
  const episode = title.match(/S(\d+)E(\d+)/i);
  return {
    id,
    title,
    kind: classify(file),
    artist: '',
    album: episode ? title.split(episode[0])[0].trim() : '',
    genre: '',
    duration: 0,
    size: file.size,
    name: file.name,
    mime: file.type,
    added: now,
    folder: file.webkitRelativePath?.split('/').slice(0, -1).join('/') || '',
    tags: '',
    product: '',
    favorite: false,
    playlists: [],
    position: 0,
    lastPlayed: 0,
    plays: 0,
    fingerprint,
    ...(episode ? { category: 'Série', season: +episode[1], episode: +episode[2] } : {}),
  };
}
export function matches(item: MediaItem, term: string) {
  const normalize = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const text = normalize(
    [
      item.title,
      item.artist,
      item.album,
      item.genre,
      item.category,
      item.folder,
      item.name,
      item.tags,
      item.product,
      ...item.playlists,
    ].join(' '),
  );
  return normalize(term)
    .trim()
    .split(/\s+/)
    .every((t) => text.includes(t));
}
export const bytes = (n: number) =>
  n >= 1024 ** 3
    ? (n / 1024 ** 3).toFixed(2) + ' GB'
    : n >= 1024 ** 2
      ? (n / 1024 ** 2).toFixed(1) + ' MB'
      : Math.ceil(n / 1024) + ' KB';
export function running(item: MediaItem) {
  return item.position > 0 && (!item.duration || item.position < item.duration * 0.98);
}
export function sequence(items: MediaItem[], item: MediaItem) {
  const list = items.filter((i) => !i.deleted && i.kind === item.kind);
  if (!item.album) return list;
  return list
    .filter((i) => i.album === item.album)
    .sort(
      (a, b) =>
        (a.season || 0) - (b.season || 0) ||
        (a.episode || 0) - (b.episode || 0) ||
        a.title.localeCompare(b.title, 'pt', { numeric: true }),
    );
}

export function resolveQueue<T extends Pick<MediaItem, 'id' | 'deleted'>>(items: T[], list?: string[]): T[] {
  if (!list?.length) return [];
  const byId = new Map(items.filter((i) => !i.deleted).map((i) => [i.id, i]));
  return list.map((id) => byId.get(id)).filter((item): item is T => item !== undefined);
}

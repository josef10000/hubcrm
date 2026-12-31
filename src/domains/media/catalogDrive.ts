export type Kind = "play" | "music";
export type Item = {
  id: string;
  fileId?: string;
  root?: string;
  title: string;
  artist?: string;
  album?: string;
  series?: string;
  season?: number;
  episode?: number;
  kind: string;
  filename?: string;
  bytes: number;
  ext?: string;
  added: string | number;
  year?: string;
  genres?: string;
  duration?: number;
  seconds?: number;
  poster?: string;
  picture?: number;
  folderArt?: string;
  release?: string;
  folder?: string;
  lyrics?: number;
  codec?: string;
  signature?: string;
  tmdb?: string;
};
export type Entry = {
  id: string;
  name: string;
  size?: string;
  mimeType: string;
  parents?: string[];
  trashed: boolean;
  version: string;
  capabilities?: { canTrash: boolean; canUntrash: boolean };
};
export type Change = { file: Entry; root: string; extra: boolean };
export type EventRow = Change & { at: number; trash: boolean };
export const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function format(x: Item) {
  const ext = (x.ext || x.filename?.match(/\.([a-z0-9]{2,5})$/i)?.[1] || "")
    .replace(/^\./, "")
    .toUpperCase();
  return /^(MP[234]|M4[AV]|MKV|AVI|MOV|WEBM|FLAC|WAV|AAC|OGG|OPUS|WMA|ALAC|AIFF|TS|MPEG|MKA|OGV|WMV|FLV|MTS|M2TS)$/.test(
    ext,
  )
    ? ext
    : "";
}
export function quality(x: Item) {
  if (["WAV", "FLAC"].includes(format(x))) return "Sem perdas";
  return x.duration && x.bytes
    ? Math.round((x.bytes * 8) / x.duration / 1000) + " kbps (aprox.)"
    : "Não informada";
}
export function genres(x: Item): string[] {
  const g = x.genres || "";
  try {
    const a = JSON.parse(g);
    if (Array.isArray(a)) return a.map((v) => String(v.name || v));
  } catch {
    /* Plain ID3 genre */
  }
  return g ? [g] : [];
}
export const stem = (name: string) =>
  name.normalize("NFC").replace(/\.[^.]+$/, "");
export const subtitle = (base: string, name: string) =>
  name.normalize("NFC").startsWith(stem(base)) &&
  /^(?:\.[a-z]{2,3}(?:[-_][a-z]{2})?)?(?:\.forced)?\.(srt|vtt)$/i.test(
    name.normalize("NFC").slice(stem(base).length),
  );
export const duplicateKey = (x: Item) =>
  x.signature ||
  [x.kind, clean(x.title), clean(x.artist || x.series || ""), x.bytes].join(
    "|",
  );
export const folderType = "application/vnd.google-apps.folder";
const base = "https://www.googleapis.com/drive/v3/files";
const fields =
  "id,name,size,parents,trashed,version,mimeType,capabilities(canTrash,canUntrash)";
export function driveAccess(token: string, guard: () => void) {
  async function send<T>(path: string, trash?: boolean): Promise<T> {
    guard();
    const result = await fetch(base + path, {
      cache: "no-store",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      ...(trash === undefined
        ? {}
        : { method: "PATCH", body: JSON.stringify({ trashed: trash }) }),
    });
    if (result.status === 401)
      throw Error("A autorização do Drive expirou. Autorize o acesso novamente.");
    if (result.status === 403)
      throw Error("O Drive recusou o acesso. Confira a permissão para gerenciar os arquivos da pasta.");
    if (result.status === 404)
      throw Error("Arquivo não encontrado nesta conta do Drive. Confira a conta e atualize o catálogo.");
    if (!result.ok)
      throw Error(
        "Google Drive (" +
          result.status +
          "). Confira a conta e a permissão para gerenciar arquivos.",
      );
    return result.json();
  }
  function get(id: string) {
    if (!/^[\w-]+$/.test(id)) throw Error("Identificador inválido.");
    return send<Entry>("/" + id + "?supportsAllDrives=true&fields=" + fields);
  }
  async function children(id: string) {
    if (!/^[\w-]+$/.test(id)) throw Error("Pasta inválida.");
    const all: Entry[] = [];
    let cursor = "";
    do {
      const params = new URLSearchParams({
        q: "'" + id + "' in parents and trashed=false",
        fields: "nextPageToken,files(" + fields + ")",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
        pageSize: "1000",
      });
      if (cursor) params.set("pageToken", cursor);
      const page = await send<{ files: Entry[]; nextPageToken?: string }>(
        "?" + params,
      );
      all.push(...page.files);
      cursor = page.nextPageToken || "";
    } while (cursor);
    return all;
  }
  async function verify(file: Entry, root: string, trash: boolean) {
    if (
      !root ||
      file.id === root ||
      file.mimeType.startsWith("application/vnd.google-apps.") ||
      file.trashed !== !trash ||
      !(trash ? file.capabilities?.canTrash : file.capabilities?.canUntrash)
    )
      throw Error("Arquivo indisponível ou sem permissão para esta ação.");
    let parent = file.parents?.[0];
    for (let depth = 0; depth < 40 && parent; depth++) {
      if (parent === root) return;
      const folder = await get(parent);
      if (folder.trashed || folder.mimeType !== folderType) break;
      parent = folder.parents?.[0];
    }
    throw Error("Arquivo fora da pasta cadastrada.");
  }
  async function prepare(row: Item) {
    if (!row.fileId || !row.root || row.kind === "Series")
      throw Error("Selecione arquivos individuais.");
    const file = await get(row.fileId);
    await verify(file, row.root, true);
    if (Number(file.size) !== Number(row.bytes))
      throw Error(
        "Tamanho diferente do catálogo. Sincronize antes de continuar.",
      );
    return { file, root: row.root, extra: false };
  }
  async function move({ file, root }: Change, trash: boolean) {
    const current = await get(file.id);
    if (
      current.version !== file.version ||
      current.name !== file.name ||
      current.parents?.[0] !== file.parents?.[0]
    )
      throw Error("Arquivo alterado após a seleção. Confira novamente.");
    await verify(current, root, trash);
    const result = await send<Entry>(
      "/" + current.id + "?supportsAllDrives=true&fields=" + fields,
      trash,
    );
    if (result.id !== current.id || result.trashed !== trash)
      throw Error("Drive não confirmou a alteração.");
    return result;
  }
  return { get, children, prepare, move };
}

export function catalogCover(x: Item, image?: string) {
  const poster = x.poster?.trim() || "";
  if (
    /^https:\/\/image\.tmdb\.org\/t\/p\/(original|w\d+)\/[\w.-]+$/i.test(poster)
  )
    return poster;
  if (/^\/[\w-]+\.(jpg|png|webp)$/i.test(poster))
    return "https://image.tmdb.org/t/p/w342" + poster;
  if (image?.startsWith("/9j/")) return "data:image/jpeg;base64," + image;
  if (/^[a-f0-9-]{36}$/i.test(x.release || ""))
    return "https://coverartarchive.org/release/" + x.release + "/front-250";
  return undefined;
}
export function runtime(seconds: number, music: boolean) {
  if (!(seconds > 0)) return "";
  if (music)
    return (
      Math.floor(seconds / 60) +
      ":" +
      String(Math.floor(seconds % 60)).padStart(2, "0")
    );
  const m = Math.ceil(seconds / 60);
  return m < 60
    ? m + " min"
    : Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0");
}

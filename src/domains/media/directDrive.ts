import { part, copyVerified, checkCaption, subtitleName } from "./seedTransfer";
export const video = /\.(mp4|mkv|avi|webm|m4v|mov|wmv)$/i,
  audio = /\.(mp3|flac|aac|m4a|ogg|wav|opus)$/i,
  caption = /\.(srt|vtt)$/i;
export function episode(name: string) {
  const m = name.match(
    /^(.*?)(?:s(\d{1,3})[ ._-]*e(\d+)|\b(\d{1,3})x(\d+))(?=\D|$)/i,
  );
  if (!m) return;
  const show = m[1]
    .replace(/[._]/g, " ")
    .replace(/[- ]+$/, "")
    .trim();
  return [show, "Temporada " + Number(m[2] || m[4])];
}
const api = "https://www.googleapis.com/drive/v3/",
  folder = "application/vnd.google-apps.folder";
type Entry = {
  name: string;
  id: string;
  mimeType: string;
  parents?: string[];
  size?: string;
  sha256Checksum?: string;
  trashed?: boolean;
};
export type Job = {
  file: File;
  root: string;
  path: string[];
  name: string;
  series: boolean;
};
export class MoveFolder extends Error {
  constructor(
    public id: string,
    public root: string,
    name: string,
  ) {
    super(
      "Mova a pasta “" +
        name +
        "” para a biblioteca indicada no Drive e tente novamente.",
    );
  }
}
export function driveClient(
  token: string,
  signal: AbortSignal,
  gate: () => Promise<void>,
) {
  const headers = { Authorization: "Bearer " + token };
  async function get(path: string, body?: object) {
    const r = await fetch(api + path, {
      signal,
      method: body ? "POST" : "GET",
      headers: { ...headers, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok)
      throw Error(
        r.status === 401
          ? "Sessão expirada. Entre novamente."
          : "Drive indisponível ou sem permissão (" + r.status + ").",
      );
    return r.json();
  }
  async function list(q: string) {
    let pageToken = "",
      out: Entry[] = [];
    do {
      const page = await get(
        "files?" +
          new URLSearchParams({
            q: "trashed=false and " + q,
            pageSize: "1000",
            fields:
              "nextPageToken,files(id,name,parents,mimeType,size,sha256Checksum)",
            ...(pageToken ? { pageToken } : {}),
          }),
      );
      out.push(...page.files);
      pageToken = page.nextPageToken;
    } while (pageToken);
    return out;
  }
  async function destination(job: Job, create: boolean) {
    let parent = job.root;
    if (!/^[\w-]+$/.test(parent)) throw Error("Biblioteca sem destino.");
    const path = [...job.path];
    const r = await fetch(
      api + "files/" + parent + "?fields=trashed,capabilities(canAddChildren)",
      { headers, signal },
    );
    if (r.status === 404 || r.status === 403) {
      const name = job.series
        ? path.shift()!
        : audio.test(job.name)
          ? "Importações Symples Music"
          : "Importações Symples Play";
      const key = job.series ? "symplesShow" : "symplesInbox";
      const dirs = (
        await list(
          "mimeType='" +
            folder +
            "' and appProperties has { key='" +
            key +
            "' and value='" +
            parent +
            "' }",
        )
      ).filter((x) => !job.series || x.name === name);
      const dir =
        dirs.find((x) => x.parents?.includes(parent)) ||
        dirs[0] ||
        (await get("files?fields=id,parents", {
          name,
          mimeType: folder,
          appProperties: { [key]: parent },
        }));
      if (!dir.parents?.includes(parent))
        throw new MoveFolder(dir.id, parent, name);
      parent = dir.id;
    } else {
      if (!r.ok) throw Error("Confira a conexão com o Drive.");
      const info = await r.json();
      if (info.trashed || !info.capabilities?.canAddChildren)
        throw Error("Pasta inacessível.");
    }
    for (const name of path) {
      const dirs = (
        await list("'" + parent + "' in parents and mimeType='" + folder + "'")
      ).filter((x) => x.name === name);
      if (dirs.length > 1 || (!dirs.length && !create))
        throw Error("Confira a pasta " + name);
      parent =
        dirs[0]?.id ||
        (await get("files", { name, mimeType: folder, parents: [parent] })).id;
    }
    return parent;
  }
  async function send(job: Job, report: (fraction: number) => void) {
    const { file, name } = job,
      size = file.size,
      sub = caption.test(name);
    if (!size || (sub && size > 5000000))
      throw Error("Arquivo vazio ou legenda acima de 5 MB.");
    if (sub) checkCaption(new Uint8Array(await file.arrayBuffer()), name);
    await gate();
    const parent = await destination(job, !sub);
    const entries = await list("'" + parent + "' in parents");
    if (
      sub &&
      !entries.some(
        (x) => video.test(x.name) && subtitleName(x.name, name) === name,
      )
    )
      throw Error(
        "Envie o vídeo correspondente primeiro, com o mesmo nome base.",
      );
    const read = async (offset: number) => {
      await gate();
      return new Uint8Array(
        await file.slice(offset, offset + part).arrayBuffer(),
      );
    };
    const hash = await copyVerified(
      { name, size, folder: parent, etag: "", matches: [] },
      read,
      undefined,
      (n) => report((0.2 * n) / size),
    );
    if (
      entries.some(
        (x) =>
          x.sha256Checksum === hash &&
          Number(x.size) === size &&
          x.name === name,
      )
    )
      return "Já enviado";
    if (entries.some((x) => x.name === name))
      throw Error("Nome já usado. Nada foi substituído.");
    if (
      !sub &&
      entries.some((x) => x.sha256Checksum === hash && Number(x.size) === size)
    )
      throw Error("Conteúdo já existe com outro nome nesta pasta.");
    const { storageQuota: q } = await get("about?fields=storageQuota");
    if (q.limit && Number(q.limit) - Number(q.usage) < size)
      throw Error("Espaço insuficiente no Drive.");
    const start = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id",
      {
        signal,
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          "X-Upload-Content-Length": String(size),
          "X-Upload-Content-Type": file.type || "application/octet-stream",
        },
        body: JSON.stringify({ name, parents: [parent] }),
      },
    );
    const url = start.headers.get("location");
    if (
      !start.ok ||
      !url ||
      new URL(url).origin !== "https://www.googleapis.com"
    )
      throw Error("Não foi possível iniciar o envio.");
    let pos = 0,
      retries = 0,
      probe = false;
    while (retries < 4) {
      await gate();
      const end = Math.min(pos + part, size);
      const body = probe ? new Blob() : file.slice(pos, end);
      const range = probe ? "*/" + size : pos + "-" + (end - 1) + "/" + size;
      const res = await fetch(url, {
        method: "PUT",
        redirect: "error",
        headers: { ...headers, "Content-Type": file.type || "application/octet-stream", "Content-Range": "bytes " + range },
        signal,
        body,
      }).catch(() => null);
      if (!res || res.status >= 500 || res.status === 429) {
        probe = true;
        await new Promise((resolve) =>
          setTimeout(resolve, 500 * 2 ** retries++),
        );
        continue;
      }
      if (res.status === 308) {
        const match = res.headers.get("Range")?.match(/^bytes=0-(\d+)$/);
        const next = match ? Number(match[1]) + 1 : 0;
        if (next > pos && next < size) {
          pos = next;
          retries = 0;
          report(0.2 + (0.8 * pos) / size);
        } else retries++;
        probe = false;
        continue;
      }
      if (!res.ok) break;
      const { id } = await res.json();
      const result: Entry = await get(
        "files/" +
          encodeURIComponent(id) +
          "?fields=id,name,parents,trashed,size,sha256Checksum",
      );
      if (
        result.id !== id ||
        result.name !== name ||
        result.trashed ||
        !result.parents?.includes(parent) ||
        Number(result.size) !== size ||
        result.sha256Checksum !== hash
      )
        throw Error("Cópia não confirmada. Confira no Drive antes de repetir.");
      return "Verificado";
    }
    throw Error("Envio interrompido. Tente novamente.");
  }
  return send;
}

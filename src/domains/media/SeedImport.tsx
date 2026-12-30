import { useEffect, useRef, useState } from "react";
import { GoogleAuthProvider, reauthenticateWithPopup } from "firebase/auth";
import { auth } from "@/lib/authClient";
import { request } from "./mediaSession";
import {
  type SeedFile,
  copyVerified,
  confirmed,
  pairFiles,
  subtitleName,
  checkCaption,
} from "./seedTransfer";
import "./seedImport.css";

const drive = "https://www.googleapis.com/drive/v3/files";
const view = (id: string) =>
  "https://drive.google.com/drive/folders/" + encodeURIComponent(id);
const fields = "id,parents,trashed,size,sha256Checksum";
const gb = (n: number) =>
  (n / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " MB";
const target = { target: "_blank", rel: "noopener noreferrer" };
export async function googleToken(manage: "manage" | "inspect" | "upload" = "upload") {
  const provider = new GoogleAuthProvider();
  provider.addScope(manage === "inspect" ? "https://www.googleapis.com/auth/drive.readonly" : manage === "manage" ? "https://www.googleapis.com/auth/drive" : "https://www.googleapis.com/auth/drive.file");
  const result = await reauthenticateWithPopup(auth.currentUser, provider);
  const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken;
  if (!token) throw Error("Autorize o Google Drive para enviar arquivos.");
  return token;
}

export default function SeedImport() {
  const [file, setFile] = useState<SeedFile>(),
    [note, setNote] = useState(""),
    [done, setDone] = useState(""),
    [bytes, setBytes] = useState(0),
    [busy, setBusy] = useState(false),
    [inbox, setInbox] = useState("");
  const [sub, setSub] = useState<SeedFile>(),
    [saved, setSaved] = useState<{
      name: string;
      folder: string;
      id: string;
      hash: string;
      existing: boolean;
    }>();
  const other = useRef<HTMLInputElement>(null),
    captionLink = useRef("");
  function reset() {
    setDone("");
    setSaved(undefined);
    setSub(undefined);
    setFile(undefined);
    setNote("");
    setInbox("");
    setBytes(0);
    link.current = "";
    captionLink.current = "";
  }
  const input = useRef<HTMLInputElement>(null),
    link = useRef(""),
    controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (controller.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      controller.current?.abort();
      window.removeEventListener("beforeunload", leave);
    };
  }, []);
  async function run(check: boolean) {
    if (controller.current) return;
    const ctrl = (controller.current = new AbortController());
    const signal = ctrl.signal;
    const owner = auth.currentUser;
    setBusy(true);
    setNote("Verificando o link…");
    setDone("");
    setBytes(0);
    setInbox("");
    try {
      if (check) {
        reset();
        const urls = [input.current!, other.current!]
          .map((el) => el.value.trim().replaceAll("\\&", "&"))
          .filter(Boolean);
        const results = await Promise.all(
          urls.map((link) =>
            request<SeedFile>("music", {
              action: "seedReader",
              link,
              probe: true,
              start: 0,
            }),
          ),
        );
        signal.throwIfAborted();
        const { video: info, subtitle } = pairFiles(results);
        link.current = urls[results.indexOf(info)];
        if (subtitle) {
          captionLink.current = urls[results.indexOf(subtitle)];
          setSub(subtitle);
        }
        input.current!.value = "";
        other.current!.value = "";
        setFile(info);
        setNote(
          info.matches.length
            ? "Existe um filme do mesmo tamanho. Vamos conferir o conteúdo antes de copiar."
            : "Pronto para importar. Mantenha esta tela aberta.",
        );
        return;
      }
      if (!file) return;
      async function read(start: number, source = file!, url = link.current) {
        for (let attempt = 0; attempt < 3; attempt++) {
          signal.throwIfAborted();
          if (auth.currentUser !== owner) throw Error("Sessão alterada.");
          const res = await fetch("/media-access/cinema/music", {
            method: "POST",
            credentials: "omit",
            redirect: "error",
            cache: "no-store",
            signal,
            headers: {
              "Content-Type": "application/json",
              "X-Cinema": "1",
              "X-Hub-Token": await owner.getIdToken(),
            },
            body: JSON.stringify({
              action: "seedReader",
              link: url,
              start,
              size: source.size,
              etag: source.etag,
            }),
          });
          if (res.ok) return new Uint8Array(await res.arrayBuffer());
          if (res.status < 500 || attempt === 2)
            throw Error(
              (await res.json().catch(() => null))?.error ||
                "Falha ao ler o Seedr.",
            );
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        }
        throw Error("Falha de conexão.");
      }
      if (file.matches.length) {
        setNote("Comparando com o Drive…");
        const hash = await copyVerified(file, read, undefined, setBytes);
        const latest = await request<SeedFile>("music", {
          action: "seedReader",
          link: link.current,
          probe: true,
          start: 0,
        });
        signal.throwIfAborted();
        if (
          latest.size !== file.size ||
          latest.etag !== file.etag ||
          latest.folder !== file.folder
        )
          throw Error("Origem alterada. Confira o link novamente.");
        const match = latest.matches.find((m) => m.hash === hash);
        if (match && sub) {
          setSaved({ ...match, existing: true });
          setFile({ ...file, name: match.name, matches: [] });
          setNote(
            "Vídeo já verificado no Drive. Envie apenas a legenda para a mesma pasta.",
          );
          setBytes(0);
          return;
        }
        if (match) {
          setDone(match.id);
          setNote("Já estava no Drive. Tamanho e SHA-256 idênticos.");
          link.current = "";
          return;
        }
        setFile({ ...file, matches: [] });
        setBytes(0);
        setNote("Conteúdo diferente. Você pode enviar este arquivo.");
        return;
      }
      setNote("Conectando ao Google Drive…");
      const token = await googleToken();
      const headers = { Authorization: "Bearer " + token };
      async function google(url: string, init: RequestInit = {}) {
        signal.throwIfAborted();
        const res = await fetch(url, {
          ...init,
          headers: { ...headers, ...init.headers },
          signal,
          redirect: "error",
          cache: "no-store",
        });
        if (!res.ok)
          throw Error(
            "Google Drive (" +
              res.status +
              "). Verifique a autorização e o espaço livre.",
          );
        return res;
      }
      let folder = saved?.folder || file.folder;
      if (!saved) {
        const root = await fetch(
          drive +
            "/" +
            encodeURIComponent(folder) +
            "?fields=id,trashed,capabilities(canAddChildren)",
          { signal, headers },
        );
        if (root.status === 404 || root.status === 403) {
          // drive.file cannot use an existing folder unless it has been granted to this client.
          const query = new URLSearchParams({
            q:
              "trashed=false and mimeType='application/vnd.google-apps.folder' and appProperties has { key='symplesInbox' and value='" +
              folder +
              "' }",
            fields: "files(id,parents)",
          });
          const list = await (await google(drive + "?" + query)).json();
          const dest =
            list.files.find((x: { parents?: string[] }) =>
              x.parents?.includes(folder),
            ) ||
            list.files[0] ||
            (await (
              await google(drive + "?fields=id,parents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: "Importações Symples Play",
                  mimeType: "application/vnd.google-apps.folder",
                  appProperties: { symplesInbox: folder },
                }),
              })
            ).json());
          if (!dest.parents?.includes(folder)) {
            setInbox(dest.id);
            setNote(
              "Na primeira vez, mova a pasta Importações Symples Play para dentro de Cinema no Google Drive. Depois tente novamente.",
            );
            return;
          }
          folder = dest.id;
        } else if (
          !root.ok ||
          !(await root.json()).capabilities?.canAddChildren
        )
          throw Error("Sem acesso à pasta Cinema.");
      }
      let parts: Uint8Array[] = [];
      if (sub) {
        setNote("Verificando conteúdo da legenda…");
        const all = new Uint8Array(sub.size);
        for (let pos = 0; pos < sub.size; ) {
          const block = await read(pos, sub, captionLink.current);
          if (!block.length || block.length + pos > sub.size)
            throw Error("Legenda incompleta.");
          all.set(block, pos);
          parts.push(block);
          pos += block.length;
        }
        checkCaption(all, sub.name);
      }
      async function upload(
        file: SeedFile,
        reader: (n: number) => Promise<Uint8Array>,
        mime: string,
      ) {
        setBytes(0);
        setNote("Enviando " + file.name + "…");
        const init = await google(
          "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=" +
            fields,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Upload-Content-Type": mime,
              "X-Upload-Content-Length": String(file.size),
            },
            body: JSON.stringify({
              name: file.name,
              parents: [folder],
              mimeType: mime,
            }),
          },
        );
        const session = init.headers.get("Location");
        if (
          !session ||
          new URL(session).origin !== "https://www.googleapis.com"
        )
          throw Error("Sessão de envio indisponível.");
        setNote("Transferindo para o Drive. Mantenha esta tela aberta.");
        let id = "";
        const hash = await copyVerified(
          file,
          reader,
          async (start, block) => {
            const end = start + block.length - 1;
            const res = await fetch(session, {
              method: "PUT",
              headers: {
                ...headers,
                "Content-Type": mime,
                "Content-Range": "bytes " + start + "-" + end + "/" + file.size,
              },
              body: new Blob([new Uint8Array(block)]),
              signal,
              redirect: "error",
            });
            if (end + 1 === file.size && res.ok) {
              id = (await res.json()).id;
              return;
            }
            if (
              res.status !== 308 ||
              res.headers.get("Range") !== "bytes=0-" + end
            )
              throw Error("Envio interrompido. Preserve o original.");
          },
          setBytes,
        );
        if (!id) throw Error("O Drive não confirmou o arquivo.");
        const record = await (
          await google(
            drive + "/" + encodeURIComponent(id) + "?fields=" + fields,
          )
        ).json();
        const verified = confirmed(file, hash, record, folder);
        if (id !== verified) throw Error("Arquivo não confirmado.");
        return { id, hash, name: file.name, folder, existing: false };
      }
      const movie =
        saved ||
        (await upload(
          file,
          read,
          /\.mkv$/i.test(file.name) ? "video/x-matroska" : "video/mp4",
        ));
      if (sub) {
        setSaved(movie);
        const name = subtitleName(movie.name, sub.name);
        if (movie.existing) {
          const latest = await request<SeedFile>("music", {
            action: "seedReader",
            link: link.current,
            probe: true,
            start: 0,
          });
          if (
            !latest.matches.some(
              (m) =>
                m.id === movie.id &&
                m.folder === folder &&
                m.name === movie.name &&
                m.hash === movie.hash,
            )
          )
            throw Error("Vídeo movido ou alterado.");
        } else {
          const fresh = await (
            await google(
              drive +
                "/" +
                encodeURIComponent(movie.id) +
                "?fields=" +
                fields +
                ",name",
            )
          ).json();
          confirmed(file, movie.hash, fresh, folder);
          if (fresh.name !== movie.name)
            throw Error("O vídeo foi renomeado. Analise novamente.");
        }
        const escape = (s: string) => s.replace(/['\\]/g, "\\$&");
        const q = new URLSearchParams({
          q:
            "'" +
            escape(folder) +
            "' in parents and trashed=false and name='" +
            escape(name) +
            "'",
          fields: "files(" + fields + ")",
        });
        const same = (await (await google(drive + "?" + q)).json()).files;
        const fromMemory = async (n: number) => parts[n / (4 * 1024 * 1024)];
        if (same?.length) {
          if (same.length !== 1)
            throw Error(
              "Há mais de uma legenda com esse nome. Confira no Drive.",
            );
          confirmed(
            sub,
            await copyVerified(sub, fromMemory, undefined, setBytes),
            same[0],
            folder,
          );
        } else
          await upload(
            { ...sub, name },
            fromMemory,
            /\.vtt$/i.test(name) ? "text/vtt" : "application/x-subrip",
          );
      }
      if (folder !== file.folder && !movie.existing) {
        const location = await (
          await google(
            drive +
              "/" +
              encodeURIComponent(folder) +
              "?fields=parents,trashed",
          )
        ).json();
        if (location.trashed || !location.parents?.includes(file.folder))
          throw Error("Pasta movida. Confira o destino.");
      }
      setDone(movie.id);
      captionLink.current = "";
      link.current = "";
      setNote(
        sub
          ? "Vídeo e legenda verificados por tamanho e SHA-256 na mesma pasta."
          : "Cópia verificada por tamanho e SHA-256. O Play vai identificá-la na próxima sincronização.",
      );
    } catch (e) {
      setNote(
        signal.aborted
          ? "Cancelado. O original foi preservado."
          : e instanceof Error && !/https?:|Firebase/.test(e.message)
            ? e.message
            : "Falha de conexão ou autorização. Mantenha o original no Seedr.",
      );
    } finally {
      controller.current = null;
      setBusy(false);
    }
  }
  return (
    <section className="seed-import">
      <header>
        <strong>Importar do Seedr</strong>
        <a {...target} href="https://www.seedr.cc/app/files/0">
          Abrir Seedr para limpar ↗
        </a>
      </header>
      <p>
        Somente arquivos autorizados · Vídeo MP4 ou MKV até 50 GB e legenda
        opcional SRT ou VTT até 5 MB. Cole um link por campo, em qualquer ordem.
        Apague no Seedr apenas após a confirmação.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(true);
        }}
      >
        <input
          ref={input}
          type="password"
          autoComplete="off"
          aria-label="Link de download do Seedr"
          placeholder="Cole o link direto de download"
          required
          disabled={busy}
          onChange={reset}
        />
        <input
          ref={other}
          type="password"
          autoComplete="off"
          aria-label="Segundo link do Seedr"
          placeholder="Segundo link (opcional)"
          disabled={busy}
          onChange={reset}
        />
        <button disabled={busy}>Analisar</button>
      </form>
      {file && (
        <p>
          {file.name} · {gb(file.size)} →{" "}
          <a {...target} href={view(saved?.folder || file.folder)}>
            Cinema ↗
          </a>
        </p>
      )}
      {file && sub && (
        <p>
          Legenda · {sub.name} →{" "}
          <strong>{subtitleName(file.name, sub.name)}</strong>
        </p>
      )}
      {saved && sub && !done && (
        <p>
          Vídeo confirmado. Legenda pendente. Mantenha os arquivos no Seedr.
        </p>
      )}
      {bytes > 0 && file && (
        <progress
          max={saved && sub ? sub.size : file.size}
          value={bytes}
          aria-label="Progresso"
        />
      )}
      <div role="status">{note}</div>
      {file && !busy && !done && !file.matches.length && !inbox && (
        <p>
          Se o Google limitar o acesso, criaremos uma pasta de importações. Mova
          essa pasta para Cinema uma única vez.
        </p>
      )}
      {inbox && (
        <a {...target} href={view(inbox)}>
          Abrir pasta de importações ↗
        </a>
      )}
      {busy ? (
        <button onClick={() => controller.current?.abort()}>Cancelar</button>
      ) : (
        file &&
        !done && (
          <button onClick={() => void run(false)}>
            {saved
              ? "Enviar legenda"
              : file.matches.length
                ? "Verificar duplicata"
                : inbox
                  ? "Conferir pasta e enviar"
                  : "Autorizar Google e importar"}
          </button>
        )
      )}
      {done && (
        <p>
          ✓{" "}
          <a
            {...target}
            href={
              "https://drive.google.com/open?id=" + encodeURIComponent(done)
            }
          >
            Conferir arquivo no Drive ↗
          </a>{" "}
          ·{" "}
          {sub
            ? "Você pode remover os dois arquivos do Seedr."
            : "Você pode remover manualmente este arquivo do Seedr."}
        </p>
      )}
    </section>
  );
}

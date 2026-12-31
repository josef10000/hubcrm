import { useState, useRef, useEffect } from "react";
import { auth } from "@/lib/authClient";
import { googleToken } from "./SeedImport";
import {
  audio,
  video,
  caption,
  episode,
  driveClient,
  MoveFolder,
  type Job,
} from "./directDrive";
import { subtitleName } from "./seedTransfer";
import tagsUrl from "../../../integrations/driveflin/music/jsmediatags.min.js?url";
import "./seedImport.css";
type Row = {
  file: File;
  status: string;
  progress: number;
  done?: boolean;
  title?: string;
  artist?: string;
  album?: string;
  art?: string;
};
let loaded: Promise<void> | undefined;
async function metadata(file: File) {
  loaded ??= new Promise<void>((resolve) => {
    const s = document.createElement("script");
    s.src = tagsUrl;
    s.onload = s.onerror = () => resolve();
    document.head.appendChild(s);
  });
  await loaded;
  return new Promise<Partial<Row>>((resolve) => {
    const timer = setTimeout(() => resolve({}), 5000);
    const finish = (value: Partial<Row>) => {
      clearTimeout(timer);
      resolve(value);
    };
    const lib = (window as any).jsmediatags;
    if (!lib) return finish({});
    lib.read(file, {
      onError: () => finish({}),
      onSuccess: ({ tags }: any) => {
        const { title, artist, album, picture } = tags;
        const art =
          picture?.data?.length < 2000000 &&
          /^image\/(png|jpeg|webp)$/i.test(picture.format)
            ? URL.createObjectURL(
                new Blob([new Uint8Array(picture.data)], {
                  type: picture.format,
                }),
              )
            : undefined;
        finish({ title, artist, album, art });
      },
    });
  });
}
type Props = {
  music?: string;
  folders?: { Name: string; FolderId: string }[];
  sync: () => Promise<void>;
};
export default function DirectUpload({ music, folders, sync }: Props) {
  const uid = auth.currentUser?.uid;
  const storage = "media:history:" + uid + ":" + (music || "play");
  const [history, save] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage) || "[]");
    } catch {
      return [];
    }
  });
  const [rows, set] = useState<Row[]>([]),
    [busy, wait] = useState(false),
    [loading, scan] = useState(false),
    [note, say] = useState(""),
    [move, guide] = useState<MoveFolder>(),
    [organized, organize] = useState(false),
    [paused, pause] = useState(false);
  const controller = useRef<AbortController | null>(null),
    hold = useRef(false),
    urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      controller.current?.abort();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );
  async function add(files: FileList | null) {
    if (!files || busy || loading) return;
    const batch = Array.from(files).filter((f) =>
      music ? audio.test(f.name) : video.test(f.name) || caption.test(f.name),
    );
    say(
      batch.length === files.length
        ? ""
        : files.length - batch.length + " arquivo(s) incompatíveis ignorados.",
    );
    scan(true);
    try {
      const items: Row[] = [];
      for (const file of batch) {
        const info = music
          ? await metadata(file).catch(() => ({}) as Partial<Row>)
          : {};
        if (info.art) urls.current.push(info.art);
        items.push({ ...info, file, status: "Na fila", progress: 0 });
      }
      set((prev) =>
        [...prev, ...items].sort(
          (a, b) =>
            Number(caption.test(a.file.name)) -
            Number(caption.test(b.file.name)),
        ),
      );
    } finally {
      scan(false);
    }
  }
  function plan(row: Row): Job {
    const file = row.file;
    let name = file.name;
    const videos = rows.filter((r) => video.test(r.file.name));
    if (caption.test(name) && videos.length === 1 && rows.length === 2)
      name = subtitleName(videos[0].file.name, name);
    const ep = music ? undefined : episode(name);
    const root =
      music ||
      folders?.find((x) =>
        ep ? /^s[eé]ries$/i.test(x.Name) : /^(cinema|filmes)$/i.test(x.Name),
      )?.FolderId ||
      "";
    const path =
      ep ||
      (music && organized
        ? [row.artist || "Artista desconhecido", row.album || "Sem álbum"].map(
            (s) => String(s).replace(/[\\/]/g, "-").trim(),
          )
        : []);
    return { file, name, root, path, series: !!ep };
  }
  async function run() {
    if (!uid || controller.current) return;
    const ctrl = new AbortController();
    controller.current = ctrl;
    wait(true);
    guide(undefined);
    say("Conectando ao Google Drive…");
    let changed = false,
      log = history;
    const gate = async () => {
      while (hold.current && !ctrl.signal.aborted)
        await new Promise((resolve) => setTimeout(resolve, 160));
      ctrl.signal.throwIfAborted();
      if (uid !== auth.currentUser?.uid) throw Error("Conta alterada.");
    };
    try {
      const send = driveClient(await googleToken(), ctrl.signal, gate);
      say("");
      for (const row of rows) {
        if (row.done) continue;
        await gate();
        const job = plan(row);
        function update(status: string, progress = 0, done = false) {
          Object.assign(row, { status, progress, done });
          set([...rows]);
        }
        try {
          if (!job.root || (job.series && !job.path[0]))
            throw Error("Confira o destino e o nome da série.");
          update("Conferindo");
          const status = await send(job, (p) =>
            update(p <= 0.2 ? "Conferindo" : "Enviando", p),
          );
          update(status, 1, true);
          changed = true;
          log = [
            new Date().toLocaleString("pt-BR") +
              " · " +
              job.name +
              " · " +
              status,
            ...log,
          ].slice(0, 30);
          save(log);
          try {
            localStorage.setItem(storage, JSON.stringify(log));
          } catch {}
        } catch (e) {
          if (ctrl.signal.aborted) {
            update("Cancelado");
            break;
          }
          update(e instanceof Error ? e.message : "Erro de conexão.");
          if (e instanceof MoveFolder) {
            guide(e);
            break;
          }
        }
      }
    } catch (e) {
      say(
        ctrl.signal.aborted
          ? "Fila cancelada."
          : e instanceof Error
            ? e.message
            : "Confira a autorização do Drive.",
      );
    } finally {
      if (changed && !ctrl.signal.aborted && uid === auth.currentUser?.uid) {
        say("Cópias conferidas. Solicitando sincronização…");
        await sync();
        say("Confira o status da sincronização na biblioteca.");
      }
      controller.current = null;
      hold.current = false;
      pause(false);
      wait(false);
    }
  }
  const total = rows.reduce((n, r) => n + r.file.size, 0);
  const percent = Math.floor(
    (100 * rows.reduce((n, r) => n + r.file.size * r.progress, 0)) /
      (total || 1),
  );
  const disabled = busy || loading;
  const picker = (dir: boolean) => (
    <label className="du-pick">
      {dir ? "Selecionar pasta" : "Escolher arquivos"}
      <input
        type="file"
        multiple
        disabled={disabled}
        ref={(el) => {
          if (el && dir) el.setAttribute("webkitdirectory", "");
        }}
        accept={
          music
            ? ".mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
            : ".mp4,.mkv,.webm,.mov,.avi,.wmv,.m4v,.srt,.vtt"
        }
        onChange={(e) => {
          void add(e.currentTarget.files);
          e.currentTarget.value = "";
        }}
      />
    </label>
  );
  return (
    <section
      className="seed-import du"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void add(e.dataTransfer.files);
      }}
    >
      <header>
        <strong>
          {music ? "Enviar músicas" : "Enviar filmes, séries e legendas"}
        </strong>
        <small>Direto ao Google Drive</small>
      </header>
      <p>
        {music
          ? "Arraste faixas ou escolha uma pasta de álbuns."
          : "Arraste os vídeos e as legendas SRT ou VTT com o mesmo nome. Para séries, use Nome da série S01E01.mp4."}
      </p>
      <div className="ma-row">
        {picker(false)}
        {picker(true)}
      </div>
      {music && (
        <label>
          <input
            type="checkbox"
            checked={organized}
            disabled={disabled || rows.some((r) => r.done)}
            onChange={(e) => organize(e.target.checked)}
          />{" "}
          Organizar por artista e álbum
        </label>
      )}
      {!!rows.length && (
        <>
          <p>
            {rows.filter((r) => r.done).length} de {rows.length} ·{" "}
            {(total / 1048576).toFixed(1)} MB · {percent}%
          </p>
          <progress value={percent} max={100} />
          <div className="du-list">
            {rows.map((r, i) => {
              const job = plan(r);
              return (
                <div className="du-item" key={r.file.name + '-' + r.file.lastModified + '-' + i} data-complete={r.done || undefined}>
                  {r.art && <img width="42" height="42" alt="" src={r.art} />}
                  <div>
                    <strong>{r.title || job.name}</strong>
                    <small>
                      {[
                        music ? "Music" : job.series ? "Séries" : "Cinema",
                        ...job.path,
                        r.title ? job.name : "",
                      ]
                        .filter(Boolean)
                        .join(" / ")}
                    </small>
                    {r.title && !organized && (
                      <small>
                        {[r.artist, r.album].filter(Boolean).join(" · ")}
                      </small>
                    )}
                    <small>
                      {r.done && <span className="du-check" aria-hidden="true">✓ </span>}
                      {r.status}{" "}
                      {r.progress > 0 ? Math.floor(r.progress * 100) + "%" : ""}
                      {r.progress > 0 && !r.done && <progress aria-label={'Envio de ' + job.name} value={r.progress} max={1} />}
                    </small>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={"Retirar " + job.name}
                    onClick={() => set(rows.filter((x) => x !== r))}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
          <div className="ma-row">
            {busy ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    hold.current = !paused;
                    pause(!paused);
                  }}
                >
                  {paused ? "Retomar" : "Pausar"}
                </button>
                <button
                  type="button"
                  onClick={() => controller.current?.abort()}
                >
                  Cancelar
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="ma-main"
                  disabled={loading || rows.every((r) => r.done)}
                  onClick={run}
                >
                  Enviar ao Drive
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    set([]);
                    say("");
                    guide(undefined);
                    urls.current.forEach((u) => URL.revokeObjectURL(u));
                    urls.current = [];
                  }}
                >
                  Limpar fila
                </button>
              </>
            )}
          </div>
        </>
      )}
      <div role="status">{loading ? "Lendo arquivos…" : note}</div>
      {move && (
        <p>
          {move.message}{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://drive.google.com/drive/folders/" + move.id}
          >
            Abrir pasta
          </a>{" "}
          ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://drive.google.com/drive/folders/" + move.root}
          >
            Ver destino
          </a>
        </p>
      )}
      {!!history.length && (
        <details>
          <summary>Últimos envios neste aparelho</summary>
          {history.map((item, i) => (
            <p key={i}>{item}</p>
          ))}
          <button
            type="button"
            onClick={() => {
              save([]);
              localStorage.removeItem(storage);
            }}
          >
            Apagar histórico local
          </button>
        </details>
      )}
    </section>
  );
}

import { hubMotion } from "@shared/motion/hubMotion";
import { useEffect, useMemo, useRef, useState } from "react";
import { auth } from "@/lib/authClient";
import { HubSelect } from "@/shared/components/HubSelect";
import {
  MoreHorizontal,
  SlidersHorizontal,
  Captions,
  Music,
  Film,
  LayoutGrid,
  List,
  Trash2,
} from "lucide-react";
import { googleToken } from "./SeedImport";
import { request } from "./mediaSession";
import { bytes } from "./types";
import {
  clean,
  catalogCover,
  runtime,
  format,
  genres,
  quality,
  stem,
  subtitle,
  duplicateKey,
  driveAccess,
  folderType,
  type Kind,
  type Change,
  type Entry,
  type EventRow,
  type Item,
} from "./catalogDrive";
import "./driveCatalog.css";

const names: Record<string, string> = {
  Movie: "Filme",
  Series: "Série",
  Episode: "Episódio",
  Music: "Faixa",
};
const driveURL = (id: string) =>
  "https://drive.google.com/open?id=" + encodeURIComponent(id);
const size = (rows: Item[]) =>
  rows.reduce((a, b) => a + Number(b.bytes || 0), 0);
const when = (x: Item) => Number(x.added) || Date.parse(String(x.added)) || 0;
const audioReview = (x: Item) =>
  x.kind !== "Series" && (!x.codec || x.codec.toLowerCase() === "unknown");
const audioSupport = (x: Item) =>
  /^(a_)?(e?ac-?3|dts.*|truehd|mlp)$/i.test(x.codec || "");
const emptyFile = (x: Item) => !!x.fileId && Number(x.bytes) === 0;
const missing = (x: Item) =>
  x.kind === "Music" ? !x.artist || !x.album : !x.tmdb;
const noArt = (x: Item) => !(x.picture || x.folderArt || x.release || x.poster);
function msg(err: unknown) {
  const code = (err as { code?: string })?.code;
  switch (code) {
    case "auth/popup-blocked":
      return "O navegador bloqueou o Google. Permita pop-ups para este site e tente novamente.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "A janela do Google foi fechada antes da autorização. Tente novamente.";
    case "auth/user-mismatch":
      return "Escolha a mesma conta Google usada para entrar no Hub Central.";
    case "auth/unauthorized-domain":
      return "O endereço do Hub precisa ser autorizado no Firebase Authentication.";
    case "auth/network-request-failed":
      return "Falha na conexão com o Google. Verifique a rede e tente novamente.";
    default:
      return err instanceof Error ? err.message : "Não foi possível concluir.";
  }
}
const keyOf = (x: Item) => x.id;
function readHistory(key: string): EventRow[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <HubSelect
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {[...new Set(options.filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }))
        .map((x) => (
          <option key={x}>{x}</option>
        ))}
    </HubSelect>
  );
}
type Props = {
  kind: Kind;
  revision: object;
  refresh: () => Promise<void>;
  onReview?: (active: boolean) => void;
};
export default function DriveCatalog({
  kind,
  revision,
  refresh,
  onReview,
}: Props) {
  const music = kind === "music",
    uid = auth.currentUser?.uid,
    store = "drive-actions-v1:" + uid + ":" + kind;
  const [history, log] = useState<EventRow[]>(() => readHistory(store));
  const [items, set] = useState<Item[]>([]),
    [busy, wait] = useState(false),
    [note, say] = useState(""),
    [loading, loadingSet] = useState(true);
  const [expanded, expand] = useState(false);
  const [filters, change] = useState<Record<string, string>>({}),
    [sort, order] = useState("Título"),
    [grid, layout] = useState(!music);
  const [page, jump] = useState(1),
    [limit, resize] = useState(music ? 25 : 24);
  const [selected, select] = useState<string[]>([]),
    [menu, open] = useState(""),
    [editing, edit] = useState<Item>();
  const [art, paint] = useState<Record<string, string>>({});
  const [intent, prepareReview] = useState<{ list: Item[]; back?: EventRow }>();
  const anchor = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const [check, review] = useState<Change[]>([]),
    [chosen, mark] = useState<string[]>([]),
    [restore, undo] = useState(false);
  const [audit, report] = useState<{
    sub: Set<string>;
    missing: Set<string>;
    orphans: Entry[];
    free?: number;
  }>();
  const gridRef = useRef<HTMLDivElement>(null);
  const moveRef = useRef<(() => void) | undefined>(undefined);
  const access = useRef<ReturnType<typeof driveAccess> | undefined>(undefined),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      access.current = undefined;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    async function read() {
      loadingSet(true);
      try {
        const all = new Map<string, Item>();
        for (let offset = 0; !cancelled; offset += 200) {
          const data = await request<{ root: string; items: Item[] }>("music", {
            action: "catalogDrive",
            kind,
            offset,
          });
          if (!Array.isArray(data.items))
            throw Error("Catálogo temporariamente indisponível.");
          for (const row of data.items)
            all.set(row.id, { ...row, root: row.root || data.root });
          if (data.items.length < 200) break;
        }
        if (!cancelled) {
          moveRef.current = hubMotion()?.arrange(gridRef.current, "article");
          set([...all.values()]);
          select([]);
          open("");
        }
      } catch (err) {
        if (!cancelled) say(msg(err));
      } finally {
        if (!cancelled) loadingSet(false);
      }
    }
    void read();
    return () => {
      cancelled = true;
    };
  }, [kind, revision]);
  const duplicates = useMemo(() => {
    const groups = new Map<string, Item[]>();
    for (const x of items)
      if (x.fileId) {
        const k = duplicateKey(x);
        groups.set(k, [...(groups.get(k) || []), x]);
      }
    const copies = [...groups.values()].filter((g) => g.length > 1);
    return {
      ids: new Set(copies.flat().map(keyOf)),
      bytes: size(copies.flatMap((g) => g.slice(1))),
    };
  }, [items]);
  const match = useMemo(
    () =>
      items
        .filter((x) => {
          const f = filters;
          if (
            f.q &&
            !clean(
              [x.title, x.artist, x.album, x.series, x.folder, x.filename].join(
                " ",
              ),
            ).includes(clean(f.q))
          )
            return false;
          if (
            (f.kind && names[x.kind] !== f.kind) ||
            (f.genre && !genres(x).includes(f.genre)) ||
            (f.year && String(x.year) !== f.year) ||
            (f.ext && format(x) !== f.ext) ||
            (f.codec && x.codec !== f.codec) ||
            (f.quality && quality(x) !== f.quality)
          )
            return false;
          if (
            f.sub &&
            (!audit ||
              !x.fileId ||
              audit.sub.has(x.fileId) !== (f.sub === "Com legenda"))
          )
            return false;
          switch (f.status) {
            case "Possíveis duplicatas":
              return duplicates.ids.has(x.id);
            case "Sem capa":
              return noArt(x);
            case "Ficha incompleta":
              return missing(x);
            case "Áudio não identificado":
              return audioReview(x);
            case "Áudio para testar":
              return audioSupport(x);
            case "Tamanho zerado":
              return emptyFile(x);
            case "Sem letra":
              return !x.lyrics;
            case "Ausente no Drive":
              return audit?.missing.has(x.fileId || "");
            default:
              return true;
          }
        })
        .sort((a, b) =>
          sort === "Maiores primeiro"
            ? b.bytes - a.bytes
            : sort === "Mais recentes"
              ? when(b) - when(a)
              : sort === "Artista"
                ? (a.artist || "").localeCompare(b.artist || "", "pt-BR")
                : a.title.localeCompare(b.title, "pt-BR"),
        ),
    [filters, items, sort, audit, duplicates],
  );
  const last = Math.max(1, Math.ceil(match.length / limit)),
    current = Math.min(last, page),
    start = (current - 1) * limit;
  const rows = match.slice(start, start + limit);
  useEffect(() => {
    moveRef.current?.();
    moveRef.current = undefined;
    if (gridRef.current)
      hubMotion()?.cascade(
        gridRef.current.querySelectorAll("article:not([data-seen]) .dc-art"),
      );
    gridRef.current
      ?.querySelectorAll("article:not([data-seen])")
      .forEach((el) => el.setAttribute("data-seen", ""));
  }, [items, start, limit, grid]);
  const coverIds = JSON.stringify(
    rows
      .filter((t) => t.picture && !art[t.id])
      .map(keyOf)
      .slice(0, 6),
  );
  useEffect(() => {
    if (!music || coverIds === "[]") return;
    let cancel = false;
    const ids: string[] = JSON.parse(coverIds);
    request<{ id: string; image: string }[]>("music", {
      action: "catalogDrive",
      kind,
      covers: ids,
    })
      .then((result) => {
        if (!cancel)
          paint((prev) => ({
            ...prev,
            ...Object.fromEntries(
              ids.map((id) => [
                id,
                result.find((t) => t.id === id)?.image || "-",
              ]),
            ),
          }));
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, [coverIds, kind, music]);
  function pick(k: string, v: string) {
    change({ ...filters, [k]: v });
    jump(1);
    open("");
  }
  function filter(k: string, label: string, options: string[]) {
    return (
      <Pick
        label={label}
        options={options}
        value={filters[k] || ""}
        onChange={(v) => pick(k, v)}
      />
    );
  }
  function guard() {
    if (!alive.current || !uid || uid !== auth.currentUser?.uid)
      throw Error("Sessão alterada.");
  }
  async function connect(readOnly = false) {
    guard();
    const token = await googleToken(readOnly ? "inspect" : "manage");
    guard();
    await request("music", { action: "page150", kind, size: 10 });
    return driveAccess(token, guard);
  }
  async function task(fn: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    wait(true);
    open("");
    say("");
    try {
      await fn();
    } catch (err) {
      say(msg(err));
    } finally {
      running.current = false;
      wait(false);
    }
  }
  async function inspect() {
    const client = await connect(true),
      found = new Set<string>(),
      sub = new Set<string>(),
      orphans: Entry[] = [];
    const roots = new Set(
      items.map((x) => x.root).filter((id): id is string => !!id),
    );
    const seen = new Set<string>(),
      known = new Set(items.map((t) => t.fileId));
    async function visit(id: string) {
      if (seen.has(id)) return;
      seen.add(id);
      const files = await client.children(id);
      const media = files.filter(
        (f) =>
          !f.mimeType.startsWith("application/vnd.google-apps.") &&
          (music
            ? /\.(mp3|flac|wav|ogg|opus|aac|m4a)$/i
            : /\.(mp4|mkv|avi|mov|webm|wmv|m4v)$/i
          ).test(f.name),
      );
      for (const f of media) {
        found.add(f.id);
        if (!known.has(f.id) && !f.name.endsWith(".symples.m4a"))
          orphans.push(f);
        if (!music && files.some((s) => subtitle(f.name, s.name)))
          sub.add(f.id);
      }
      for (const f of files) {
        if (f.mimeType === folderType) await visit(f.id);
        else if (
          !music &&
          /\.(srt|vtt)$/i.test(f.name) &&
          !media.some((x) => subtitle(x.name, f.name))
        )
          orphans.push(f);
      }
    }
    for (const root of roots) await visit(root);
    const absent = new Set(
      items.flatMap((x) =>
        x.fileId && !found.has(x.fileId) ? [x.fileId] : [],
      ),
    );
    report({ sub, missing: absent, orphans });
    say("Conferência concluída. Nenhum arquivo alterado.");
  }
  function startReview(list: Item[], back?: EventRow) {
    if (running.current) return;
    access.current = undefined;
    open("");
    edit(undefined);
    say("");
    review([]);
    mark([]);
    prepareReview({ list, back });
  }
  function cancelReview() {
    access.current = undefined;
    prepareReview(undefined);
    review([]);
    mark([]);
    say("");
  }
  async function plan(list: Item[], back?: EventRow) {
    const client = await connect(),
      snapshot = new Map<string, Change>();
    if (back) {
      const file = await client.get(back.file.id);
      if (!file.trashed || file.name !== back.file.name)
        throw Error("Este arquivo não está mais disponível na lixeira.");
      snapshot.set(file.id, { file, root: back.root, extra: false });
    } else {
      for (const x of list) {
        const change = await client.prepare(x);
        const { file, root } = change;
        snapshot.set(file.id, change);
        if (!music) {
          const siblings = await client.children(file.parents![0]);
          for (const f of siblings) {
            if (
              f.id === file.id ||
              f.mimeType.startsWith("application/vnd.google-apps.")
            )
              continue;
            const caption = subtitle(file.name, f.name);
            if (
              caption ||
              f.name === file.name + ".symples.m4a" ||
              f.name === stem(file.name) + ".nfo"
            )
              snapshot.set(f.id, { file: f, root, extra: true });
          }
        }
      }
    }
    if (!snapshot.size) throw Error("Selecione ao menos um arquivo.");
    access.current = client;
    undo(!!back);
    review([...snapshot.values()]);
    mark([...snapshot.values()].filter((x) => !x.extra).map((x) => x.file.id));
  }
  async function commit() {
    const client = access.current;
    if (!client || !check.length) return;
    guard();
    await request("music", { action: "page150", kind, size: 10 });
    const done: EventRow[] = [],
      errors: string[] = [];
    for (const x of check.filter((x) => chosen.includes(x.file.id))) {
      try {
        const file = await client.move(x, !restore);
        done.unshift({ ...x, file, trash: !restore, at: Date.now() });
        const next = [...done, ...history].slice(0, 500);
        log(next);
        try {
          localStorage.setItem(store, JSON.stringify(next));
        } catch {
          errors.push("Histórico local indisponível.");
        }
      } catch (err) {
        errors.push(x.file.name + " · " + msg(err));
      }
    }
    access.current = undefined;
    review([]);
    select([]);
    prepareReview(undefined);
    mark([]);
    if (done.length) {
      if (!restore) {
        const removed = new Set(done.map((x) => x.file.id));
        set((prev) => prev.filter((x) => !x.fileId || !removed.has(x.fileId)));
      }
      report(undefined);
      change({});
      jump(1);
      try {
        await request(
          music ? "music" : "sync",
          music ? { action: "sync" } : {},
        );
        await refresh();
      } catch {
        errors.push("Drive alterado. Execute a sincronização novamente.");
      }
    }
    say(
      done.length +
        (restore ? " restaurado(s)." : " enviado(s) à lixeira.") +
        " " +
        errors.join(" "),
    );
  }
  const reviewing = !!intent,
    isEditing = !!editing;
  useEffect(() => {
    onReview?.(reviewing);
    return () => onReview?.(false);
  }, [onReview, reviewing]);
  useEffect(() => {
    if (reviewing || isEditing || note) {
      if (anchor.current && reviewing) anchor.current.scrollTop = 0;
      anchor.current?.scrollIntoView({ block: "nearest" });
      if (reviewing) anchor.current?.focus({ preventScroll: true });
    }
  }, [reviewing, isEditing, note, check.length]);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest(".dc-tools"))
        open("");
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);
  const pending = check.filter((x) => chosen.includes(x.file.id));
  const archived = history.filter(
    (v, i) =>
      v.trash && history.findIndex((x) => x.file.id === v.file.id) === i,
  );
  const available = rows.filter(
    (x) => x.fileId && x.root && x.kind !== "Series",
  );
  const selectedRows = items.filter((x) => selected.includes(x.id));
  const pages = (
    <div className="dc-page">
      <small>
        {match.length ? start + 1 : 0}–{Math.min(start + limit, match.length)}{" "}
        de {match.length}
      </small>
      <HubSelect
        aria-label="Itens por página"
        value={limit}
        onChange={(e) => {
          resize(+e.target.value);
          jump(1);
        }}
      >
        {(music ? [25, 50, 100] : [12, 24, 48]).map((n) => (
          <option value={n} key={n}>
            {n} por página
          </option>
        ))}
      </HubSelect>
      <button disabled={current === 1} onClick={() => jump(current - 1)}>
        Anterior
      </button>
      <span>
        {current} / {last}
      </span>
      <button disabled={current >= last} onClick={() => jump(current + 1)}>
        Próxima
      </button>
    </div>
  );
  return (
    <section
      className={selected.length ? "dc dc-selecting" : "dc"}
      aria-label="Gerenciar acervo"
      onKeyDown={(e) => {
        if (e.key === "Escape") open("");
      }}
    >
      <div className="dc-row">
        <h2>Acervo</h2>
        <span>
          {items.length} itens · {bytes(size(items))}
        </span>
        <button
          aria-label="Grade"
          aria-pressed={grid}
          onClick={() => layout(true)}
        >
          <LayoutGrid size={17} />
        </button>
        <button
          aria-label="Lista"
          aria-pressed={!grid}
          onClick={() => layout(false)}
        >
          <List size={17} />
        </button>
      </div>
      <div className="dc-row">
        <input
          type="search"
          placeholder={
            music
              ? "Música, artista, álbum ou pasta"
              : "Filme, série ou episódio"
          }
          aria-label="Buscar no acervo"
          value={filters.q || ""}
          onChange={(e) => pick("q", e.target.value)}
        />
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <SlidersHorizontal size={15} />
          Filtros{" "}
          {Object.entries(filters).filter(([k, v]) => k !== "q" && v).length ||
            ""}
        </button>
        {expanded && (
          <div className="dc-row dc-filters">
            {!music && filter("kind", "Tipo", ["Filme", "Série", "Episódio"])}
            {filter("genre", "Gênero", items.flatMap(genres))}
            {filter("ext", "Formato", items.map(format))}
            {filter(
              "year",
              "Ano",
              items.map((x) => String(x.year || "")),
            )}
            {music
              ? filter("quality", "Qualidade", items.map(quality))
              : filter(
                  "codec",
                  "Áudio",
                  items.map((x) =>
                    x.codec === "unknown" ? "" : x.codec || "",
                  ),
                )}
            {!music &&
              audit &&
              filter("sub", "Legenda", ["Com legenda", "Sem legenda"])}
            {filter("status", "Revisão", [
              "Possíveis duplicatas",
              "Ficha incompleta",
              "Sem capa",
              "Tamanho zerado",
              ...(music
                ? ["Sem letra"]
                : ["Áudio não identificado", "Áudio para testar"]),
              ...(audit ? ["Ausente no Drive"] : []),
            ])}
          </div>
        )}
        <HubSelect
          aria-label="Ordem"
          value={sort}
          onChange={(e) => {
            order(e.target.value);
            jump(1);
          }}
        >
          {[
            "Título",
            "Mais recentes",
            "Maiores primeiro",
            ...(music ? ["Artista"] : []),
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </HubSelect>
        {Object.values(filters).some(Boolean) && (
          <button
            onClick={() => {
              change({});
              jump(1);
            }}
          >
            Limpar
          </button>
        )}
      </div>

      <div className="dc-review-area" ref={anchor} tabIndex={-1}>
        <p id="catalog-review" role="status">
          {busy
            ? reviewing && !check.length
              ? "Aguardando autorização do Google e conferindo os arquivos…"
              : "Verificando no Drive…"
            : note || (loading ? "Carregando acervo…" : "")}
        </p>
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void task(async () => {
                await request("music", {
                  action: "catalogDrive",
                  kind,
                  id: editing.id,
                  edit: {
                    title: editing.title,
                    artist: editing.artist,
                    album: editing.album,
                  },
                });
                edit(undefined);
                await refresh();
                say("Ficha atualizada.");
              });
            }}
          >
            <h3>Editar ficha do catálogo</h3>
            <div className="dc-row">
              <input
                aria-label="Título"
                required
                maxLength={240}
                value={editing.title}
                onChange={(e) => edit({ ...editing, title: e.target.value })}
              />
              {music && (
                <>
                  <input
                    aria-label="Artista"
                    placeholder="Artista"
                    value={editing.artist || ""}
                    onChange={(e) =>
                      edit({ ...editing, artist: e.target.value })
                    }
                  />
                  <input
                    aria-label="Álbum"
                    placeholder="Álbum"
                    value={editing.album || ""}
                    onChange={(e) =>
                      edit({ ...editing, album: e.target.value })
                    }
                  />
                </>
              )}
              <button type="button" onClick={() => edit(undefined)}>
                Cancelar
              </button>
              <button disabled={busy}>Salvar</button>
            </div>
          </form>
        )}
        {intent && !check.length && (
          <section className="dc-confirm" aria-label="Revisão do Drive">
            <h3>{intent.back ? "Restaurar arquivo" : "Excluir do acervo"}</h3>
            <strong>
              {intent.back?.file.name ||
                (intent.list.length === 1
                  ? intent.list[0].title
                  : intent.list.length + " itens selecionados")}
            </strong>
            <p>
              Acesse o Google Drive com a conta do Hub para conferir os
              arquivos. A alteração só acontece após a confirmação final.
            </p>
            <div className="dc-row">
              <button type="button" disabled={busy} onClick={cancelReview}>
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => task(() => plan(intent.list, intent.back))}
              >
                {note ? "Tentar novamente" : "Conferir no Google Drive"}
              </button>
            </div>
          </section>
        )}
        {check.length > 0 && (
          <div className="dc-confirm">
            <h3>
              {restore
                ? "Restaurar do Drive"
                : "Revisar envio para a lixeira do Drive"}
            </h3>
            {check.map(({ file, extra }) => (
              <label key={file.id}>
                <input
                  type="checkbox"
                  checked={chosen.includes(file.id)}
                  disabled={busy}
                  onChange={(e) =>
                    mark(
                      e.target.checked
                        ? [...chosen, file.id]
                        : chosen.filter((id) => id !== file.id),
                    )
                  }
                />
                {file.name} · {bytes(Number(file.size))}
                {extra ? " · Associado" : ""}
              </label>
            ))}
            <p>
              {pending.length} arquivos ·{" "}
              {bytes(pending.reduce((n, x) => n + Number(x.file.size), 0))}.{" "}
              {restore
                ? "O arquivo voltará à pasta original."
                : "O arquivo sairá do catálogo após a sincronização. O Drive pode esvaziar a lixeira após 30 dias."}
            </p>
            <div className="dc-row">
              <button disabled={busy} onClick={cancelReview}>
                Cancelar
              </button>
              <button
                className="dc-danger"
                disabled={busy || !pending.length}
                type="button"
                onClick={() => task(commit)}
              >
                {restore ? "Confirmar restauração" : "Mover para a lixeira"}
              </button>
            </div>
          </div>
        )}
      </div>
      {!reviewing && (
        <>
          <div className="dc-row">
            <button
              disabled={busy || loading || !available.length}
              onClick={() => select(available.map(keyOf))}
            >
              Selecionar página
            </button>
            {selected.length > 0 && (
              <div className="dc-floating">
                <button onClick={() => select([])}>Limpar seleção</button>
                <button
                  className="dc-danger"
                  disabled={busy || loading}
                  onClick={() => startReview(selectedRows)}
                >
                  <Trash2 size={15} /> Revisar {selected.length} ·{" "}
                  {bytes(size(selectedRows))}
                </button>
              </div>
            )}
            {!music && !audit && (
              <button
                disabled={busy || loading || reviewing}
                onClick={() => task(inspect)}
              >
                Verificar legendas
              </button>
            )}
          </div>
          {last > 1 && pages}
          {!loading && !match.length && (
            <p>Nenhum resultado para esta seleção.</p>
          )}
          <div ref={gridRef} className={grid ? "dc-grid" : "dc-list"}>
            {rows.map((x) => {
              const duration = Number(x.duration || x.seconds || 0);
              const cover = catalogCover(x, art[x.id]);
              const tech = [
                format(x),
                x.codec && x.codec !== "unknown" ? x.codec : "",
                music ? quality(x) : "",
              ]
                .filter(Boolean)
                .join(" · ");
              const selectable = available.includes(x);
              return (
                <article key={x.id}>
                  <div className={"dc-art " + (music ? "square" : "")}>
                    {music ? (
                      x.album === "Entre Sol e Neon" ? (
                        <span className="dc-neon" />
                      ) : (
                        <Music />
                      )
                    ) : (
                      <Film />
                    )}
                    {cover && (
                      <img
                        key={cover}
                        loading="lazy"
                        alt=""
                        src={cover}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    {!music && x.fileId && audit?.sub.has(x.fileId) && (
                      <span className="dc-cc" title="Com legenda">
                        <Captions size={17} aria-label="Com legenda" />
                      </span>
                    )}
                  </div>
                  <div className="dc-name">
                    <strong title={x.title}>{x.title}</strong>
                    <small>
                      {[
                        music ? x.artist : x.year,
                        music
                          ? x.album
                          : x.series || genres(x)[0] || names[x.kind],
                        runtime(duration, music),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    <small>{x.bytes ? bytes(x.bytes) : names[x.kind]}</small>
                  </div>
                  <div className="dc-tools">
                    {selectable && (
                      <input
                        type="checkbox"
                        aria-label={"Selecionar " + x.title}
                        checked={selected.includes(x.id)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...selected, x.id]
                              : selected.filter((id) => id !== x.id),
                          )
                        }
                      />
                    )}
                    <button
                      aria-label={"Opções de " + x.title}
                      disabled={busy || loading}
                      aria-expanded={menu === x.id}
                      onClick={() => open(menu === x.id ? "" : x.id)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                    {menu === x.id && (
                      <div
                        className="dc-pop"
                        ref={(el) => {
                          if (el && el.getBoundingClientRect().left < 8) {
                            el.style.left = "0";
                            el.style.right = "auto";
                          }
                        }}
                      >
                        {tech && <div className="dc-tech">{tech}</div>}
                        <button
                          onClick={() => {
                            edit(x);
                            open("");
                          }}
                        >
                          Editar informações
                        </button>
                        {x.fileId && (
                          <>
                            <a
                              href={driveURL(x.fileId)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Abrir no Drive ↗
                            </a>
                            <a
                              href={
                                "https://drive.google.com/uc?export=download&id=" +
                                encodeURIComponent(x.fileId)
                              }
                              target="_blank"
                              rel="noreferrer"
                            >
                              Baixar arquivo
                            </a>
                          </>
                        )}
                        <button
                          onClick={() =>
                            task(async () => {
                              await request(
                                music ? "music" : "sync",
                                music ? { action: "sync" } : {},
                              );
                              await refresh();
                              say("Catálogo sincronizado.");
                            })
                          }
                        >
                          Atualizar catálogo
                        </button>
                        {!music &&
                          x.kind !== "Episode" &&
                          Number(x.tmdb) > 0 && (
                            <button
                              onClick={() => {
                                if (
                                  confirm(
                                    "Atualizar a ficha e as imagens de " +
                                      x.title +
                                      " pelo TMDB?",
                                  )
                                )
                                  void task(async () => {
                                    await request("correct", {
                                      id: x.id,
                                      tmdb: x.tmdb,
                                    });
                                    await refresh();
                                    say("Metadados atualizados.");
                                  });
                              }}
                            >
                              Atualizar metadados
                            </button>
                          )}
                        {selectable && (
                          <button
                            type="button"
                            className="dc-danger"
                            onClick={() => startReview([x])}
                          >
                            Excluir do acervo
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {last > 1 && pages}
        </>
      )}
      <details>
        <summary>
          Armazenamento e integridade · {duplicates.ids.size} possíveis
          duplicatas
        </summary>
        <p>
          {items.filter(missing).length} fichas incompletas ·{" "}
          {items.filter(noArt).length} sem capa · até {bytes(duplicates.bytes)}{" "}
          em cópias estimadas. Arquivos na lixeira ainda ocupam espaço.
        </p>
        <div className="dc-row">
          {Object.entries({
            "Sem capa": items.filter(noArt).length,
            "Ficha incompleta": items.filter(missing).length,
            "Possíveis duplicatas": duplicates.ids.size,
            "Tamanho zerado": items.filter(emptyFile).length,
            ...(music
              ? {}
              : {
                  "Áudio não identificado": items.filter(audioReview).length,
                  "Áudio para testar": items.filter(audioSupport).length,
                }),
            ...(audit ? { "Ausente no Drive": audit.missing.size } : {}),
          }).map(
            ([label, count]) =>
              count > 0 && (
                <button
                  key={label}
                  onClick={(e) => {
                    change({ status: label });
                    jump(1);
                    expand(true);
                    e.currentTarget
                      .closest(".dc")
                      ?.scrollIntoView({ block: "start" });
                  }}
                >
                  {label} · {count}
                </button>
              ),
          )}
        </div>
        {!music && (
          <p>
            {items.filter((x) => x.kind === "Movie").length} filmes ·{" "}
            {items.filter((x) => x.kind === "Series").length} séries ·{" "}
            {items.filter((x) => x.kind === "Episode").length} episódios. AC-3,
            DTS e formatos semelhantes podem precisar do decodificador do Play.
          </p>
        )}
        {[...items]
          .sort((a, b) => b.bytes - a.bytes)
          .slice(0, 5)
          .map((x) => (
            <p key={x.id}>
              {x.title} · {bytes(x.bytes)}
            </p>
          ))}
        <button
          disabled={busy || loading || reviewing}
          onClick={() => task(inspect)}
        >
          Conferir pastas no Drive
        </button>
        {audit && (
          <>
            <p>
              {audit.missing.size} ausentes · {audit.orphans.length} sem vínculo
              · {audit.sub.size} vídeos com legendas
            </p>
            {audit.orphans.map((x) => (
              <p key={x.id}>
                <a href={driveURL(x.id)} target="_blank" rel="noreferrer">
                  {x.name} ↗
                </a>
              </p>
            ))}
          </>
        )}
      </details>
      <details>
        <summary>
          Lixeira e histórico deste aparelho · {archived.length}
        </summary>
        {history.length === 0 && (
          <p>Nenhuma alteração registrada neste navegador.</p>
        )}
        {history.map((x, i) => (
          <div className="dc-row" key={i}>
            <small>
              {new Date(x.at).toLocaleString("pt-BR")} ·{" "}
              {x.trash ? "Lixeira" : "Restaurado"} · {x.file.name}
            </small>
            {archived.includes(x) && (
              <button
                disabled={busy || reviewing}
                onClick={() => startReview([], x)}
              >
                Restaurar
              </button>
            )}
          </div>
        ))}
        <a
          href="https://drive.google.com/drive/trash"
          target="_blank"
          rel="noreferrer"
        >
          Abrir lixeira do Google Drive ↗
        </a>
      </details>
    </section>
  );
}

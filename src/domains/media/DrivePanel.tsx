import { HubSelect } from "@/shared/components/HubSelect";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Music2,
  RefreshCw,
  HardDrive,
  Cloud,
  LayoutDashboard,
  Users,
  LibraryBig,
  ListChecks,
  Settings2,
} from "lucide-react";
import { SectionNav } from "@/shared/experience/SectionNav";
import { bytes } from "./types";
const host = "https://filmes.hubsymples.com.br";
type FileRow = {
  id: string;
  name: string;
  kind: string;
  bytes: number;
  poster: number;
  tmdb: string;
  family: number;
};
type Profile = {
  id: string;
  name: string;
  avatar: number;
  kids: number;
  locked: number;
};
type Data = {
  self: string;
  daily?: { day: string; used: number; capacity: number }[];
  samples40?: { device:string; label:string; firstMs:number; listMs:number; stalls:number; waitMs:number; stamp:number }[];
  faults?: { name: string; code: number; stamp: number }[];
  totals?: { titles: number; seconds: number; ends: number };
  storage?: {
    usage: string;
    limit?: string;
    usageInDrive: string;
    usageInDriveTrash: string;
  };
  files: FileRow[];
  devices: {
    id: string;
    label: string;
    expiry: number;
    activeName?: string;
    owner: number;
  }[];
  profiles: Profile[];
  requests: { id: string; title: string; profile: string; status: string }[];
  folders: { Name: string; FolderId: string }[];
  style: {
    name?: string;
    color?: string;
    shape?: string;
    focus?: string;
    rows?: string;
    logo?: string;
    idle?: number;
    trailers?: boolean;
    motion?: string;
  };
  synced: string;
  syncLog?: {
    at: number;
    auto: boolean;
    incremental?: boolean;
    updatedFolders?: number;
    unchanged?: boolean;
    seen: number;
    removed: number;
    metadata: number;
    ok: boolean;
  }[];
  tmdb: boolean;
};
type Match = { id: number; name: string; date: string };
async function request<T>(op: string, data?: object): Promise<T> {
  const res = await fetch(host + "/cinema/" + op, {
    credentials: "include",
    cache: "no-store",
    ...(data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Cinema": "1" },
          body: JSON.stringify(data),
        }
      : {}),
  });
  if ([401, 403].includes(res.status))
    throw Error(
      "Entre como administrador do Symples Play neste navegador e atualize o painel.",
    );
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Não foi possível concluir.");
  return json;
}
const sections = [
  ["", "Visão geral", LayoutDashboard],
  ["storage", "Armazenamento", HardDrive],
  ["library", "Metadados", LibraryBig],
  ["music","Symples Music",Music2],
  ["users", "Perfis e telas", Users],
  ["processing", "Pedidos", ListChecks],
  ["infra", "Conexões", Cloud],
  ["insights", "Personalização", Settings2],
] as const;
export default function DrivePanel({
  tab,
  go,
  disk,
}: {
  tab: string;
  go: (s: string) => void;
  disk: (h: { available: number; total: number }) => ReactNode;
}) {
  const [selected, select] = useState<string[]>([]);
  const [art, setArt] = useState<{
    id: string;
    images: { type: string; thumbnailUrl: string; url: string }[];
  }>();
  const [d, set] = useState<Data>(),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [filter, search] = useState(""),
    [matches, show] = useState<{ id: string; rows: Match[] }>();
  async function load(op = "manage", data?: object) {
    wait(true);
    note("");
    try {
      if (data) await request(op, data);
      set(await request<Data>("manage"));
      show(undefined);
      setArt(undefined);
      select([]);
      note(
        (data ? "Alteração concluída · " : "") +
          "Consulta às " +
          new Date().toLocaleTimeString("pt-BR"),
      );
    } catch (e) {
      set(undefined);
      note(e instanceof Error ? e.message : "Conexão indisponível");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
    const focus = () => {
      void load();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, []);
  const files = d?.files || [],
    video = files.filter((f) => f.kind !== "Series"),
    sum = (f: FileRow[]) => f.reduce((s, i) => s + Number(i.bytes || 0), 0);
  const q = d?.storage,
    total = Number(q?.limit),
    used = Number(q?.usage),
    available = Math.max(0, total - used);
  const byTitle = new Map<string, FileRow[]>();
  for (const f of video) {
    const key = f.name.normalize("NFC").trim().toLowerCase() + "|" + f.bytes;
    const group = byTitle.get(key) || [];
    group.push(f);
    byTitle.set(key, group);
  }
  const duplicates = Array.from(byTitle.values()).filter(group => group.length > 1 && Number(group[0]?.bytes) > 0);
  const pending = d?.requests.filter((r) => r.status !== "Concluído") || [];
  const folders = d?.folders.map((f) => (
    <a
      key={f.FolderId}
      target="_blank"
      rel="noreferrer"
      href={
        "https://drive.google.com/drive/folders/" +
        encodeURIComponent(f.FolderId)
      }
    >
      Adicionar em {f.Name} ↗
    </a>
  ));
  const profileForm = (p?: Profile) => (
    <form
      key={p?.id || "new"}
      className="ma-fields"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void load(p ? "edit" : "profile", {
          id: p?.id,
          ...Object.fromEntries(f),
        });
        if (!p) e.currentTarget.reset();
      }}
    >
      <label>
        Nome
        <input name="name" required maxLength={24} defaultValue={p?.name} />
      </label>
      <fieldset>
        <legend>Avatar</legend>
        {["Coral", "Azul", "Lilás", "Rosa", "Verde", "Mel"].map((v, i) => (
          <label key={v}>
            <input
              type="radio"
              name="avatar"
              value={i}
              defaultChecked={i === (p?.avatar || 0)}
            />
            {v}
          </label>
        ))}
      </fieldset>
      {p && (
        <>
          <label>
            PIN opcional
            <input
              type="password"
              autoComplete="new-password"
              name="pin"
              pattern="[0-9]{4,8}"
              placeholder={p.locked ? "Manter PIN" : "4 a 8 dígitos"}
            />
          </label>
          {!!p.locked && (
            <label>
              <input type="checkbox" name="clear" />
              Remover PIN
            </label>
          )}
          <label>
            <input type="checkbox" name="kids" defaultChecked={!!p.kids} />
            Infantil · só títulos liberados
          </label>
        </>
      )}
      <button disabled={busy}>{p ? "Salvar" : "Criar perfil"}</button>
      {p && p.id !== "home" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Excluir " +
                  p.name +
                  " e guardar por 30 dias na lixeira do Symples Play?",
              )
            )
              void load("remove", { id: p.id });
          }}
        >
          Excluir
        </button>
      )}
    </form>
  );
  return (
    <div className="ma">
      <header className="ma-line">
        <div>
          <small>MÍDIA · {tab==="music"?"SYMPLES MUSIC":"SYMPLES PLAY"}</small>
          <h1>{sections.find((s) => s[0] === tab)?.[1]}</h1>
        </div>
        <div className="ma-row">
          <Link to="/media/vps">VPS e Hetzner →</Link>
          <button disabled={busy} onClick={() => load()}>
            <RefreshCw size={16} /> Atualizar
          </button>
        </div>
      </header>
      <SectionNav
        name="Mídia"
        value={tab}
        onChange={go}
        items={sections.map(([id, label, icon], i) => ({
          id,
          label,
          icon,
          group: i < 3 ? "Operação" : "Administração",
        }))}
      />
      <div className="ma-line">
        <span role="status">{busy ? "Consultando serviços…" : msg}</span>
        {tab==="music"?<a href="https://music.hubsymples.com.br/" target="_blank" rel="noreferrer">Abrir Symples Music ↗</a>:!d ? (
          <a href={host + "/gestao"} target="_blank" rel="noreferrer">
            Autorizar no Symples Play ↗
          </a>
        ) : (
          <button
            className="ma-main"
            disabled={busy}
            onClick={() => load("sync", {})}
          >
            Sincronizar agora
          </button>
        )}
      </div>
      {tab==="music"&&<MusicPanel/>}
      {d && (
        <>
          {(!tab || tab === "storage") && (
            <>
              <section className="ma-hero">
                <div>
                  <small>GOOGLE DRIVE</small>
                  <h2>{q ? bytes(used) + " usados" : "Cota indisponível"}</h2>
                  <p>
                    {q
                      ? "A cota da conta inclui Gmail e Fotos."
                      : "Confira a autorização do Google."}
                  </p>
                  <div className="ma-row">{folders}</div>
                </div>
                {q && total > 0 ? (
                  disk({ total, available })
                ) : (
                  <p>
                    {q
                      ? "O Google não informou o limite."
                      : "Sem leitura da conta."}
                  </p>
                )}
              </section>
              <div className="ma-metrics">
                {[
                  ["Filmes", video.filter((f) => f.kind === "Movie")],
                  ["Episódios", video.filter((f) => f.kind === "Episode")],
                  ["Vídeos indexados", video],
                ].map(([name, items]) => (
                  <section key={String(name)}>
                    <small>{String(name)}</small>
                    <strong>{bytes(sum(items as FileRow[]))}</strong>
                    {items.length} arquivos
                  </section>
                ))}
              </div>
              {tab === "storage" && q && (
                <section>
                  <h2>Distribuição da conta</h2>
                  <Usage days={d.daily || []} />
                  {[
                    ["Drive", +q.usageInDrive],
                    ["Lixeira do Drive (incluída)", +q.usageInDriveTrash],
                    [
                      "Demais serviços",
                      Math.max(0, used - Number(q.usageInDrive)),
                    ],
                  ].map(([title, n]) => (
                    <p className="ma-line" key={title}>
                      {title}
                      <b>{Number.isFinite(n) ? bytes(Number(n)) : "—"}</b>
                    </p>
                  ))}
                  {used / total >= 0.85 && (
                    <p>Menos de 15% de espaço disponível.</p>
                  )}
                </section>
              )}
              <section>
                <div className="ma-line">
                  <h2>Acompanhamento</h2>
                  <small>
                    Última sincronização registrada ·{" "}
                    {d.synced
                      ? new Date(+d.synced).toLocaleString("pt-BR")
                      : "sem registro"}
                  </small>
                </div>
                {!!d.syncLog?.length && (
                  <details>
                    <summary>
                      Histórico de sincronização ·{" "}
                      {d.syncLog[0].ok
                        ? "Concluída"
                        : "Falha na última tentativa"}
                    </summary>
                    {d.syncLog.map((r) => (
                      <p key={r.at}>
                        {new Date(r.at).toLocaleString("pt-BR")} ·{" "}
                        {r.auto ? "Automática" : "Manual"} ·{" "}
                        {r.incremental && !r.unchanged && <>Incremental · {r.updatedFolders ?? 0} pastas atualizadas · </>}{r.unchanged ? "Sem mudanças na biblioteca" : <>{r.ok ? "Concluída" : "Incompleta"} · {r.seen} itens lidos · {r.removed} removidos do índice · {r.metadata} na seleção do TMDB</>}
                      </p>
                    ))}
                  </details>
                )}
                <div className="ma-row">
                  <button onClick={() => go("library")}>
                    {
                      files.filter((f) => !f.poster && f.kind !== "Episode")
                        .length
                    }{" "}
                    sem capa
                  </button>
                  <button onClick={() => go("processing")}>
                    {pending.length} pedidos
                  </button>
                  <button onClick={() => go("users")}>
                    {d.devices.length} telas
                  </button>
                </div>
              </section>
            </>
          )}
          {tab === "infra" && (
            <section>
              <h2>Serviços do Symples Play</h2>
              <details>
                <summary>Integridade do acervo · {video.length} vídeos</summary>
                <p>{video.filter(f => f.tmdb).length} com identificação TMDB · {video.filter(f => !Number(f.bytes)).length} sem tamanho registrado</p>
                <p>{duplicates.length} possíveis duplicatas por nome e tamanho. Confira os arquivos no Drive antes de alterar o acervo.</p>
                {duplicates.map(group => <p key={group[0]?.id}>{group[0]?.name} · {group.length} arquivos</p>)}
                <p>As legendas externas são verificadas ao abrir o painel de áudio durante a reprodução.</p>
              </details>
              <p>
                Últimos 30 dias · {d.totals?.titles || 0} títulos ·{" "}
                {Math.round((d.totals?.seconds || 0) / 60)} min ·{" "}
                {d.totals?.ends || 0} conclusões
              </p>
              <details><summary>Fluidez por aparelho</summary>
                <p>Última amostra por tela · primeiros 30 segundos ou até o fim de um curta. Sessões privadas ficam de fora.</p>
                {!d.samples40?.length && <p>Aguardando reprodução.</p>}
                {d.samples40?.map(x=><p key={x.device}>{x.label} · {new Date(x.stamp).toLocaleString("pt-BR")} · catálogo {x.listMs} ms · início {x.firstMs} ms · {x.stalls} interrupções · espera {x.waitMs} ms</p>)}
              </details>
              <details><summary>Falhas de reprodução ({d.faults?.length || 0})
                </summary>
                {d.faults?.map((x) => (
                  <p key={x.stamp}>
                    {x.name} ·{" "}
                    {
                      [
                        "Indefinida",
                        "Cancelada",
                        "Rede",
                        "Decodificação",
                        "Formato ou origem",
                      ][x.code]
                    }{" "}
                    · {new Date(x.stamp).toLocaleString("pt-BR")}
                  </p>
                ))}
              </details>
              <p>Google Drive · {q ? "cota recebida" : "revisar acesso"}</p>
              <p>TMDB · {d.tmdb ? "chave configurada" : "sem chave"}</p>
              <p>Cloudflare D1 · painel conectado</p>
              <div className="ma-row">
                {folders}
                <a
                  href={host + "/setup/connect"}
                  target="_blank"
                  rel="noreferrer"
                >
                  Reconectar Google ↗
                </a>
                <a href={host + "/setup"} target="_blank" rel="noreferrer">
                  Gerenciar pastas ↗
                </a>
              </div>
              <p>
                Envie arquivos ou pastas no Drive e sincronize. A leitura
                automática ocorre ao consultar o catálogo, no máximo uma vez por
                hora.
              </p>
            </section>
          )}
          {tab === "users" && (
            <>
              <section>
                <h2>Perfis</h2>
                <p>
                  Para limitar uma criança, use PIN nos demais perfis e libere
                  títulos em Metadados.
                </p>
                {d.profiles.map((p) => (
                  <details key={p.id}>
                    <summary>
                      {p.name} {p.kids ? "· Infantil" : ""}{" "}
                      {p.locked ? "· PIN" : ""}
                    </summary>
                    {profileForm(p)}
                  </details>
                ))}
                <details>
                  <summary>Adicionar perfil</summary>
                  {profileForm()}
                </details>
              </section>
              <section>
                <h2>Aparelhos autorizados</h2>
                {d.devices.map((o) => (
                  <div className="ma-line" key={o.id}>
                    {o.label} #{o.id.slice(-6).toUpperCase()} ·{" "}
                    {o.activeName && <strong>{o.activeName} · </strong>}
                    {o.owner ? "Admin" : "Espectador"} · até{" "}
                    {new Date(o.expiry).toLocaleDateString("pt-BR")}
                    {o.id !== d.self && (
                      <button onClick={() => load("revoke", { id: o.id })}>
                        Revogar
                      </button>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}
          {tab === "processing" && (
            <section>
              <h2>Solicitações</h2>
              {!d.requests.length && <p>Nenhum pedido recebido.</p>}
              {d.requests.map((r) => (
                <div className="ma-line" key={r.id}>
                  {r.title} · {d.profiles.find((p) => p.id === r.profile)?.name}{" "}
                  · {r.status}
                  {r.status !== "Concluído" && (
                    <Link
                      to="/media/processing"
                      state={{ provider: "vps", movieTitle: r.title }}
                    >
                      Preparar no DaVinci ↗
                    </Link>
                  )}
                  <HubSelect
                    aria-label={"Etapa de " + r.title}
                    value={r.status}
                    onChange={(e) =>
                      load("done", { id: r.id, status: e.target.value })
                    }
                  >
                    {[
                      "Pendente",
                      "Em análise",
                      "Preparando",
                      "Indisponível",
                      "Concluído",
                    ].map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </HubSelect>
                </div>
              ))}
            </section>
          )}
          {tab === "insights" && (
            <section>
              <h2>Identidade do site</h2>
              <label>
                <input
                  type="checkbox"
                  defaultChecked={
                    localStorage.getItem("symples-city-posters") === "on"
                  }
                  onChange={(e) =>
                    localStorage.setItem(
                      "symples-city-posters",
                      e.target.checked ? "on" : "off",
                    )
                  }
                />{" "}
                Mostrar cartazes na próxima visita ao cinema da Hub City neste
                navegador
              </label>
              <form
                className="ma-fields"
                onSubmit={(e) => {
                  e.preventDefault();
                  void load(
                    "style",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <label>
                  Nome
                  <input
                    name="name"
                    required
                    maxLength={30}
                    defaultValue={d.style.name || "Symples Play"}
                  />
                </label>
                <label>
                  Destaque
                  <input
                    name="color"
                    type="color"
                    defaultValue={d.style.color || "#ff6154"}
                  />
                </label>
                <label>
                  Logo HTTPS
                  <input
                    type="url"
                    name="logo"
                    placeholder="https://..."
                    defaultValue={d.style.logo}
                  />
                </label>
                <label>
                  Intervalo para modo ambiente (min)
                  <input
                    type="number"
                    min="1"
                    max="60"
                    name="idle"
                    defaultValue={d.style.idle || 4}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="shape"
                    value="wide"
                    defaultChecked={d.style.shape === "wide"}
                  />{" "}
                  Capas horizontais
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="motion"
                    value="off"
                    defaultChecked={d.style.motion === "off"}
                  />{" "}
                  Reduzir movimentos
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="trailers"
                    value="off"
                    defaultChecked={d.style.trailers === false}
                  />{" "}
                  Desligar trailers automáticos
                </label>
                <details>
                  <summary>Filme de destaque</summary>
                  <label>
                    <input
                      type="radio"
                      name="focus"
                      value=""
                      defaultChecked={!d.style.focus}
                    />
                    Automático
                  </label>
                  {files
                    .filter((f) => f.kind !== "Series")
                    .map((f) => (
                      <label key={f.id}>
                        <input
                          type="radio"
                          name="focus"
                          value={f.id}
                          defaultChecked={d.style.focus === f.id}
                        />
                        {f.name}
                      </label>
                    ))}
                </details>
                <Shelves key={d.style.rows} initial={d.style.rows} />
                <button
                  type="button"
                  onClick={(e) => {
                    const form = e.currentTarget.form;
                    if (!form) return;
                    const data = new FormData(form);
                    const preview = form.querySelector("output");
                    if (preview) {
                      preview.hidden = false;
                      preview.style.color = String(data.get("color"));
                      preview.textContent =
                        String(data.get("name")) +
                        " · " +
                        (data.get("shape")
                          ? "Capas horizontais"
                          : "Capas verticais") +
                        " · " +
                        (files.find((f) => f.id === data.get("focus"))?.name ||
                          "Destaque automático");
                    }
                  }}
                >
                  Prévia
                </button>
                <output hidden />
                <button>Salvar</button>
              </form>
            </section>
          )}
          {tab === "library" && (
            <section>
              <input
                aria-label="Filtrar títulos"
                placeholder="Filtrar títulos"
                onChange={(e) => search(e.target.value)}
              />
              <details>
                <summary>Acesso infantil em lote · até 50 títulos</summary>
                <div className="ma-row">
                  {[true, false].map((allow) => (
                    <button
                      disabled={!selected.length || busy}
                      key={String(allow)}
                      onClick={() => {
                        if (
                          confirm(
                            "Atualizar acesso de " +
                              selected.length +
                              " títulos?",
                          )
                        )
                          void load("batch6", { ids: selected, allow });
                      }}
                    >
                      {allow ? "Liberar" : "Restringir"}
                    </button>
                  ))}
                </div>
                {video
                  .filter((f) =>
                    f.name.toLowerCase().includes(filter.toLowerCase()),
                  )
                  .map((f) => (
                    <label key={f.id} style={{ display: "block" }}>
                      <input
                        type="checkbox"
                        checked={selected.includes(f.id)}
                        disabled={
                          selected.length >= 50 && !selected.includes(f.id)
                        }
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...selected, f.id]
                              : selected.filter((k) => k !== f.id),
                          )
                        }
                      />
                      {f.name}
                    </label>
                  ))}
              </details>
              {files
                .filter((f) =>
                  f.name.toLowerCase().includes(filter.toLowerCase()),
                )
                .map((f) => (
                  <details key={f.id}>
                    <summary>
                      {f.name} · {bytes(+f.bytes)}{" "}
                      {!f.poster ? "· Sem capa" : ""}{" "}
                      {files.some(
                        (g) =>
                          g.id !== f.id &&
                          g.name === f.name &&
                          g.bytes === f.bytes,
                      )
                        ? "· Possível duplicata"
                        : ""}
                    </summary>
                    {f.kind !== "Series" && (
                      <button
                        onClick={() =>
                          load("family", { id: f.id, allow: !f.family })
                        }
                      >
                        {f.family
                          ? "Retirar do infantil"
                          : "Liberar no infantil"}
                      </button>
                    )}
                    {f.kind !== "Episode" && (
                      <form
                        className="ma-row"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            const res = await request<{ matches: Match[] }>(
                              "lookup",
                              {
                                id: f.id,
                                title: new FormData(e.currentTarget).get(
                                  "title",
                                ),
                              },
                            );
                            show({ id: f.id, rows: res.matches });
                          } catch {
                            note("Consulta indisponível");
                          }
                        }}
                      >
                        <input
                          name="title"
                          aria-label="Título no TMDB"
                          defaultValue={f.name.replace(/\.[^.]+$/, "")}
                        />
                        <button>Pesquisar no TMDB</button>
                      </form>
                    )}
                    {Number(f.tmdb) > 0 && f.kind !== "Episode" && (
                      <button
                        onClick={async () => {
                          try {
                            setArt({
                              id: f.id,
                              ...(await request<{
                                images: NonNullable<typeof art>["images"];
                              }>("images", { id: f.id })),
                            });
                          } catch {
                            note("Não foi possível buscar as imagens.");
                          }
                        }}
                      >
                        Escolher arte
                      </button>
                    )}
                    {art?.id === f.id && (
                      <div className="ma-row">
                        {art.images.map((i) => (
                          <button
                            key={i.url}
                            onClick={() =>
                              load("art", {
                                id: f.id,
                                type: i.type,
                                url: i.url,
                              })
                            }
                          >
                            <img
                              width="86"
                              loading="lazy"
                              src={i.thumbnailUrl}
                              alt={
                                i.type === "Primary"
                                  ? "Aplicar capa"
                                  : "Aplicar banner"
                              }
                            />
                          </button>
                        ))}
                      </div>
                    )}
                    {matches?.id === f.id &&
                      (!matches.rows.length
                        ? "Nenhum resultado"
                        : matches.rows.map((m) => (
                            <button
                              key={m.id}
                              onClick={() => {
                                if (
                                  confirm(
                                    "Aplicar capa e dados de " + m.name + "?",
                                  )
                                )
                                  void load("correct", {
                                    id: f.id,
                                    tmdb: m.id,
                                  });
                              }}
                            >
                              {m.name} · {m.date}
                            </button>
                          )))}
                  </details>
                ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

const names: Record<string, string> = {
  continue: "Continuar assistindo",
  personal: "Para você",
  top: "Top da casa",
  tonight: "Cinema de hoje",
  recent: "Novidades",
  series: "Séries",
};
function Shelves({ initial }: { initial?: string }) {
  const [rows, change] = useState(() =>
    initial ? initial.split(",").filter((k) => names[k]) : Object.keys(names),
  );
  return (
    <details>
      <summary>Ordem das fileiras</summary>
      <input type="hidden" name="rows" value={rows.join(",") || "none"} />
      {[...rows, ...Object.keys(names).filter((k) => !rows.includes(k))].map(
        (k, i) => (
          <div className="ma-row" key={k}>
            <label>
              <input
                type="checkbox"
                checked={rows.includes(k)}
                onChange={() =>
                  change(
                    rows.includes(k)
                      ? rows.filter((v) => v !== k)
                      : [...rows, k],
                  )
                }
              />
              {names[k]}
            </label>
            {rows.includes(k) && (
              <button
                type="button"
                disabled={!i}
                onClick={() => {
                  const copy = [...rows];
                  copy.splice(i, 1);
                  copy.splice(i - 1, 0, k);
                  change(copy);
                }}
              >
                Mover acima
              </button>
            )}
          </div>
        ),
      )}
    </details>
  );
}

function Usage({ days }: { days: NonNullable<Data["daily"]> }) {
  const newest = days[0],
    prior = days.filter((d) => d.capacity === newest.capacity).at(-1);
  const delta =
    prior && newest ? Date.parse(newest.day) - Date.parse(prior.day) : 0;
  const rate =
    prior && delta > 0 ? ((newest.used - prior.used) * 86400000) / delta : 0;
  return (
    <details>
      <summary>Ocupação nas consultas · {days.length} dias registrados</summary>
      <p>
        {days.length >= 3 && rate > 0
          ? "Estimativa de " +
            Math.max(0, Math.floor((newest.capacity - newest.used) / rate)) +
            " dias até esgotar a cota."
          : "A previsão exige ao menos três dias registrados e crescimento positivo."}
      </p>
      {days.map((d) => (
        <div className="ma-line" key={d.day}>
          {d.day}
          <progress value={d.used} max={d.capacity} />
          {bytes(d.used)}
        </div>
      ))}
    </details>
  );
}

type MusicData = {
 probe?:{at:number;passed:number;total:number}
 stats?:{plays:number;seconds:number}
 folder:string
 report?:{at:number;ok:boolean;incremental?:boolean}
 tracks:{id:string;title:string;artist:string;album:string;bytes:number;ext:string;folder:string;family:number;meta:string}[]
}
function MusicPanel(){
 const [data,set]=useState<MusicData>(),[message,note]=useState(""),[busy,wait]=useState(false),[query,search]=useState("")
 async function loadMusic(task?:object){
  wait(true);note("")
  try{
   if(task)await request("music",task)
   set(await request<MusicData>("music",{action:"admin"}))
  }catch(e){note(e instanceof Error?e.message:"Biblioteca indisponível.")}
  finally{wait(false)}
 }
 useEffect(()=>{void loadMusic()},[])
 const tracks=(data?.tracks||[]).map(t=>({...t,...JSON.parse(t.meta||"{}") as {total?:string}}))
 const artists=new Set(tracks.map(t=>t.artist).filter(Boolean))
 const albums=new Map<string,{n:number;total:number}>(), names=new Map<string,number>()
 for(const t of tracks){
 const name=(t.artist+" "+t.title).trim().toLowerCase()
 names.set(name,(names.get(name)||0)+1)
 if(t.album){const key=t.artist+" · "+t.album;const a=albums.get(key)||{n:0,total:0};a.n++;a.total=Math.max(a.total,Number(t.total)||0);albums.set(key,a)}
 }
 const duplicates=[...names].filter(([,n])=>n>1), incomplete=[...albums].filter(([,a])=>a.total>a.n)
 return <section>
 <div className="ma-line"><h2>Biblioteca musical</h2><div className="ma-row">
 <button disabled={busy} onClick={()=>loadMusic()}>Atualizar dados</button>
 <button className="ma-main" disabled={busy} onClick={()=>loadMusic({action:"sync"})}>Sincronizar músicas</button></div></div>
 <p role="status">{busy?"Consultando o Drive…":message}</p>
 {data?<><div className="ma-metrics">{[["Faixas",tracks.length],["Artistas",artists.size],["Álbuns",albums.size],["Espaço ocupado",bytes(tracks.reduce((n,t)=>n+Number(t.bytes),0))]].map(([k,v])=><div key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
 <div className="ma-line"><p>{data.report?(data.report.ok?"Sincronizado":"Falha na leitura")+" · "+new Date(data.report.at).toLocaleString("pt-BR"):"Aguardando primeira sincronização"}</p><a href={"https://drive.google.com/drive/folders/"+data.folder} target="_blank" rel="noreferrer">Pasta do Google Drive ↗</a></div>
 <div className="ma-metrics">{[["Reproduções registradas",data.stats?.plays??"—"],["Minutos ouvidos",data.stats?Math.round(data.stats.seconds/60):"—"],["Sem duração",tracks.filter(t=>!JSON.parse(t.meta||"{}").duration).length],["Arquivos vazios",tracks.filter(t=>!Number(t.bytes)).length]].map(([k,v])=><div key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
 <p>{Array.from(new Set(tracks.map(t=>t.ext))).map(ext=>ext.toUpperCase()+" · "+tracks.filter(t=>t.ext===ext).length).join("  /  ")}</p>
 {data.probe&&<p>Leitura parcial do Drive · {data.probe.passed}/{data.probe.total} arquivos testados com sucesso em {new Date(data.probe.at).toLocaleString("pt-BR")}</p>}
 <details><summary>Saúde do acervo · {duplicates.length} possíveis duplicatas · {incomplete.length} álbuns incompletos</summary>
 <p>{tracks.filter(t=>!t.artist||!t.album).length} faixas sem artista ou álbum. A contagem de faixas faltantes depende das tags do disco.</p>
 {duplicates.map(([name,n])=><p key={name}>{name} · {n} cópias</p>)}{incomplete.map(([album,a])=><p key={album}>{album} · {a.n}/{a.total}</p>)}</details>
 <p>Perfis infantis e com restrição de idade só acessam faixas liberadas. Para ajustar capas e letras, abra os detalhes da faixa no Symples Music.</p>
 <input type="search" aria-label="Filtrar músicas" placeholder="Artista, álbum ou faixa" value={query} onChange={e=>search(e.target.value)}/>
 {tracks.filter(t=>[t.title,t.artist,t.album].join(" ").toLowerCase().includes(query.toLowerCase())).map(t=><div key={t.id} className="ma-line"><p>{t.title} · {t.artist||"Sem artista"}<br/><small>{t.album} · {t.ext} · {bytes(t.bytes)}</small></p><button disabled={busy} onClick={()=>loadMusic({action:"family",id:t.id,allow:!t.family})}>{t.family?"Retirar da área infantil":"Liberar para crianças"}</button></div>)}</>:<a href={host+"/gestao"} target="_blank" rel="noreferrer">Autorizar o responsável</a>}
 </section>
}

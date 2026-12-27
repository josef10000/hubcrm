import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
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
  storage?: {
    usage: string;
    limit?: string;
    usageInDrive: string;
    usageInDriveTrash: string;
  };
  files: FileRow[];
  devices: { id: string; label: string; expiry: number; owner: number }[];
  profiles: Profile[];
  requests: { id: string; title: string; profile: string; status: string }[];
  folders: { Name: string; FolderId: string }[];
  style: { name?: string; color?: string };
  synced: string;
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
              confirm("Excluir " + p.name + " e seu histórico permanentemente?")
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
          <small>MÍDIA · SYMPLES PLAY</small>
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
        {!d ? (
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
                  {r.status !== "Concluído" && (
                    <button onClick={() => load("done", { id: r.id })}>
                      Concluir
                    </button>
                  )}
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

import DriveCatalog from "./DriveCatalog";
import DirectUpload from "./DirectUpload";
import SeedImport from "./SeedImport";
import { request } from "./mediaSession";
import { symplesIdentity } from "../../../integrations/driveflin/cinema/id.js";
import { media as symplesSites } from "@/shared/mediaOrigins";
import { HubSelect } from "@/shared/components/HubSelect";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
const host = symplesSites.play;
type FileRow = {
  diagnostic?:string;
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
  overview150?:{counts:{kind:string;n:number;bytes:number;missing:number}[];music:{n:number;bytes:number;missing:number};report?:{at:number;ok:boolean}}
  self: string;
  daily?: { day: string; used: number; capacity: number }[];
  quality?: { app:string; build:string; starts:number; startMs:number; stalls:number; waitMs:number; seeks:number; seekMs:number; recovered:number; failures:number; latest:string }[];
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
const sections = [
  ["", "Visão geral", LayoutDashboard],
  ["library", "Symples Play", LibraryBig],
  ["music","Symples Music",Music2],
  ["storage", "Armazenamento", HardDrive],
  ["users", "Perfis e telas", Users],
  ["processing", "Pedidos", ListChecks],
  ["infra", "Conexões", Cloud],
  ["insights", "Personalização", Settings2],
] as const;
type Page150={page:number;count:number}
function usePaging150(kind:"play"|"music"){
 const [page,jump]=useState(1),[size,resize]=useState(kind==="play"?24:25)
 const [text,search]=useState(""),[query,apply]=useState(""),[sort,order]=useState("title"),[filter,choose]=useState("")
 useEffect(()=>{if(text.trim()===query)return;const id=setTimeout(()=>{apply(text.trim());jump(1)},300);return()=>clearTimeout(id)},[text,query])
 const params={action:"page150",kind,page,size,query,filter,sort}
 function controls(data?:Page150){
  const current=data?.page||1,total=data?.count||0,last=Math.max(1,Math.ceil(total/size))
  return <div className="ma-pages">
   <input type="search" value={text} onChange={e=>search(e.target.value)} placeholder={kind==="music"?"Faixa, artista, álbum ou pasta":"Filtrar títulos"} aria-label="Buscar no catálogo"/>
   <HubSelect aria-label="Filtrar catálogo" value={filter} onChange={e=>{choose(e.target.value);jump(1)}}><option value="">Todos</option>{kind==="play"&&<option value="audio">Áudio pendente ou em revisão</option>}<option value="missing">Revisar dados ou capa</option>{kind==="music"&&<><option value="art">Sem capa vinculada</option><option value="credits">Sem artista ou álbum</option><option value="time">Sem duração</option></>}<option value="family">Área infantil</option></HubSelect>
   <HubSelect aria-label="Ordenar" value={sort} onChange={e=>{order(e.target.value);jump(1)}}><option value="title">Título</option>{kind==="music"&&<option value="artist">Artista</option>}<option value="size">Maior tamanho</option></HubSelect>
   <HubSelect aria-label="Itens por página" value={size} onChange={e=>{resize(+e.target.value);jump(1)}}>{[10,24,25,50,100].map(n=><option key={n} value={n}>{n} por página</option>)}</HubSelect>
   <div className="ma-row"><small aria-live="polite">{total?((current-1)*size+1)+"–"+Math.min(total,current*size)+" de "+total:"Nenhum resultado"}</small>
   <button disabled={current<=1} onClick={()=>jump(1)} aria-label="Primeira página">«</button>
   <button disabled={current<=1} onClick={()=>jump(current-1)}>Anterior</button>
   <span>{current} / {last}</span>
   <button disabled={current>=last} onClick={()=>jump(current+1)}>Próxima</button>
   <button disabled={current>=last} onClick={()=>jump(last)} aria-label="Última página">»</button></div>
  </div>
 }
 return {params,controls,key:JSON.stringify(params)}
}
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

    [matches, show] = useState<{ id: string; rows: Match[] }>();
  const pager=usePaging150("play")
  const [catalog,setCatalog]=useState<Page150&{rows:FileRow[]}>()
  const reviewingDrive=useRef(false)
  const trackReview=useCallback((active:boolean)=>{reviewingDrive.current=active},[])
  const revision=useRef(0)
  const [refresh,reload]=useState(0)


  async function load(op = "manage", data?: object) {
    const seq=++revision.current;wait(true);
    note("");
    try {
      if (data) await request(op, data);
      const summary=tab!=="infra"&&tab!=="insights"
      const info=await request<Data>(summary?"manage?summary=1":"manage")
      const page=tab==="library"?await request<Page150&{rows:FileRow[]}>("music",pager.params):undefined
      if(seq!==revision.current)return
      set(info);setCatalog(page)
      show(undefined);
      setArt(undefined);
      select([]);
      note(
        (data ? "Alteração concluída · " : "") +
          "Consulta às " +
          new Date().toLocaleTimeString("pt-BR"),
      );
    } catch (e) {
      if(seq!==revision.current)return
      set(undefined);
      note(e instanceof Error ? e.message : "Conexão indisponível");
    } finally {
      if(seq===revision.current)wait(false);
    }
  }
  useEffect(() => {
    if(tab==="music")return;void load();
    let last = Date.now();
    const focus = (e:Event) => {
      if (reviewingDrive.current) return;
      if (Date.now() - last < 30000 && e.type!=="online") return;
      last = Date.now();
      void load();
    };
    window.addEventListener("focus", focus);
    window.addEventListener("online", focus);
    return () => {revision.current++;window.removeEventListener("focus", focus);window.removeEventListener("online", focus)};
  }, [tab,pager.key]);
  const files = (tab==="library"?catalog?.rows:d?.files) || [],
    video = files.filter((f) => f.kind !== "Series")
  const overview=d?.overview150,counts=overview?.counts||[]
  const movies=counts.find(x=>x.kind==="Movie"),episodes=counts.find(x=>x.kind==="Episode"),series=counts.find(x=>x.kind==="Series")
  const filmBytes=Number(movies?.bytes||0)+Number(episodes?.bytes||0)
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
                  " definitivamente do Play e do Music? Histórico, convites, imagens, listas e sessões vinculadas serão apagados sem recuperação.",
              )
            )
              void load("remove", { id: p.id, name:p.name, permanent:true });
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
          <small>HUB CENTRAL · MÍDIA</small>
          <h1>{sections.find((s) => s[0] === tab)?.[1]}</h1>
        </div>
        <div className="ma-row">
          <Link to="/media/vps">VPS e Hetzner →</Link>
          <button disabled={busy} onClick={() => tab==="music"?reload(n=>n+1):load()}>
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
      <button className="ma-main" onClick={()=>symplesIdentity("admin",data=>request("music",data))}>Convites</button>
      {!tab&&<div className="ma-apps">{[
       {title:"Symples Play",url:host,route:"library",icon:LibraryBig,detail:overview?(movies?.n||0)+" filmes · "+(series?.n||0)+" séries · "+bytes(filmBytes):"Catálogo de filmes e séries"},
       {title:"Symples Music",url:symplesSites.music,route:"music",icon:Music2,detail:overview?overview.music.n+" faixas · "+bytes(overview.music.bytes):"Catálogo musical"}
      ].map(app=><section key={app.route}><app.icon size={26}/><h2>{app.title}</h2><p>{app.detail}</p><div className="ma-row"><button className="ma-main" onClick={()=>go(app.route)}>Gerenciar</button><a href={app.url} target="_blank" rel="noreferrer">Abrir {app.title} ↗</a></div></section>)}</div>}
      <div className="ma-line">
        {tab==="library"&&<a href={host} target="_blank" rel="noreferrer">Abrir Symples Play ↗</a>}
        <span role="status">{busy ? "Consultando serviços…" : msg}</span>
        {tab==="music"?<a href={symplesSites.music} target="_blank" rel="noreferrer">Abrir Symples Music ↗</a>:!d ? (
          <span>Dados do proprietário</span>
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
      {tab==="music"&&<MusicPanel refresh={refresh}/>}
      {d && tab!=="music" && (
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
                {([["Filmes",movies],["Episódios",episodes],["Músicas",overview?.music]] as const).map(([name,item])=><section key={name}><small>{name}</small><strong>{overview?bytes(item?.bytes||0):"—"}</strong>{overview?(item?.n||0)+" arquivos":"Aguardando dados"}</section>)}
              </div>
              {overview&&<section><h2>Sincronização e identificação</h2><p>Música · {overview.report?(overview.report.ok?"Atualizada":"Falha")+" · "+new Date(overview.report.at).toLocaleString("pt-BR"):"Sem registro"}</p>
              <div className="ma-row"><button onClick={()=>go("music")}>{overview.music.missing||0} faixas sem artista ou álbum</button><button onClick={()=>go("infra")}>Histórico e integridade</button></div></section>}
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
                      (movies?.missing||0)+(series?.missing||0)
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
              <section aria-label="Saúde dos aplicativos">
                <h3>Saúde dos aplicativos</h3>
                <p>Últimos 30 dias · primeiras amostras de cada reprodução. Sessões privadas ficam de fora.</p>
                {!d.quality?.length && <p>Aguardando a primeira amostra do Music ou do Play.</p>}
                {d.quality?.map(q => (
                  <details key={q.app+q.build}>
                    <summary>{q.app} · {q.build} · {q.starts ? (q.startMs/q.starts/1000).toLocaleString("pt-BR",{maximumFractionDigits:2})+" s para iniciar" : "sem início registrado"}</summary>
                    <p>{q.starts} inícios · {q.stalls} interrupções · {(q.waitMs/1000).toFixed(1)} s de espera acumulada</p>
                    {q.seeks>0 && <p>{q.seeks} saltos · média de {(q.seekMs/q.seeks/1000).toFixed(2)} s para retomar</p>}
                    <p>{q.recovered} tentativas de recuperação · {q.failures} falhas registradas</p>
                  </details>
                ))}
              </section>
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
                      <button onClick={() => confirm("Excluir o aparelho #"+o.id.slice(-6).toUpperCase()+" e encerrar seu acesso ao Play e ao Music?") && load("revoke", { id: o.id })}>
                        Excluir aparelho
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
                  onChange={(e) => {
                    localStorage.setItem(
                      "symples-city-posters",
                      e.target.checked ? "on" : "off",
                    );
                    window.dispatchEvent(new Event("city-art-changed"));
                  }}
                />{" "}
                Mostrar cartazes do Play e capas do Music nos estúdios e na Hub City neste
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
              <DirectUpload folders={d.folders} sync={()=>load("sync",{})}/>
              <SeedImport />
              <DriveCatalog onReview={trackReview} kind="play" revision={d} refresh={()=>load()}/>
              <details><summary>Administração avançada · TMDB, áudio e acesso infantil</summary>{pager.controls(catalog)}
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
                      {f.kind!=="Series"&&<small> · {f.diagnostic?JSON.parse(f.diagnostic).codec.replace("unknown","Revisar áudio"):"Análise pendente"}</small>}
                    </summary>
                    {f.kind!=="Series"&&<section><h4>Saúde do acervo</h4>
                      {f.diagnostic&&<Diagnostics1100 data={f.diagnostic}/>}
                      <button disabled={busy} onClick={()=>load("music",{action:"rescan1100",id:f.id})}>Reanalisar na próxima sincronização</button>
                    </section>}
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
            </details></section>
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

type MusicData = Page150 & {
 totals:{n:number;artists:number;albums:number;bytes:number;noart?:number;credits?:number}
 probe?:{at:number;passed:number;total:number}
 stats?:{plays:number;seconds:number}
 folder:string
 report?:{at:number;ok:boolean;incremental?:boolean}
 tracks:{id:string;title:string;artist:string;album:string;bytes:number;ext:string;folder:string;family:number;meta:string}[]
}
type LyricsReport151={counts:{status:string;n:number;hits:number}[];review:{id:string;title:string;artist:string}[]}
function LyricsPanel151({refresh}:{refresh:number}){
 const [data,set]=useState<LyricsReport151>(),[failure,fail]=useState(false)
 useEffect(()=>{
  let active=true
  request<LyricsReport151>("music",{action:"report151"}).then(d=>{if(active){set(d);fail(false)}}).catch(()=>{if(active)fail(true)})
  return ()=>{active=false}
 },[refresh])
 if(failure)return <p role="alert">Não foi possível consultar as letras. Use Atualizar dados.</p>
 if(!data)return <p>Consultando letras…</p>
 const n=(...keys:string[])=>data.counts.reduce((v,r)=>keys.includes(r.status)?v+r.n:v,0)
 return <details className="lyrics151"><summary>Letras · {n("synced")} sincronizadas · {n("plain")} em texto</summary>
 <div className="ma-metrics">{[["Instrumentais",n("instrumental")],["Pendentes",n("pending","incomplete")],["Sem resultado",n("missing")],["Para revisar",n("review")],["Acertos de cache",data.counts.reduce((v,r)=>v+Number(r.hits),0)]].map(([k,v])=><div key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
 <p>LRCLIB · Novas tentativas em 30 dias para letras simples ou ausentes. Letras importadas têm prioridade.</p>
 {data.review.length>0&&<><h3>Confira a gravação · até 20 faixas</h3>{data.review.map(t=><p key={t.id}>{t.title} · {t.artist}</p>)}</>}
 </details>
}
function MusicAudit6000(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("")
 const [result,setResult]=useState<{total:number;duplicates:string[];missing:string[];invalid:number}>()
 const cancel=useRef(0)
 useEffect(()=>()=>{cancel.current++},[])
 async function run(){
  const seq=++cancel.current;setBusy(true);setResult(undefined);setMessage("Lendo catálogo…")
  const ids=new Set<string>(),keys=new Map<string,number>(),missing:string[]=[]
  let total=-1,invalid=0
  try{
   for(let page=1;page<=1000;page++){
    const data=await request<MusicData>("music",{action:"page150",kind:"music",page,size:50,query:"",filter:"",sort:"title"})
    if(cancel.current!==seq)return
    if(total<0)total=Number(data.count)
    if(total!==Number(data.count)||data.page!==page)break
    for(const t of data.tracks){
     if(ids.has(t.id))continue
     ids.add(t.id)
     const key=[t.artist,t.title].map(x=>(x||"").trim().toLowerCase()).join(" · ")
     if(t.title&&t.artist)keys.set(key,(keys.get(key)||0)+1)
     if(!t.artist||!t.album||!t.title)missing.push(t.title||"Sem título")
     try{JSON.parse(t.meta||"{}")}catch{invalid++}
    }
    setMessage(ids.size+" de "+total+" faixas")
    if(ids.size===total){
     setResult({total,missing,invalid,duplicates:[...keys].filter(([,n])=>n>1).map(([key,n])=>key+" × "+n)})
     return
    }
    if(!data.tracks.length)break
   }
   setMessage("Leitura incompleta. Atualize e tente novamente.")
  }catch{if(cancel.current===seq)setMessage("Falha na leitura. Tente novamente.")}
  finally{if(cancel.current===seq)setBusy(false)}
 }
 return <div className="ma-row">
  <button onClick={()=>{if(busy){cancel.current++;setMessage("Cancelado");setBusy(false)}else void run()}}>{busy?"Cancelar revisão":"Revisar catálogo inteiro"}</button>
  <span role="status">{message}</span>
  {result&&<><span>{result.duplicates.length} possíveis duplicatas · {result.missing.length} fichas incompletas · {result.invalid} erros de metadados</span>
  <button onClick={()=>{
   const a=document.createElement("a")
   a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}))
   a.download="symples-music-revisao.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }}>Exportar relatório</button></>}
 </div>
}

function MusicPanel({refresh}:{refresh:number}){
 const [version,bump]=useState(0)
 const pager=usePaging150("music"),revision=useRef(0)
 const [selected,select]=useState<string[]>([])
 const [data,set]=useState<MusicData>(),[message,note]=useState(""),[busy,wait]=useState(false)
 async function loadMusic(task?:object){
  const seq=++revision.current;wait(true);note("")
  try{
   if(task)await request("music",task)
   if(task||data)bump(v=>v+1)
   const response=await request<MusicData>("music",pager.params)
   if(revision.current===seq){set(response);select([])}
  }catch(e){if(revision.current===seq)note(e instanceof Error?e.message:"Biblioteca indisponível.")}
  finally{if(revision.current===seq)wait(false)}
 }
 useEffect(()=>{
  const reloadMusic=()=>void loadMusic()
  reloadMusic()
  window.addEventListener("online",reloadMusic)
  return()=>{revision.current++;window.removeEventListener("online",reloadMusic)}
 },[pager.key,refresh])
 const tracks=(data?.tracks||[]).map(t=>{
  try{return {...t,...JSON.parse(t.meta||"{}") as {total?:string}}}catch{return {...t,total:undefined}}
 })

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
 <LyricsPanel151 refresh={version+refresh}/>
 {data?<><DirectUpload music={data.folder} sync={()=>loadMusic({action:"sync"})}/><div className="ma-metrics">{[["Faixas",data.totals.n],["Artistas",data.totals.artists],["Álbuns",data.totals.albums],["Espaço ocupado",bytes(data.totals.bytes)]].map(([k,v])=><div key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
 <MusicAudit6000 key={version}/>
 {data.totals.noart!=null&&<p className="ma-muted">Sem capa vinculada · {data.totals.noart}　 Sem artista ou álbum · {data.totals.credits ?? 0}</p>}
 <div className="ma-line"><p>{data.report?(data.report.ok?"Sincronizado":"Falha na leitura")+" · "+new Date(data.report.at).toLocaleString("pt-BR"):"Aguardando primeira sincronização"}</p><a href={"https://drive.google.com/drive/folders/"+data.folder} target="_blank" rel="noreferrer">Pasta do Google Drive ↗</a></div>
 <div className="ma-metrics">{[["Reproduções registradas",data.stats?.plays??"—"],["Minutos ouvidos",data.stats?Math.round(data.stats.seconds/60):"—"],["Sem duração nesta página",tracks.filter(t=>!JSON.parse(t.meta||"{}").duration).length],["Vazios nesta página",tracks.filter(t=>!Number(t.bytes)).length]].map(([k,v])=><div key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>
 <p>{Array.from(new Set(tracks.map(t=>t.ext))).map(ext=>ext.toUpperCase()+" · "+tracks.filter(t=>t.ext===ext).length).join("  /  ")}</p>
 {data.probe&&<p>Leitura parcial do Drive · {data.probe.passed}/{data.probe.total} arquivos testados com sucesso em {new Date(data.probe.at).toLocaleString("pt-BR")}</p>}
 <details><summary>Amostra desta página · {duplicates.length} possíveis duplicatas · {incomplete.length} álbuns com mais faixas que as exibidas</summary>
 <p>{tracks.filter(t=>!t.artist||!t.album).length} faixas sem artista ou álbum. A contagem de faixas faltantes depende das tags do disco.</p>
 {duplicates.map(([name,n])=><p key={name}>{name} · {n} cópias</p>)}{incomplete.map(([album,a])=><p key={album}>{album} · {a.n}/{a.total}</p>)}</details>
 <p>Perfis infantis e com restrição de idade só acessam faixas liberadas. Para ajustar capas e letras, abra os detalhes da faixa no Symples Music.</p>
 </>:null}
 {data&&<DriveCatalog kind="music" revision={data} refresh={()=>loadMusic()}/>}
 <details><summary>Administração avançada · letras e acesso infantil</summary>{pager.controls(data)}
 {selected.length>0&&<div className="ma-row">{selected.length} selecionadas{[true,false].map(allow=><button key={String(allow)} disabled={busy} onClick={()=>{if(confirm("Atualizar o acesso infantil de "+selected.length+" faixas?"))void loadMusic({action:"batch150",ids:selected,allow})}}>{allow?"Liberar":"Restringir"}</button>)}</div>}
 {data?<>{tracks.map(t=><div key={t.id} className="ma-line"><input type="checkbox" aria-label={"Selecionar "+t.title} checked={selected.includes(t.id)} disabled={busy||selected.length>=50&&!selected.includes(t.id)} onChange={e=>select(e.target.checked?[...selected,t.id]:selected.filter(id=>id!==t.id))}/><p>{t.title} · {t.artist||"Sem artista"}<br/><small>{t.album} · {t.ext} · {bytes(t.bytes)}</small></p><label className="import151">Importar letra<input disabled={busy} aria-label={"Importar letra de "+t.title} type="file" accept=".lrc,.txt" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value="";if(!file)return
 if(file.size>96000)return note("Arquivo muito grande.")
 const words=await file.text()
 if(!words.trim()||words.length>24000)return note("Use de 1 a 24 mil caracteres.")
 if(confirm("Substituir a letra de "+t.title+" por esta letra própria ou autorizada?"))void loadMusic({action:"import151",id:t.id,words})
 }}/></label><button disabled={busy} onClick={()=>loadMusic({action:"family",id:t.id,allow:!t.family})}>{t.family?"Retirar da área infantil":"Liberar para crianças"}</button></div>)}</>:<a href={host+"/gestao"} target="_blank" rel="noreferrer">Autorizar o responsável</a>}
 </details></section>
}

function Diagnostics1100({data}:{data:string}){
 const d=JSON.parse(data)
 return <><p>{d.failed?"Falha de leitura":/unknown|dts|truehd/i.test(d.codec)?"Verificar compatibilidade":"Cabeçalho identificado"} · {d.video||"Vídeo desconhecido"} · {d.codec}</p>
 {d.tracks?.map((t:{codec:string,lang?:string,channels?:number,width?:number,height?:number,fps?:number},i:number)=><p key={i}>{[t.codec,t.lang,t.channels&&t.channels+" canais",t.width&&t.width+" × "+t.height,t.fps&&t.fps+" fps"].filter(Boolean).join(" · ")}</p>)}
 <small>{new Date(d.at).toLocaleString("pt-BR")}</small></>
}

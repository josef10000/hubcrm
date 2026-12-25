import { SearchCoverage } from "./GrowthEconomics";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  ArrowUpRight,
  Activity,
  BarChart3,
  GitFork,
  Link2,
  RefreshCw,
  Users,
  Layers,
  Send,
} from "lucide-react";
import { useAuth, usePermissions } from "@auth";
import type { GrowthOverview } from "@/shared/growth/contracts";
import { channelNames } from "@/shared/growth/contracts";
import { growthRequest } from "@/shared/growth/growthApi";
import { GrowthComparison } from "./GrowthComparison";
import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";
import {
  number,
  selectGrowth,
  orderPartner,
  orderCampaign,
  source,
} from "./growthModel";
import { GrowthSummary } from "./GrowthSummary";
import { GrowthExplorer } from "./GrowthExplorer";
import { GrowthChannels } from "./GrowthChannels";
import { GrowthJourney } from "./GrowthJourney";
import { GrowthConnections } from "./GrowthConnections";
import { GrowthPublishing } from "./GrowthPublishing";
import "./growth.css";
import { HubSelect } from "@/shared/components/HubSelect";
const dateKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
const initialFrom = () => {
  const date = new Date();
  date.setDate(date.getDate() - 29);
  return dateKey(date);
};
const tabs = [
  ["overview", "Visão geral", BarChart3],
  ["funnel", "Funil", GitFork],
  ["journeys", "Jornadas", Users],
  ["channels", "Canais", Layers],
  ["publishing", "Publicações", Send],
  ["connections", "Conexões", Link2],
] as const;
type View = (typeof tabs)[number][0];
export default function GrowthView() {
  const privateMode = useHubPrivacy();
  const { userProfile } = useAuth(),
    { hasPermission } = usePermissions(),
    [params, setParams] = useSearchParams();
  const orgId = userProfile?.orgId || "",
    allowed = hasPermission("MANAGE_SETTINGS");
  const [view, setView] = useState<View>(
      () => tabs.find(([id]) => id === params.get("view"))?.[0] ?? "overview",
    ),
    [from, setFrom] = useState(initialFrom),
    [to, setTo] = useState(() => dateKey(new Date())),
    [snapshot, setSnapshot] = useState<{
      orgId: string;
      data: GrowthOverview;
    } | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [revision, setRevision] = useState(0);
  const [niche, setNiche] = useState(params.get("niche") || ""),
    [channel, setChannel] = useState(""),
    [publication, setPublication] = useState(""),
    [partner, setPartner] = useState(""),
    [campaign, setCampaign] = useState(""),
    [profile, setProfile] = useState(""),
    [showFunnel, setShowFunnel] = useState(true),
    [visitor, setVisitor] = useState("");
  const data =
    snapshot?.orgId === orgId &&
    snapshot.data.from === from &&
    snapshot.data.to === to
      ? snapshot.data
      : null;
  const [editingForm, setEditingForm] = useState(false);
  const product = params.get("product") || "";
  useEffect(() => {
    setError("");
    if (!orgId || !allowed || privateMode) return;
    const abort = new AbortController();
    setLoading(true);
    void growthRequest<GrowthOverview>(
      orgId,
      "overview",
      undefined,
      { from, to },
      abort.signal,
    )
      .then((data) => {
        if (!abort.signal.aborted) setSnapshot({ orgId, data });
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [orgId, allowed, privateMode, from, to, revision]);
  const filters = useMemo(
    () => ({
      product,
      niche,
      channel,
      profile,
      publication,
      partner,
      campaign,
    }),
    [product, niche, channel, profile, publication, partner, campaign],
  );
  const options = useMemo(
    () => ({
      campaigns: [
        ...new Set(data?.orders.map(orderCampaign).filter(Boolean)),
      ].sort(),
      partners: [
        ...new Set(data?.orders.map(orderPartner).filter(Boolean)),
      ].sort(),
      publications: [
        ...new Set(
          [
            ...(data?.publications.map((p) => p.id) || []),
            ...(data?.daily.map((d) => d.publicationId) || []),
            ...(data?.observations?.map((o) => o.publicationId) || []),
          ].filter(Boolean),
        ),
      ],
      names: new Map(data?.publications.map((p) => [p.id, p.creative])),
    }),
    [data],
  );

  const result = useMemo(
    () => (data ? selectGrowth(data, filters) : null),
    [data, filters],
  );
  useEffect(() => setVisitor(""), [filters, from, to]);
  async function saveNiche(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await growthRequest(orgId, "save-product", {
        productId: product,
        niche: String(form.get("niche") || ""),
      });
      refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível salvar o nicho.",
      );
    }
  }
  const refresh = () => setRevision((value) => value + 1);
  function changeProduct(value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set("product", value);
      else next.delete("product");
      return next;
    });
  }
  if (!allowed)
    return (
      <main className="growth-page">
        <p>Acesso restrito à gestão da operação.</p>
      </main>
    );
  if (privateMode)
    return (
      <main className="growth-page">
        <h1>Inteligência de crescimento</h1>
        <p role="status">
          Modo privacidade ativo. Indicadores, jornadas e exportação estão
          ocultos.
        </p>
      </main>
    );
  const selectedProduct = data?.products.find((p) => p.id === product);
  return (
    <main
      className="growth-page"
      data-dock-suppress={editingForm ? "true" : undefined}
      onFocusCapture={(event) =>
        setEditingForm(Boolean((event.target as HTMLElement).closest("form")))
      }
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setEditingForm(false);
      }}
    >
      <header className="growth-header">
        <div>
          <Link className="growth-back" to="/">
            Hub Central <span>/</span> Operação
          </Link>
          <span className="growth-eyebrow">INTELIGÊNCIA DE CRESCIMENTO</span>
          <h1>
            {niche || selectedProduct?.name || "Da descoberta à venda"}
            <span className="growth-title-dot" />
          </h1>
          <p>
            {selectedProduct ? selectedProduct.name + " · " : ""}Cada conteúdo,
            cada retorno, cada conversão.
          </p>
        </div>
        <button className="growth-refresh" disabled={loading} onClick={refresh}>
          <RefreshCw size={15} className={loading ? "is-spinning" : ""} />
          Atualizar
        </button>
      </header>
      <section className="growth-filters" aria-label="Filtros de crescimento">
        <label>
          Nicho
          <HubSelect
            aria-label="Nicho"
            value={niche}
            onChange={(e) => {
              setNiche(e.target.value);
              changeProduct("");
            }}
          >
            <option value="">Todos os nichos</option>
            {[
              ...new Set(
                data?.products.map((p) => p.niche).filter(Boolean) || [],
              ),
            ]
              .sort()
              .map((n) => (
                <option key={n}>{n}</option>
              ))}
          </HubSelect>
        </label>
        <label>
          Produto
          <HubSelect
            aria-label="Produto"
            value={product}
            onChange={(e) => changeProduct(e.target.value)}
          >
            <option value="">Todos os produtos</option>
            {data?.products
              .filter((p) => !niche || p.niche === niche)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </HubSelect>
        </label>
        <label>
          Canal
          <HubSelect
            aria-label="Canal"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
          >
            <option value="">Todos os canais</option>
            {[
              ...new Set([
                ...Object.keys(channelNames),
                ...(data?.daily.map((d) => source(d.source)) || []),
                ...(data?.observations?.map((o) => source(o.channel)) || []),
                ...(data?.orders.map((o) =>
                  source(o.attribution?.utmSource || ""),
                ) || []),
              ]),
            ].map((c) => (
              <option key={c} value={c}>
                {Object.hasOwn(channelNames, c)
                  ? channelNames[c as keyof typeof channelNames]
                  : c === "unknown"
                    ? "Origem desconhecida"
                    : c}
              </option>
            ))}
          </HubSelect>
        </label>
        <label>
          Perfil
          <HubSelect
            aria-label="Perfil"
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
          >
            <option value="">Todos os perfis</option>
            {[
              ...new Set(
                data?.publications.map((p) => p.profile).filter(Boolean) || [],
              ),
            ].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </HubSelect>
        </label>
        <label>
          De
          <input
            aria-label="Data inicial"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Até
          <input
            aria-label="Data final"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </section>
      <details className="mb-4 text-sm">
        <summary className="cursor-pointer text-primary-400">
          Publicação, campanha e parceiro ·{" "}
          {[campaign, publication, partner].filter(Boolean).length} filtros
          adicionais
        </summary>
        <div className="my-3 grid gap-3 sm:grid-cols-3">
          <label className="grid min-w-0 gap-2">
            Publicação ou Pin
            <HubSelect
              value={publication}
              onChange={(e) => setPublication(e.target.value)}
            >
              <option value="">Todas as publicações</option>
              {[...new Set([...options.publications, publication])]
                .filter(Boolean)
                .map((id) => (
                  <option key={id} value={id}>
                    {options.names.get(id) || "Conteúdo"} · {id}
                  </option>
                ))}
            </HubSelect>
          </label>
          <label className="grid min-w-0 gap-2">
            Campanha no pagamento
            <HubSelect
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
            >
              <option value="">Todas as campanhas</option>
              {[...new Set([...options.campaigns, campaign])]
                .filter(Boolean)
                .map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
            </HubSelect>
          </label>
          <label className="grid min-w-0 gap-2">
            Parceiro no pagamento
            <HubSelect
              value={partner}
              onChange={(e) => setPartner(e.target.value)}
            >
              <option value="">Todos os parceiros</option>
              {[...new Set([...options.partners, partner])]
                .filter(Boolean)
                .map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
            </HubSelect>
          </label>
        </div>
        <button
          className="text-primary-400"
          onClick={() => {
            setPublication("");
            setPartner("");
            setCampaign("");
          }}
        >
          Limpar filtros adicionais
        </button>
      </details>
      {result?.orderOnly && (
        <p role="status" className="mb-3 text-sm text-text-muted">
          Campanha ou parceiro selecionado. Apenas os pedidos têm esses
          identificadores. Tráfego, jornadas e conversão ficam indisponíveis
          neste recorte.
        </p>
      )}
      <nav className="growth-tabs" aria-label="Visualizações de crescimento">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            aria-current={view === key ? "page" : undefined}
            onClick={() => {
              setView(key);
              setVisitor("");
            }}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
        <Link to="/operation-desk?view=distribution">
          Distribuição existente <ArrowUpRight size={14} />
        </Link>
      </nav>
      {error && (
        <div role="alert" className="growth-error">
          <strong>Não foi possível carregar os dados.</strong>
          <p>{error}</p>
          <button onClick={refresh}>Tentar novamente</button>
        </div>
      )}
      {loading && (
        <div className="growth-loading" role="status">
          <Activity />
          Carregando os sinais da operação…
        </div>
      )}
      {data && result && (
        <>
          {selectedProduct && (
            <details className="growth-product-settings">
              <summary>Organizar {selectedProduct.name} por nicho</summary>
              <form onSubmit={(e) => void saveNiche(e)}>
                <label>
                  Nicho
                  <input
                    name="niche"
                    defaultValue={selectedProduct.niche}
                    maxLength={120}
                  />
                </label>
                <button>Salvar nicho</button>
              </form>
            </details>
          )}
          {data.partial && (
            <p className="growth-error" role="status">
              Este período excedeu a capacidade de leitura do relatório. Os
              totais são parciais. Reduza o intervalo antes de usar os
              resultados para decidir.
            </p>
          )}
          {(view === "overview" || view === "funnel") && (
            <>
              <GrowthSummary
                data={data}
                result={result}
                view={view}
                onConnections={() => setView("connections")}
                onDay={(day) => {
                  setFrom(day);
                  setTo(day);
                }}
              />
              {view === "overview" && (
                <GrowthComparison
                  key={JSON.stringify([orgId, from, to, revision])}
                  orgId={orgId}
                  data={data}
                  result={result}
                  filters={filters}
                />
              )}
              {view === "overview" && (
                <SearchCoverage key={orgId} from={data.from} to={data.to} />
              )}
              {view === "overview" && (
                <label className="growth-check growth-funnel-toggle">
                  <input
                    type="checkbox"
                    checked={showFunnel}
                    onChange={(e) => setShowFunnel(e.target.checked)}
                  />
                  Mostrar funil de conversão
                </label>
              )}
              {(view === "funnel" || showFunnel) && (
                <GrowthExplorer
                  key={JSON.stringify([filters, from, to])}
                  orgId={orgId}
                  result={result}
                />
              )}
            </>
          )}
          {view === "journeys" &&
            !result.orderOnly &&
            (visitor ? (
              <GrowthJourney
                orgId={orgId}
                visitorKey={visitor}
                onClose={() => setVisitor("")}
              />
            ) : (
              <section className="growth-panel">
                <header className="growth-panel-heading">
                  <div>
                    <span className="growth-eyebrow">
                      PESSOAS, RETORNOS E DECISÕES
                    </span>
                    <h2>Jornadas registradas</h2>
                  </div>
                  <Users />
                </header>
                {result.sessions.length === 0 ? (
                  <div className="growth-empty">
                    <Users />
                    <h3>O próximo contato começa aqui</h3>
                    <p>
                      Após instalar o rastreador com consentimento, cada sessão
                      poderá ser explorada nesta visão.
                    </p>
                  </div>
                ) : (
                  <div className="growth-journey-list">
                    {result.sessions.slice(0, 100).map((session) => (
                      <button
                        key={session.id}
                        className="growth-record"
                        onClick={() => setVisitor(session.visitorKey)}
                      >
                        <strong>
                          Visitante {session.visitorKey.slice(0, 8)}
                        </strong>
                        <span>{session.source}</span>
                        <small>
                          {data.products.find((p) => p.id === session.productId)
                            ?.name || "Produto não associado"}{" "}
                          · {new Date(session.lastAt).toLocaleString("pt-BR")}
                        </small>
                        <ArrowUpRight size={14} />
                      </button>
                    ))}
                  </div>
                )}
                <p className="growth-footnote">
                  Até mil sessões diárias recentes são carregadas por período.
                  Cada linha abre os contatos do visitante em todos os produtos
                  daquele site.
                </p>
              </section>
            ))}
          {(view === "channels" || view === "overview") && (
            <GrowthChannels
              data={data}
              result={result}
              setChannel={setChannel}
            />
          )}
          {view === "connections" && (
            <GrowthConnections orgId={orgId} data={data} refresh={refresh} />
          )}
          {view === "publishing" && (
            <GrowthPublishing orgId={orgId} data={data} refresh={refresh} />
          )}
        </>
      )}
    </main>
  );
}

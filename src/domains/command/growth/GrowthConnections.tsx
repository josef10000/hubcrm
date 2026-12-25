import { useState, type FormEvent } from "react";
import { Link2, Plus, ShieldCheck, Code2, ExternalLink } from "lucide-react";
import {
  channels,
  channelNames,
  type GrowthOverview,
  type ChannelConnection,
} from "@/shared/growth/contracts";
import { growthRequest } from "@/shared/growth/growthApi";
import { HubSelect } from '@/shared/components/HubSelect';
export function GrowthConnections({
  orgId,
  data,
  refresh,
}: {
  orgId: string;
  data: GrowthOverview;
  refresh: () => void;
}) {
  const [channel, setChannel] =
      useState<(typeof channels)[number]>("instagram"),
    [editing, setEditing] = useState<ChannelConnection | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [siteSnippet, setSiteSnippet] = useState("");
  function showSnippet(id: string, productId: string) {
    const options = {
      siteId: id,
      endpoint:
        location.origin + "/api/public_checkout?action=track&siteId=" + id,
      productId,
      consent: true,
    };
    setSiteSnippet(
      '<script src="' +
        location.origin +
        '/assets/hub-journey.js"></script>\n<script>\n// Chame esta função no callback de consentimento para analytics.\nfunction iniciarJornadaAposConsentimento() {\n  HubJourney.init(' +
        JSON.stringify(options, null, 2) +
        ");\n}\n// Ao revogar o consentimento, chame HubJourney.revoke().\n</script>",
    );
  }
  async function save(event: FormEvent<HTMLFormElement>, op: string) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget,
      fields = new FormData(form);
    setError("");
    setBusy(true);
    try {
      const input =
        op === "save-connection"
          ? {
              id: editing?.id || "",
              channel,
              name: String(fields.get("name")),
              accountId: String(fields.get("accountId")),
              businessId: String(fields.get("businessId") || ""),
              appId: String(fields.get("appId") || ""),
              mode: String(fields.get("mode")),
              enabled: fields.get("enabled") === "on",
              ...(fields.get("secret")
                ? { secret: String(fields.get("secret")) }
                : {}),
            }
          : {
              id: "",
              name: String(fields.get("name")),
              origin: String(fields.get("origin")),
              productIds: fields.getAll("productIds").map(String),
              enabled: true,
              dailyLimit: Number(fields.get("dailyLimit")),
            };
      const result = await growthRequest<{ id: string }>(orgId, op, input);
      if (op === "save-site")
        showSnippet(
          result.id,
          (input as { productIds: string[] }).productIds[0],
        );
      else {
        setEditing(null);
        form.reset();
      }
      refresh();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="growth-connections">
      <section className="growth-panel">
        <header className="growth-panel-heading">
          <div>
            <span className="growth-eyebrow">CONTAS E DISTRIBUIÇÃO</span>
            <h2>Conecte cada ponto da operação</h2>
          </div>
          <Link2 />
        </header>
        <div className="growth-platforms">
          {channels.map((id) => (
            <button
              key={id}
              aria-pressed={channel === id}
              className={channel === id ? "is-selected" : ""}
              onClick={() => {
                setChannel(id);
                setEditing(null);
                setError("");
              }}
            >
              <span className={"growth-platform-mark platform-" + id}>
                {channelNames[id].slice(0, 1)}
              </span>
              <strong>{channelNames[id]}</strong>
              <small>
                {data.connections.filter((c) => c.channel === id).length} contas
                configuradas
              </small>
            </button>
          ))}
        </div>
        <div className="growth-connection-layout">
          <div>
            <h3>Contas de {channelNames[channel]}</h3>
            {!data.connections.some((c) => c.channel === channel) && (
              <p className="growth-muted">
                Adicione a primeira conta deste canal.
              </p>
            )}
            {data.connections
              .filter((c) => c.channel === channel)
              .map((c) => (
                <button
                  key={c.id}
                  className="growth-account"
                  onClick={() => setEditing(c)}
                >
                  <strong>{c.name}</strong>
                  <span className={"growth-status status-" + c.status}>
                    {c.shield && c.shield.phase !== "normal" ? "Suspensa · Hub Shield" : c.status === "verified"
                      ? "Verificada"
                      : c.status === "disabled"
                        ? "Desativada"
                        : c.status === "error"
                          ? "Verificação falhou"
                          : "Aguardando verificação"}
                  </span>
                  <small>
                    {c.mode === "paid" ? "Mídia paga" : "Publicação orgânica"} ·{" "}
                    {c.accountId}
                  </small>
                </button>
              ))}
            <button
              className="growth-text-button"
              onClick={() => setEditing(null)}
            >
              <Plus size={15} />
              Nova conta
            </button>
          </div>
          <form
            key={channel + editing?.id}
            onSubmit={(e) => void save(e, "save-connection")}
            className="growth-form"
          >
            <h3>{editing ? "Editar conta" : "Preparar conexão"}</h3>
            <label>
              Nome da conta
              <input
                name="name"
                defaultValue={editing?.name}
                required
                maxLength={120}
              />
            </label>
            <label>
              Tipo
              <HubSelect
                name="mode"
                defaultValue={
                  editing?.mode ||
                  (channel === "google_ads" ? "paid" : "organic")
                }
              >
                <option value="organic">Conteúdo orgânico</option>
                <option value="paid">Anúncio pago</option>
              </HubSelect>
            </label>
            <label>
              Identificador da conta / página
              <input
                name="accountId"
                required
                defaultValue={editing?.accountId}
              />
            </label>
            <label>
              Business Manager / conta gerenciadora
              <input name="businessId" defaultValue={editing?.businessId} />
            </label>
            <label>
              Aplicativo / cliente OAuth
              <input name="appId" defaultValue={editing?.appId} />
            </label>
            <label>
              Credencial do canal
              <input
                type="password"
                name="secret"
                autoComplete="new-password"
                disabled={!data.secretsReady}
                placeholder={
                  editing?.credentialConfigured
                    ? "Credencial já protegida. Preencha para substituir."
                    : "Token ou configuração JSON para o worker"
                }
              />
            </label>
            <label className="growth-check">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={editing?.enabled ?? true}
              />
              Habilitar configuração
            </label>
            <button disabled={busy}>Salvar conexão</button>
            <p className="growth-footnote">
              <ShieldCheck size={13} /> Credenciais são protegidas no servidor e
              entregues somente ao gateway autenticado.{" "}
              {data.secretsReady
                ? ""
                : "O servidor ainda precisa da chave de criptografia."}
            </p>
          </form>
        </div>
        <p className="growth-footnote">
          A conta será verificada pelo adaptador da VPS. Publicação orgânica e
          anúncios pagos usam permissões e operações distintas. TikTok, Kwai e
          outros canais podem exigir aprovação do aplicativo ou acesso de
          parceiro. Google Ads prepara campanhas pagas; YouTube é uma conexão
          separada para vídeos.
        </p>
      </section>
      {error && (
        <p className="growth-error" role="alert">
          {error}
        </p>
      )}
      <section className="growth-panel">
        <header className="growth-panel-heading">
          <div>
            <span className="growth-eyebrow">PRIMEIROS CONTATOS</span>
            <h2>Sites e coleta de jornada</h2>
          </div>
          <Code2 />
        </header>
        {data.trackingBudget && (
          <p className="growth-footnote">
            {data.trackingBudget.backend === "d1" ? "Cloudflare D1" : "Firestore"}{" "}·{" "}
            {data.trackingBudget.dailyLimit.toLocaleString("pt-BR")} eventos por dia compartilhados entre os sites.
            {data.trackingBudget.backend === "firestore" && data.trackingBudget.cutover
              ? ` D1 programado para ${new Date(data.trackingBudget.cutover + "T12:00:00-03:00").toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`
              : ""}
          </p>
        )}
        <div className="growth-connection-layout">
          <div>
            {data.sites.length === 0 && (
              <p className="growth-muted">
                Cadastre seu blog ou página para começar a receber visitas.
              </p>
            )}
            {data.sites.map((site) => (
              <article className="growth-account" key={site.id}>
                <strong>{site.name}</strong>
                <button
                  type="button"
                  onClick={() => showSnippet(site.id, site.productIds[0])}
                >
                  Código de instalação
                </button>
                <a href={site.origin} target="_blank" rel="noreferrer">
                  {site.origin}
                  <ExternalLink size={12} />
                </a>
                <small>
                  {site.enabled ? "Coleta habilitada" : "Coleta pausada"} ·
                  limite do site de {(site.dailyLimit ?? 10000).toLocaleString("pt-BR")}{" "}
                  eventos/dia
                </small>
                <button
                  onClick={() =>
                    void growthRequest(orgId, "save-site", {
                      ...site,
                      enabled: !site.enabled,
                    })
                      .then(refresh)
                      .catch((e) => setError(e.message))
                  }
                >
                  {site.enabled ? "Pausar coleta" : "Habilitar coleta"}
                </button>
              </article>
            ))}
          </div>
          <form
            className="growth-form"
            onSubmit={(e) => void save(e, "save-site")}
          >
            <label>
              Nome do site
              <input name="name" required maxLength={120} />
            </label>
            <label>
              Origem HTTPS
              <input
                name="origin"
                type="url"
                placeholder="https://blog.suaempresa.com"
                required
              />
            </label>
            <label>
              Produtos acompanhados
              <HubSelect
                name="productIds"
                aria-label="Produtos acompanhados"
                multiple
                required
                size={Math.min(5, Math.max(2, data.products.length))}
              >
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </HubSelect>
            </label>
            <label>
              Limite diário de eventos
              <input
                type="number"
                name="dailyLimit"
                min="100"
                max="100000"
                defaultValue="10000"
                required
              />
            </label>
            <button disabled={busy || !data.products.length}>
              Cadastrar site
            </button>
          </form>
        </div>
        {siteSnippet && (
          <div className="growth-snippet">
            <h3>Instalação no site</h3>
            <textarea
              aria-label="Código do rastreador"
              readOnly
              value={siteSnippet}
            />
            <button
              onClick={() => void navigator.clipboard.writeText(siteSnippet)}
            >
              Copiar código
            </button>
            <p className="growth-footnote">
              Acione a inicialização pelo seu gerenciador de consentimento. O
              produto indicado deve corresponder à página. Em formulários, envie
              lead_created após a confirmação do cadastro. Para SPA, envie
              page_view nas mudanças de página. A identidade pode ser associada
              pelo gateway após um cadastro confirmado.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

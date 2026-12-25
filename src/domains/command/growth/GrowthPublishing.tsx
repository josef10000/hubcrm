import { useState, type FormEvent } from "react";
import { CalendarClock, Send } from "lucide-react";
import type { GrowthOverview } from "@/shared/growth/contracts";
import { channelNames } from "@/shared/growth/contracts";
import { growthRequest } from "@/shared/growth/growthApi";
import { HubSelect } from '@/shared/components/HubSelect';
export function GrowthPublishing({
  orgId,
  data,
  refresh,
}: {
  orgId: string;
  data: GrowthOverview;
  refresh: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [requestId, setRequestId] = useState(() => crypto.randomUUID());
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = event.currentTarget,
      fields = new FormData(form),
      connection = data.connections.find(
        (c) => c.id === fields.get("connectionId"),
      );
    try {
      await growthRequest(orgId, "queue", {
        requestId,
        connectionId: String(fields.get("connectionId")),
        productId: String(fields.get("productId")),
        niche:
          data.products.find((p) => p.id === fields.get("productId"))?.niche ||
          "",
        creativeId: String(fields.get("creativeId") || ""),
        title: String(fields.get("title")),
        text: String(fields.get("text") || ""),
        mediaUrl: String(fields.get("mediaUrl") || ""),
        destination: String(fields.get("destination")),
        scheduledAt: new Date(String(fields.get("scheduledAt"))).getTime(),
        mode: connection?.mode || "organic",
        format: String(fields.get("format")),
        dailyBudgetCents: Math.round(Number(fields.get("budget") || 0) * 100),
        objective: String(fields.get("objective")),
      });
      form.reset();
      setRequestId(crypto.randomUUID());
      refresh();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível preparar a publicação.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="growth-panel">
      <header className="growth-panel-heading">
        <div>
          <span className="growth-eyebrow">DISTRIBUIÇÃO AUTOMÁTICA</span>
          <h2>Uma fila, cada canal no seu formato</h2>
        </div>
        <CalendarClock />
      </header>
      <form
        className="growth-form growth-publication-form"
        onSubmit={(e) => void submit(e)}
      >
        <label>
          Conta / canal
          <HubSelect name="connectionId" required>
            <option value="">Selecione</option>
            {data.connections
              .filter((c) => c.enabled && (!c.shield || c.shield.phase === "normal"))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {channelNames[c.channel]} · {c.name} ·{" "}
                  {c.mode === "paid" ? "Pago" : "Orgânico"}
                </option>
              ))}
          </HubSelect>
        </label>
        <label>
          Produto
          <HubSelect name="productId" required>
            <option value="">Selecione</option>
            {data.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </HubSelect>
        </label>
        <label>
          Formato
          <HubSelect name="format">
            <option value="post">Postagem</option>
            <option value="reel">Reel</option>
            <option value="story">Story</option>
            <option value="video">Vídeo</option>
            <option value="pin">Pin</option>
            <option value="article">Artigo</option>
            <option value="campaign">Campanha paga</option>
          </HubSelect>
        </label>
        <label>
          Objetivo
          <HubSelect name="objective">
            <option value="sales">Vendas</option>
            <option value="leads">Leads</option>
            <option value="traffic">Tráfego</option>
          </HubSelect>
        </label>
        <label>
          Orçamento diário em R$ (campanhas pagas)
          <input
            type="number"
            name="budget"
            min="0"
            step="0.01"
            defaultValue="0"
          />
        </label>
        <label>
          Título
          <input required name="title" maxLength={150} />
        </label>
        <label>
          Identificador do criativo
          <input name="creativeId" placeholder="Opcional" />
        </label>
        <label>
          Texto
          <textarea name="text" maxLength={10000} />
        </label>
        <label>
          Vídeo ou imagem HTTPS
          <input name="mediaUrl" type="url" />
        </label>
        <label>
          Página de destino
          <input name="destination" type="url" required />
        </label>
        <label>
          Agendamento
          <input name="scheduledAt" type="datetime-local" required />
        </label>
        <button disabled={busy}>
          <Send size={15} />
          Preparar publicação
        </button>
      </form>
      {error && (
        <p role="alert" className="growth-error">
          {error}
        </p>
      )}
      <p className="growth-footnote">
        A fila aguarda uma conta verificada e o worker na VPS. Cada adaptador
        precisa validar formato, permissões e limites do canal. Campanhas pagas
        exigem configuração de orçamento no provedor antes da ativação. A
        confirmação inclui o identificador retornado pela plataforma.
      </p>
      <div className="growth-queue">
        {data.queue.length === 0 ? (
          <p className="growth-muted">Nenhuma publicação preparada.</p>
        ) : (
          data.queue.map((job) => (
            <article key={job.id}>
              <div>
                <strong>{job.title}</strong>
                <small>
                  {new Date(job.scheduledAt).toLocaleString("pt-BR")} ·{" "}
                  {data.connections.find((c) => c.id === job.connectionId)
                    ?.name || "Conta removida"}
                </small>
              </div>
              <span className={"growth-status status-" + job.status}>
                {
                  (
                    {
                      queued: "Na fila",
                      running: "Em execução",
                      published: "Publicada",
                      failed: "Falhou",
                      cancelled: "Cancelada",
                    } as const
                  )[job.status]
                }
              </span>
              {job.remoteUrl && (
                <a href={job.remoteUrl} target="_blank" rel="noreferrer">
                  Abrir publicação
                </a>
              )}
              {job.error && <p>{job.error}</p>}
              {job.status === "queued" && (
                <button
                  onClick={() =>
                    void growthRequest(orgId, "cancel", { id: job.id })
                      .then(refresh)
                      .catch((e) => setError(e.message))
                  }
                >
                  Cancelar
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

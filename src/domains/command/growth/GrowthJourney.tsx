import { useEffect, useState } from "react";
import { ArrowLeft, Clock, ExternalLink } from "lucide-react";
import { stageNames, type JourneyEvent } from "@/shared/growth/contracts";
import { growthRequest } from "@/shared/growth/growthApi";
import { useCRM } from "@crm";
import { useUI } from "@/contexts/UIContext";
import { money } from "./growthModel";
interface JourneyReply {
  visitor: {
    id: string;
    clientId: string | null;
    firstTouch: { at: number; source: string; path: string } | null;
    lastTouch: { at: number; source: string; path: string } | null;
  };
  events: JourneyEvent[];
  orders: {
    id: string;
    productName: string;
    amount: number;
    status: string;
    paidAt: number | null;
  }[];
  nextBefore: string | null;
  relatedPartial?: boolean;
  ordersPartial: boolean;
}
export function GrowthJourney({
  orgId,
  visitorKey,
  onClose,
}: {
  orgId: string;
  visitorKey: string;
  onClose: () => void;
}) {
  const { clients, setEditingClient } = useCRM();
  const { setIsModalOpen } = useUI();
  const [data, setData] = useState<JourneyReply | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setData(null);
    setError("");
    void growthRequest<JourneyReply>(
      orgId,
      "journey",
      undefined,
      { visitorKey },
      abort.signal,
    )
      .then(setData)
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [orgId, visitorKey]);
  async function more() {
    if (!data?.nextBefore || loading) return;
    setLoading(true);
    try {
      const next = await growthRequest<JourneyReply>(
        orgId,
        "journey",
        undefined,
        { visitorKey, before: String(data.nextBefore) },
      );
      setData({ ...next, events: [...data.events, ...next.events] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar a jornada.");
    } finally {
      setLoading(false);
    }
  }
  const firstSale = data?.orders
    .filter((o) => o.status === "paid" && o.paidAt)
    .sort((a, b) => a.paidAt! - b.paidAt!)[0];
  const elapsed =
    firstSale?.paidAt &&
    data?.visitor.firstTouch &&
    firstSale.paidAt >= data.visitor.firstTouch.at
      ? firstSale.paidAt - data.visitor.firstTouch.at
      : null;
  return (
    <section
      className="growth-panel growth-journey"
      aria-label="Jornada do visitante"
    >
      <button className="growth-text-button" onClick={onClose}>
        <ArrowLeft size={15} />
        Voltar aos visitantes
      </button>
      <header className="growth-panel-heading">
        <div>
          <span className="growth-eyebrow">JORNADA INDIVIDUAL</span>
          <h2>
            {data?.visitor.clientId
              ? "Lead identificado"
              : "Visitante " + visitorKey.slice(0, 8)}
          </h2>
        </div>
        <Clock size={20} />
      </header>
      {error && <p role="alert">{error}</p>}
      {!data && !error && (
        <p role="status">Carregando os contatos registrados…</p>
      )}
      {data && (
        <>
          <div className="growth-journey-summary">
            <div>
              <small>Primeiro contato</small>
              <strong>
                {data.visitor.firstTouch?.source || "Desconhecido"}
              </strong>
            </div>
            <div>
              <small>Último contato</small>
              <strong>
                {data.visitor.lastTouch?.source || "Desconhecido"}
              </strong>
            </div>
            <div>
              <small>Até a primeira compra</small>
              <strong>
                {elapsed === null
                  ? "Sem vínculo medido"
                  : elapsed >= 86400000
                    ? Math.floor(elapsed / 86400000) + " dias"
                    : Math.max(1, Math.round(elapsed / 60000)) + " min"}
              </strong>
            </div>
          </div>
          <ol className="growth-timeline">
            {[...data.events]
              .sort((a, b) => a.occurredAt - b.occurredAt)
              .map((event) => (
                <li key={event.id}>
                  <i />
                  <time>
                    {new Date(event.occurredAt).toLocaleString("pt-BR")}
                  </time>
                  <h3>{stageNames[event.kind]}</h3>
                  <p>
                    {event.source} {event.medium ? "· " + event.medium : ""}
                  </p>
                  <code>{event.path}</code>
                  {event.campaign && <small>Campanha · {event.campaign}</small>}
                </li>
              ))}
            {data.orders.map((order) => (
              <li key={"order-" + order.id} className="is-sale">
                <i />
                <time>
                  {order.paidAt
                    ? new Date(order.paidAt).toLocaleString("pt-BR")
                    : "Sem data de pagamento"}
                </time>
                <h3>
                  {order.status === "paid"
                    ? "Pagamento confirmado"
                    : order.status}
                </h3>
                <p>
                  {order.productName} · {money(order.amount)}
                </p>
              </li>
            ))}
          </ol>
          {data.nextBefore && (
            <button disabled={loading} onClick={() => void more()}>
              Carregar contatos anteriores
            </button>
          )}
          {data.relatedPartial && (
            <p className="growth-footnote">
              Esta jornada reúne até 20 identidades de navegador ou canal
              vinculadas ao mesmo lead.
            </p>
          )}
          {data.ordersPartial && (
            <p className="growth-footnote">
              Lista de pedidos limitada aos primeiros 100 registros vinculados.
            </p>
          )}
          {data.visitor.clientId &&
            clients.some((client) => client.id === data.visitor.clientId) && (
              <button
                className="growth-text-button"
                onClick={() => {
                  const client = clients.find(
                    (item) => item.id === data.visitor.clientId,
                  );
                  if (client) {
                    setEditingClient(client);
                    setIsModalOpen(true);
                  }
                }}
              >
                Abrir lead <ExternalLink size={14} />
              </button>
            )}
          <p className="growth-footnote">
            O histórico inclui os contatos observados nos sites cadastrados.
            Trocas de navegador ou aparelho podem gerar visitantes distintos. A
            ligação pelo link do checkout não confirma a identidade civil da
            pessoa.
          </p>
        </>
      )}
    </section>
  );
}

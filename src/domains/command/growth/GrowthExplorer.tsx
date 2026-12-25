import { useState } from "react";
import { Search, Users, ArrowUpRight } from "lucide-react";

import { GrowthFunnel } from "./GrowthFunnel";
import { GrowthJourney } from "./GrowthJourney";
import {
  selectGrowth,
  sessionsAtStage,
  money,
  number,
  type FunnelStage,
} from "./growthModel";
export function GrowthExplorer({
  orgId,
  result,
}: {
  orgId: string;
  result: ReturnType<typeof selectGrowth>;
}) {
  const [stage, setStage] = useState<FunnelStage>(
      result.orderOnly ? "paid" : "session_started",
    ),
    [visitor, setVisitor] = useState(""),
    [search, setSearch] = useState(""),
    [includeLeads, setIncludeLeads] = useState(false);

  const stageSessions = result
    ? sessionsAtStage(result.sessions, stage).filter(
        (s) =>
          !search ||
          [s.visitorKey, s.source, s.publicationId]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
    : [];
  return (
    <div className="growth-funnel-layout">
      <GrowthFunnel
        result={result}
        selected={stage}
        onSelect={(value) => {
          setStage(value);
          setVisitor("");
        }}
        includeLeads={includeLeads}
        onIncludeLeads={setIncludeLeads}
      />
      {visitor ? (
        <GrowthJourney
          orgId={orgId}
          visitorKey={visitor}
          onClose={() => setVisitor("")}
        />
      ) : (
        <section className="growth-panel growth-stage-details">
          <span className="growth-eyebrow">EXPLORE UMA ETAPA</span>
          <h2>
            {stage === "paid"
              ? "Pedidos pagos"
              : stage === "impressions"
                ? "Publicações medidas"
                : "Visitantes e contatos"}
          </h2>
          <p className="growth-muted">
            Selecione uma faixa do funil para abrir os registros.
          </p>
          {stage === "paid" ? (
            result.paid.slice(0, 50).map((order) => (
              <article
                key={order.kind + ":" + order.id}
                className="growth-record"
              >
                <strong>{order.productName || order.offerId}</strong>
                {order.visitorKey && (
                  <button
                    className="growth-text-button"
                    onClick={() => setVisitor(order.visitorKey!)}
                  >
                    Ver caminho até a compra <ArrowUpRight size={13} />
                  </button>
                )}
                <span>
                  {money(
                    order.kind === "affiliate"
                      ? (order.commissionCents || 0) / 100
                      : order.amount,
                  )}
                </span>
                <small>
                  {order.attribution?.utmSource || "Origem desconhecida"}
                </small>
              </article>
            ))
          ) : stage === "impressions" ? (
            result.observations.length ? (
              result.observations.slice(0, 30).map((o) => (
                <article className="growth-record" key={o.id}>
                  <strong>
                    {o.channel} · {o.profile}
                  </strong>
                  <span>
                    {number(o.impressions)} impressões · {number(o.clicks)}{" "}
                    cliques
                  </span>
                  <small>
                    {o.day} · {o.publicationId || "Sem publicação vinculada"}
                  </small>
                </article>
              ))
            ) : (
              <p className="growth-footnote">
                Sem leitura de impressões neste recorte.
              </p>
            )
          ) : (
            <>
              <label className="growth-search">
                <Search size={15} />
                <input
                  placeholder="Buscar visitante, origem ou publicação"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              {stageSessions.length === 0 ? (
                <div className="growth-empty is-small">
                  <Users />
                  <p>Nenhuma sessão carregada nesta etapa.</p>
                </div>
              ) : (
                stageSessions.slice(0, 40).map((session) => (
                  <button
                    className="growth-record"
                    key={session.id}
                    onClick={() => setVisitor(session.visitorKey)}
                  >
                    <strong>Visitante {session.visitorKey.slice(0, 8)}</strong>
                    <span>{session.source}</span>
                    <small>
                      {new Date(session.lastAt).toLocaleString("pt-BR")}
                    </small>
                    <ArrowUpRight size={14} />
                  </button>
                ))
              )}
            </>
          )}
          <p className="growth-footnote">
            A lista individual usa as mil sessões diárias mais recentes do
            período. Os totais do funil usam os agregados completos, sujeitos ao
            aviso de leitura parcial.
          </p>
        </section>
      )}
    </div>
  );
}

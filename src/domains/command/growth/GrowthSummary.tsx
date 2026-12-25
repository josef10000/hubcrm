import { Activity, ArrowUpRight } from "lucide-react";
import type { GrowthOverview } from "@/shared/growth/contracts";
import { money, number, pct, selectGrowth } from "./growthModel";
const dateKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function GrowthSummary({
  data,
  result,
  view,
  onConnections,
  onDay,
}: {
  data: GrowthOverview;
  result: ReturnType<typeof selectGrowth>;
  view: string;
  onConnections: () => void;
  onDay: (day: string) => void;
}) {
  const amounts = new Map<string, number>();
  if (view === "overview")
    for (const order of result.paid) {
      if (!order.paidAt) continue;
      const day = dateKey.format(order.paidAt);
      const value =
        order.kind === "affiliate"
          ? (order.commissionCents || 0) / 100
          : order.amount;
      amounts.set(day, (amounts.get(day) || 0) + value);
    }
  const series = [...amounts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, revenue]) => ({ day, revenue }));
  const maximum = Math.max(1, ...amounts.values());
  return (
    <>
      {" "}
      <div className="growth-kpis hub-metric-grid">
        <article className="hub-metric-tile">
          <span data-hub-metric-label="true">Receita própria paga</span>
          <strong data-hub-metric-value="true">{money(result.gross)}</strong>
          <small data-hub-metric-note="true">
            {number(result.paid.filter((o) => o.kind !== "affiliate").length)}{" "}
            pedidos pagos
          </small>
        </article>
        <article className="hub-metric-tile">
          <span data-hub-metric-label="true">Comissões confirmadas</span>
          <strong data-hub-metric-value="true">
            {money(result.commissions)}
          </strong>
          <small data-hub-metric-note="true">
            Receita de produtos afiliados
          </small>
        </article>
        <article className="hub-metric-tile">
          <span data-hub-metric-label="true">Conversão observada</span>
          <strong data-hub-metric-value="true">
            {pct(result.paid.length, result.count("session_started"))}
          </strong>
          <small data-hub-metric-note="true">
            {result.count("session_started")
              ? number(result.paid.length) +
                " vendas / " +
                number(result.count("session_started")) +
                " sessões diárias por produto"
              : "Sem base de sessões"}
          </small>
        </article>
        <article className="hub-metric-tile">
          <span data-hub-metric-label="true">Canal identificado</span>
          <strong data-hub-metric-value="true">
            {pct(result.known, result.paid.length)}
          </strong>
          <small data-hub-metric-note="true">
            {number(result.known)} de {number(result.paid.length)} vendas
          </small>
        </article>
      </div>
      {result.duplicates > 0 && (
        <p role="status" className="growth-footnote">
          Registros duplicados ignorados no período · {result.duplicates}
        </p>
      )}
      {view === "overview" && (
        <div className="growth-overview-grid">
          <section className="growth-panel">
            <header className="growth-panel-heading">
              <div>
                <span className="growth-eyebrow">RESULTADOS NO TEMPO</span>
                <h2>Receita diária por pagamento</h2>
              </div>
              <ArrowUpRight />
            </header>
            {series.length ? (
              <div className="growth-bars" aria-label="Receita diária">
                {series.map((point) => (
                  <button
                    key={point.day}
                    title={point.day + " · " + money(point.revenue)}
                    aria-label={point.day + " · " + money(point.revenue)}
                    onClick={() => {
                      onDay(point.day);
                    }}
                  >
                    <span
                      style={{
                        height:
                          Math.max(3, (point.revenue / maximum) * 100) + "%",
                      }}
                    />
                    <small>{point.day.slice(8)}</small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="growth-empty">
                <Activity />
                <h3>Aguardando os primeiros sinais</h3>
                <p>
                  Os pedidos pagos do checkout já entram neste painel. Cadastre
                  seus sites para acompanhar as etapas anteriores à compra.
                </p>
                <button onClick={() => onConnections()}>
                  Preparar conexões <ArrowUpRight size={14} />
                </button>
              </div>
            )}
          </section>
          <section className="growth-panel growth-health">
            <span className="growth-eyebrow">LEITURA DA OPERAÇÃO</span>
            <h2>A qualidade do caminho</h2>
            <dl>
              <div>
                <dt>Vendas sem canal identificado</dt>
                <dd>{number(result.paid.length - result.known)}</dd>
              </div>
              <div>
                <dt>Reembolsos / estornos</dt>
                <dd>{money(result.refundAmount)}</dd>
              </div>
              <div>
                <dt>Sites com coleta habilitada</dt>
                <dd>{data.sites.filter((s) => s.enabled).length}</dd>
              </div>
              <div>
                <dt>Contas verificadas</dt>
                <dd>
                  {
                    data.connections.filter((c) => c.status === "verified")
                      .length
                  }
                </dd>
              </div>
              <div>
                <dt>Tempo mediano observado até comprar</dt>
                <dd>
                  {result.median === null
                    ? "Não medido"
                    : Math.round(result.median / 60000) + " min"}
                </dd>
              </div>
            </dl>
            <p className="growth-footnote">
              O tempo usa {result.medianSamples} pedidos vinculados às sessões
              recentes carregadas. Receita própria é bruta e não inclui dedução
              de taxas ou tributos.
            </p>
          </section>
        </div>
      )}
    </>
  );
}

import { Activity, ArrowUpRight } from "lucide-react";
import type { GrowthOverview } from "@/shared/growth/contracts";
import { money, number, pct, selectGrowth } from "./growthModel";
const dateKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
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
  const series = Array.from(
    new Set(
      result?.paid.map((order) => dateKey(new Date(order.paidAt!))) || [],
    ),
  )
    .sort()
    .map((day) => ({
      day,
      revenue: result!.paid
        .filter((order) => dateKey(new Date(order.paidAt!)) === day)
        .reduce(
          (sum, order) =>
            sum +
            (order.kind === "affiliate"
              ? (order.commissionCents || 0) / 100
              : order.amount),
          0,
        ),
    }));
  return (
    <>
      {" "}
      <div className="growth-kpis">
        <article>
          <span>Receita própria paga</span>
          <strong>{money(result.gross)}</strong>
          <small>
            {number(result.paid.filter((o) => o.kind !== "affiliate").length)}{" "}
            pedidos pagos
          </small>
        </article>
        <article>
          <span>Comissões confirmadas</span>
          <strong>{money(result.commissions)}</strong>
          <small>Receita de produtos afiliados</small>
        </article>
        <article>
          <span>Conversão observada</span>
          <strong>
            {pct(result.paid.length, result.count("session_started"))}
          </strong>
          <small>
            {number(result.count("session_started"))} sessões diárias/produto
          </small>
        </article>
        <article>
          <span>Origem de conteúdo conhecida</span>
          <strong>{pct(result.known, result.paid.length)}</strong>
          <small>
            {number(result.known)} de {number(result.paid.length)} vendas
          </small>
        </article>
      </div>
      {view === "overview" && (
        <div className="growth-overview-grid">
          <section className="growth-panel">
            <header className="growth-panel-heading">
              <div>
                <span className="growth-eyebrow">RESULTADOS NO TEMPO</span>
                <h2>Receita que encontrou seu caminho</h2>
              </div>
              <ArrowUpRight />
            </header>
            {series.length ? (
              <div className="growth-bars" aria-label="Receita diária">
                {series.map((point) => (
                  <button
                    key={point.day}
                    title={point.day + " · " + money(point.revenue)}
                    onClick={() => {
                      onDay(point.day);
                    }}
                  >
                    <span
                      style={{
                        height:
                          Math.max(
                            3,
                            (point.revenue /
                              Math.max(...series.map((s) => s.revenue))) *
                              100,
                          ) + "%",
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
                <dt>Vendas sem origem de conteúdo</dt>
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

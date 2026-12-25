import { ArrowDown, ArrowUpRight, Focus } from "lucide-react";

import { number, pct, selectGrowth, type FunnelStage } from "./growthModel";
const stageList = [
  ["impressions", "Impressões medidas"],
  ["session_started", "Visitas"],
  ["product_view", "Página do produto"],
  ["lead_created", "Cadastro registrado"],
  ["checkout_started", "Checkout iniciado"],
  ["paid", "Venda paga"],
] as const;
export function GrowthFunnel({
  result,
  selected,
  onSelect,
  includeLeads,
  onIncludeLeads,
}: {
  result: ReturnType<typeof selectGrowth>;
  selected: FunnelStage;
  onSelect: (stage: FunnelStage) => void;
  includeLeads: boolean;
  onIncludeLeads: (value: boolean) => void;
}) {
  const counts: Record<string, number | null> = {
    impressions: result.observations.length
      ? result.observations.reduce((sum, o) => sum + o.impressions, 0)
      : null,
    session_started: result.daily.some(
      (d) => d.steps.session_started !== undefined,
    )
      ? result.count("session_started")
      : null,
    product_view: result.daily.some((d) => d.steps.product_view !== undefined)
      ? result.count("product_view")
      : null,
    lead_created: result.daily.some((d) => d.steps.lead_created !== undefined)
      ? result.count("lead_created")
      : null,
    checkout_started: result.daily.some(
      (d) => d.steps.checkout_started !== undefined,
    )
      ? result.count("checkout_started")
      : null,
    paid: result.paid.length,
  };
  const stages = stageList.filter(
    ([key]) => includeLeads || key !== "lead_created",
  );
  return (
    <section
      className="growth-panel growth-funnel"
      aria-label="Funil de conversão"
    >
      <header className="growth-panel-heading">
        <div>
          <span className="growth-eyebrow">DO PRIMEIRO CONTATO À COMPRA</span>
          <h2>O caminho da conversão</h2>
        </div>
        <Focus size={20} />
      </header>
      <label className="growth-check">
        <input
          type="checkbox"
          checked={includeLeads}
          onChange={(e) => onIncludeLeads(e.target.checked)}
        />
        Incluir etapa opcional de cadastro
      </label>
      <div className="growth-funnel-stages">
        {stages.map(([key, label], index) => {
          const count = counts[key],
            previous = index ? counts[stages[index - 1][0]] : null;
          return (
            <div className="growth-funnel-row" key={key}>
              <button
                className={
                  "growth-funnel-stage " +
                  (selected === key ? "is-selected" : "")
                }
                style={
                  {
                    "--stage-width": 100 - index * 9 + "%",
                    "--stage-index": index,
                  } as React.CSSProperties
                }
                aria-pressed={selected === key}
                onClick={() => onSelect(key)}
              >
                <span>
                  {label}
                  {key === "lead_created" && <small>Opcional</small>}
                </span>
                <strong>{count === null ? "Não medido" : number(count)}</strong>
                <ArrowUpRight size={15} />
              </button>
              {index > 0 && (
                <span className="growth-funnel-rate">
                  <ArrowDown size={12} />
                  {previous !== null && count !== null
                    ? pct(count, previous)
                    : "—"}
                  <small>
                    {previous !== null && count !== null
                      ? number(count) + " / " + number(previous)
                      : "sem base"}
                  </small>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="growth-footnote">
        Visitas e etapas representam sessões diárias por produto. Uma sessão
        pode visitar mais de um produto. Vendas são pedidos pagos no período.
        Retornos, compras diretas e cadastro opcional podem produzir etapas fora
        de sequência. As taxas não representam uma coorte fechada de visitantes.
      </p>
    </section>
  );
}

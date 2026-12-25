import { GrowthEconomics } from "./GrowthEconomics";
import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarRange, Target } from "lucide-react";
import { growthRequest } from "@/shared/growth/growthApi";
import type { GrowthOverview } from "@/shared/growth/contracts";
import {
  number,
  money,
  pct,
  selectGrowth,
  previousRange,
  type GrowthFilters,
} from "./growthModel";
import { useScope19, usePreference } from "@/shared/experience/SectionNav";

export function GrowthComparison({
  orgId,
  data,
  result,
  filters,
}: {
  orgId: string;
  data: GrowthOverview;
  result: ReturnType<typeof selectGrowth>;
  filters: GrowthFilters;
}) {
  const [prior, compare] = useState<GrowthOverview>();
  const [state, set] = useState<"idle" | "error" | "pending">("idle");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const range = previousRange(data.from, data.to);
  const key = useScope19(
    "growth.sales." + JSON.stringify([data.from, data.to, filters]),
  );
  const paidMedia = result.observations.filter((item) => item.mode === "paid");
  const [goal, save] = usePreference(key, 0);
  async function load() {
    const controller = new AbortController();
    request.current = controller;
    set("pending");
    try {
      const overview = await growthRequest<GrowthOverview>(
        orgId,
        "overview",
        undefined,
        range,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        compare(overview);
        set("idle");
      }
    } catch {
      if (!controller.signal.aborted) set("error");
    }
  }
  const baseline = useMemo(
    () =>
      prior && !prior.partial && !data.partial
        ? selectGrowth(prior, filters)
        : null,
    [prior, filters, data.partial],
  );
  const visits = result.count("session_started");
  const unknown = result.paid.length - result.known;
  const delta = baseline ? result.paid.length - baseline.paid.length : 0;
  return (
    <section className="growth-panel growth-decisions">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="growth-eyebrow">DESEMPENHO DO RECORTE</span>
          <h2>
            {number(result.paid.length)} pedidos pagos ·{" "}
            {money(result.gross + result.commissions)}
          </h2>
        </div>
        <button
          type="button"
          className="growth-refresh"
          disabled={state === "pending" || data.partial}
          onClick={prior ? () => compare(undefined) : load}
        >
          <CalendarRange size={16} />
          {prior
            ? "Ocultar comparação"
            : state === "pending"
              ? "Comparando…"
              : "Comparar período anterior"}
        </button>
      </div>
      {state === "error" && (
        <p role="alert">Falha na comparação. Tente novamente.</p>
      )}
      {prior && (
        <div
          className="mt-3 border-t border-current/10 py-3 text-sm"
          role="status"
        >
          <p>
            {range.from.split("-").reverse().join("/")} a{" "}
            {range.to.split("-").reverse().join("/")}
          </p>
          {baseline ? (
            <div className="mt-2 flex flex-wrap gap-3">
              <span>
                {number(baseline.paid.length)} pedidos ({delta > 0 ? "+" : ""}
                {delta} no período atual)
              </span>
              <span>
                {money(baseline.gross + baseline.commissions)} de receita
                anterior
              </span>
              <span>
                {pct(baseline.paid.length, baseline.count("session_started"))}{" "}
                de conversão anterior
              </span>
            </div>
          ) : (
            <p>Leitura parcial. Encurte o intervalo para comparar.</p>
          )}
        </div>
      )}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <details>
          <summary className="cursor-pointer text-sm text-primary-400">
            <Target className="inline" size={15} />{" "}
            {goal
              ? "Meta de vendas · " + pct(result.paid.length, goal)
              : "Definir meta de vendas"}
          </summary>
          <label className="mt-3 grid gap-2 text-sm">
            Pedidos pagos neste período
            <input
              type="number"
              min="0"
              max="99999999"
              step="1"
              value={goal || ""}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isSafeInteger(v) && v >= 0 && v <= 99999999) save(v);
              }}
              className="w-full rounded-xl border border-current/15 bg-transparent p-2"
            />
          </label>
          <small>
            Meta local para estas datas e filtros. Apague o campo para limpar.
          </small>
        </details>
        <p className="text-sm text-text-muted">
          {data.partial
            ? "Leitura parcial. Revise o intervalo."
            : unknown
              ? number(unknown) +
                " pedidos sem origem atribuída. Confira as UTMs dos links."
              : result.orderOnly
                ? "Apenas vendas com identificação explícita."
                : !visits
                  ? "Verifique a coleta de sessões antes de avaliar conversão."
                  : result.count("checkout_started") && !result.paid.length
                    ? "Há inícios de checkout sem vendas no período. Confira os pagamentos."
                    : "Use a comparação para verificar mudanças de desempenho."}
        </p>
      </div>
      {goal > 0 && (
        <progress
          className="mt-3 w-full accent-primary-500"
          value={result.paid.length}
          max={goal}
          aria-label="Progresso da meta de vendas"
        />
      )}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-primary-400">
        <Link to="/business?tab=links">Revisar links e UTMs ↗</Link>
        <Link to="/business?tab=experimentos">Experimentos ↗</Link>
        <Link to="/business?tab=saude">Conciliação e qualidade ↗</Link>
      </div>
      <details className="mt-4 border-t border-current/10 pt-4 text-sm">
        <summary className="cursor-pointer font-semibold">Economia dos clientes</summary>
        <div className="mt-3">
          <GrowthEconomics
            key={key}
            data={data}
            filtered={Object.values(filters).some(Boolean)}
            media={!data.partial && paidMedia.length
              ? paidMedia.reduce((sum, item) => sum + item.spendCents, 0) / 100
              : undefined}
          />
        </div>
      </details>
    </section>
  );
}

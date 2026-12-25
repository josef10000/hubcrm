import { Download } from "lucide-react";
import { channelNames, type GrowthOverview } from "@/shared/growth/contracts";
import {
  channelRows,
  channelCsv,
  money,
  number,
  pct,
  type selectGrowth,
} from "./growthModel";

export function GrowthChannels({
  result,
  setChannel,
  data,
}: {
  result: ReturnType<typeof selectGrowth>;
  setChannel: (channel: string) => void;
  data: GrowthOverview;
}) {
  const rows = channelRows(result.daily, result.orders, result.observations);
  const columns = [
    "Canal",
    "Impressões",
    "Cliques",
    "Sessões",
    "Vendas",
    "Conversão",
    "Receita",
    "Estornos",
    "Mídia paga",
    "ROAS",
  ];
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", channelCsv(rows, data.from, data.to, data.partial)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "canais-" + data.from + "-" + data.to + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="growth-panel growth-acquisition">
      <header className="growth-panel-heading flex-wrap">
        <div>
          <span className="growth-eyebrow">AQUISIÇÃO E DISTRIBUIÇÃO</span>
          <h2>Os canais que movem a operação</h2>
        </div>
        <button
          type="button"
          className="growth-refresh"
          onClick={download}
          disabled={!rows.length}
        >
          <Download size={15} />
          Exportar CSV
        </button>
      </header>
      {rows.length ? (
        <table aria-label="Resultados por canal">
          <thead>
            <tr>
              {columns.map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.channel}>
                <td>
                  <button
                    className="growth-text-button"
                    onClick={() => setChannel(row.channel)}
                  >
                    {(Object.hasOwn(channelNames, row.channel) &&
                      channelNames[row.channel as keyof typeof channelNames]) ||
                      (row.channel === "direct"
                        ? "Direto / sem UTM"
                        : row.channel === "unknown"
                          ? "Origem desconhecida"
                          : row.channel)}
                  </button>
                </td>
                {[
                  row.impressions === null ? "—" : number(row.impressions),
                  row.clicks === null ? "—" : number(row.clicks),
                  row.visits === null ? "—" : number(row.visits),
                  number(row.sales),
                  pct(row.sales, row.visits ?? 0),
                  money(row.revenue),
                  money(row.refunds),
                  row.spend === null ? "—" : money(row.spend),
                  row.roas === null ? "—" : number(row.roas) + "×",
                ].map((v, i) => (
                  <td key={columns[i + 1]} data-label={columns[i + 1]}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="growth-footnote">
          Nenhum resultado registrado para este filtro.
        </p>
      )}
      <p className="growth-footnote">
        — indica dado ausente ou taxa sem base de cálculo. Receita soma
        pagamentos próprios vigentes e comissões confirmadas. Estornos já estão
        excluídos.
      </p>
      <details className="growth-footnote">
        <summary className="cursor-pointer">Como a atribuição funciona</summary>
        <p>
          O pedido conta uma única vez, na origem gravada no pagamento. A
          conversão observada divide pedidos pagos por sessões diárias por
          produto. Impressões e cliques são métricas da plataforma, separadas
          das visitas ao site.
        </p>
        <p>
          ROAS observado divide a receita de pedidos com UTM de mídia paga e
          correspondência de canal, produto e publicação pelo gasto medido no
          canal. Sem correspondência ou investimento positivo, fica
          indisponível. Custos de produção e margem não são inferidos.
        </p>
        <p>
          Última medição dos canais no recorte ·{" "}
          {result.observations.some((o) => o.updatedAt)
            ? new Date(
                Math.max(...result.observations.map((o) => o.updatedAt || 0)),
              ).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
            : "Aguardando dados"}
        </p>
      </details>
    </section>
  );
}

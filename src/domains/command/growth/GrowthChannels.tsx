import { ArrowDownRight } from "lucide-react";
import { channelNames } from "@/shared/growth/contracts";
import { channelRows, money, number, pct, selectGrowth } from "./growthModel";
export function GrowthChannels({
  result,
  setChannel,
}: {
  result: ReturnType<typeof selectGrowth>;
  setChannel: (channel: string) => void;
}) {
  const rows = channelRows(result.daily, result.orders, result.observations);
  return (
    <section className="growth-panel">
      <header className="growth-panel-heading">
        <div>
          <span className="growth-eyebrow">AQUISIÇÃO E DISTRIBUIÇÃO</span>
          <h2>Os canais que movem a operação</h2>
        </div>
        <ArrowDownRight />
      </header>
      <div className="growth-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Canal</th>
              <th>Impressões medidas</th>
              <th>Sessões/produto</th>
              <th>Vendas pagas</th>
              <th>Conversão</th>
              <th>Receita</th>
              <th>Investimento medido</th>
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
                    {channelNames[row.channel as keyof typeof channelNames] ||
                      (row.channel === "direct"
                        ? "Direto / sem UTM"
                        : row.channel === "unknown"
                          ? "Origem desconhecida"
                          : row.channel)}
                  </button>
                </td>
                <td>
                  {row.impressions === null
                    ? "Não medido"
                    : number(row.impressions)}
                </td>
                <td>{number(row.visits)}</td>
                <td>{number(row.sales)}</td>
                <td>{pct(row.sales, row.visits)}</td>
                <td>{money(row.revenue)}</td>
                <td>{row.spend === null ? "Não medido" : money(row.spend)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7}>
                  Nenhum resultado registrado para este filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

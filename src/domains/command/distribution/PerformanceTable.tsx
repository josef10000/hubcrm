import type { Publication } from "./distributionModel";
const metrics = {
  views: "Visualizações",
  visits: "Visitas",
  clicks: "Cliques",
  sales: "Vendas",
} as const;
function result(posts: Publication[], metric: keyof typeof metrics) {
  const values = posts
    .map((p) => (metric === "sales" ? (p.checkoutSales ?? p.sales) : p[metric]))
    .filter((v): v is number => typeof v === "number");
  if (!values.length) return "Sem dados";
  const total = values.reduce((a, b) => a + b, 0).toLocaleString("pt-BR");
  return values.length === posts.length
    ? total
    : total + " (" + values.length + "/" + posts.length + " medidos)";
}
export function PerformanceTable({ posts }: { posts: Publication[] }) {
  if (!posts.length) return null;
  const groups = new Map<string, Publication[]>();
  for (const p of posts) {
    const key = [p.niche, p.channel, p.profile].filter(Boolean).join(" · ");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {["Nicho / canal / perfil", ...Object.values(metrics)].map(
              (title) => (
                <th className="p-2" key={title}>
                  {title}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {Array.from(groups, ([key, items]) => (
            <tr key={key}>
              <th className="p-2">{key}</th>
              {(Object.keys(metrics) as (keyof typeof metrics)[]).map((m) => (
                <td key={m} className="p-2">
                  {result(items, m)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import Link from "next/link";
import { meta } from "../../../packages/seo";
import { games, keys } from "../../../packages/lottery-engine";
import { Card, Empty, Updated } from "./cards";
import { api, latest } from "./data";
export const revalidate = 120;
export const metadata = meta(
  "Resultados das loterias",
  "/",
  "Consulte Mega-Sena, Lotofácil e Quina. Confira números, premiações e datas por concurso.",
);
export default async function Page() {
  const [rows, status] = await Promise.all([
    latest(),
    api<{ id: string; outcome: string }[]>("status"),
  ]);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const affected = keys.filter((k) => {
    const d = rows?.find((r) => r.game === k);
    return (
      !d ||
      (d.nextDate && d.nextDate < today) ||
      !status ||
      status.some((s) => s.id === k && s.outcome === "failed")
    );
  });
  return (
    <>
      <div className="intro">
        <div>
          <small>LOTERIAS BRASILEIRAS</small>
          <h1>Resultados</h1>
        </div>
        <div className="chips">
          {keys.map((k) => (
            <Link key={k} href={"/" + k}>
              {games[k].label}
            </Link>
          ))}
        </div>
      </div>
      {affected.length > 0 && (
        <p role="status">
          Atualização pendente ·{" "}
          {affected.map((k) => games[k].label).join(", ")}. Exibimos somente
          concursos já conferidos.
        </p>
      )}
      {rows?.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((d, i) => (
            <div key={d.game} className={i === 0 ? "md:col-span-2" : ""}>
              <Card d={d} hero={!i} />
              <Updated d={d} />
            </div>
          ))}
        </div>
      ) : (
        <Empty />
      )}
    </>
  );
}

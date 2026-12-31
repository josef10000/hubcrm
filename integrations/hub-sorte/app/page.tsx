import Link from "next/link";
import { meta } from "../packages/seo";
import { games, keys } from "./games";
import { Card, Empty } from "./cards";
import { latest } from "./data";
export const revalidate = 120;
export const metadata = meta(
  "Resultados das loterias",
  "/",
  "Consulte dez modalidades das Loterias CAIXA. Confira números, premiações e datas por concurso.",
);
export default async function Page() {
  const rows = await latest();
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const affected = keys.filter((k) => {
    const d = rows?.find((r) => r.game === k);
    return !d || (d.nextDate && d.nextDate < today);
  });
  return (
    <>
      <h1 style={{ margin: 0 }} className="sr-only">
        Resultados das loterias
      </h1>
      {rows[0] && (
        <div className="headline">
          <svg
            aria-hidden="true"
            className="ribbons"
            viewBox="0 0 1440 440"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 33 }, (_, i) => (
              <path
                key={i}
                d={`M-20 ${220 + i * 10} C 350 ${750 - i * 7} 590 ${95 + i * 15} 920 ${340 + i * 4} S 1320 ${-110 + i * 15} 1470 ${10 + i * 9}`}
              />
            ))}
          </svg>
          <Card d={rows[0]} hero />
        </div>
      )}
      <div className="drawIndex">
        <div className="drawHeading">
          <h2>Últimos resultados</h2>
          <Link href="/calendario" aria-label="Próximos sorteios">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2" />
            </svg>
            Próximos sorteios
          </Link>
        </div>
        <div className="categories">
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
        <>
          <div className="draws">
            {rows.slice(1).map((d) => (
              <Card key={d.game} d={d} />
            ))}
          </div>
          <p className="archiveNote">
            Fonte · <a href="https://loterias.caixa.gov.br/">Loterias CAIXA</a>.
            Consulte os detalhes de cada concurso para ver a origem e a hora de
            atualização.
          </p>
        </>
      ) : (
        <Empty />
      )}
    </>
  );
}

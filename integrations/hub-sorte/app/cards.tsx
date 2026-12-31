import Link from "next/link";
import { games, digits, suffix } from "./games";
import { money, date } from "../packages/shared";
import type { Published } from "./data";
export function Card({ d, hero = false }: { d: Published; hero?: boolean }) {
  const href = "/" + d.game + "/concurso/" + d.number;
  const winners = d.tiers[0].winners;
  return (
    <section className={"panel " + d.game + (hero ? " feature" : "")}>
      <div className="info">
        <div className="drawTitle">
          <h2>
            <Link href={"/" + d.game}>{games[d.game].label}</Link>
          </h2>
        </div>
        <p className="drawLine">
          Concurso {d.number} <span>·</span>{" "}
          <time dateTime={d.date}>{date(d.date)}</time>
        </p>
        <div className="balls">
          {d.numbers.map((n, i) => (
            <span key={i}>{digits(d.game, n)}</span>
          ))}
        </div>
        {d.extra !== null && <p className="extra">{suffix(d.game, d.extra)}</p>}
        <div className="result">
          {d.tiers[0].cents === null ? (
            "Premiação pendente"
          ) : d.game === "federal" ? (
            <>1º prêmio · {money(d.tiers[0].cents)}</>
          ) : (
            <>
              {d.rollover
                ? "Acumulou"
                : winners === null
                  ? "Ganhadores não informados"
                  : winners === 1
                    ? "1 aposta ganhadora"
                    : winners + " apostas ganhadoras"}
              {winners !== null && winners > 0 && (
                <strong>
                  {money(d.tiers[0].cents)}
                  {winners > 1 ? " por aposta" : ""}
                </strong>
              )}
            </>
          )}
        </div>
        <div className="actions">
          <Link href={href}>Detalhes do concurso →</Link>
          <Link href={"/" + d.game + "/historico"}>Histórico</Link>
        </div>
      </div>
      {hero && (
        <aside>
          <div>
            <small>Estimativa do próximo prêmio</small>
            <strong>{money(d.estimate)}</strong>
            <p>
              {d.nextDate
                ? "Sorteio previsto para " + date(d.nextDate)
                : "Data a confirmar"}
            </p>
          </div>
          <Link
            className="check"
            href={"/ferramentas/conferidor?jogo=" + d.game}
          >
            Conferir meu jogo →
          </Link>
        </aside>
      )}
    </section>
  );
}
export function Empty() {
  return (
    <section className="panel info">
      <h2>Resultado indisponível</h2>
      <p>
        Consulte o <a href="https://loterias.caixa.gov.br/">portal da CAIXA</a>{" "}
        enquanto verificamos os dados.
      </p>
    </section>
  );
}
export function Updated({ d }: { d: Published }) {
  return (
    <p className="source">
      <a href={d.source}>
        Loterias CAIXA{" "}
        <svg
          width="11"
          height="11"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="inline"
          aria-hidden="true"
        >
          <path d="M3 13 13 3M4 3h9v9" />
        </svg>
      </a>{" "}
      · Atualizado em{" "}
      {new Date(d.updatedAt).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })}{" "}
      {d.version.includes(" via ") ? "· " + d.version.split(" via ")[1] : null}
    </p>
  );
}

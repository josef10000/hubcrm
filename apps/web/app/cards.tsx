import Link from "next/link";
import { games } from "../../../packages/lottery-engine";
import { pad, money, date } from "../../../packages/shared";
import type { Published } from "./data";
export function Card({ d, hero = false }: { d: Published; hero?: boolean }) {
  const href = "/" + d.game + "/concurso/" + d.number;
  const winners = d.tiers[0].winners;
  return (
    <section className={"panel " + d.game + (hero ? " feature" : "")}>
      <div className="info">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h2>
            <Link href={"/" + d.game}>{games[d.game].label}</Link>
          </h2>
          <small>{date(d.date)}</small>
        </div>
        <p>Concurso {d.number}</p>
        <div className="balls">
          {d.numbers.map((n) => (
            <span key={n}>{pad(n)}</span>
          ))}
        </div>
        <div className="result">
          {d.rollover
            ? "Acumulou"
            : winners === 1
              ? "1 aposta ganhadora"
              : winners + " apostas ganhadoras"}
          {winners > 0 && (
            <strong>
              {money(d.tiers[0].cents)}
              {winners > 1 ? " por aposta" : ""}
            </strong>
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
            <small>Estimativa da CAIXA</small>
            <strong>{money(d.estimate)}</strong>
            <p>
              {d.nextDate
                ? "Próximo sorteio previsto para " + date(d.nextDate)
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
      Fonte · <a href={d.source}>Loterias CAIXA</a> · Atualizado em{" "}
      {new Date(d.updatedAt).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
      })}{" "}
      (Brasília) · Versão {d.version}
    </p>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { games, valid, source, digits, suffix } from "../games";
import { money, pad, date } from "../../packages/shared";
import { meta } from "../../packages/seo";
import { api, latest, type Published } from "../data";
import { Card, Updated, Empty } from "../cards";
import { Tools } from "../tools";
const pages: Record<string, string> = {
  metodologia:
    "Consultamos as Loterias CAIXA e verificamos a modalidade, a data, as dezenas e as faixas de premiação. Quando o serviço oficial fica indisponível, a rotina diária consulta a API Guidi como fonte secundária. Como última alternativa, usamos as dezenas de eitchtee/loterias.json, com premiação pendente até a confirmação. A versão do último resultado indica o uso desse serviço. As frequências consideram somente os concursos disponíveis neste acervo. Estimativas podem mudar.",
  privacidade:
    "A conferência ocorre no seu navegador. Jogos salvos e preferências ficam neste dispositivo até você excluí-los ou limpar os dados do site. Provedores de hospedagem podem registrar dados técnicos de acesso para operação e segurança.",
  termos:
    "Portal independente de caráter informativo para maiores de 18 anos. Não vende apostas nem movimenta dinheiro. Confira sempre o resultado e os direitos de premiação na CAIXA.",
  contato:
    process.env.PUBLIC_CONTACT ||
    "Para correções deste portal, abra uma solicitação em github.com/josef10000/hubcrm/issues. Informe a modalidade e o concurso, sem enviar dados pessoais ou bilhetes.",
};
type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
};
export async function generateMetadata({ params }: Props) {
  const { path: p } = await params;
  const label = valid(p[0]) ? games[p[0]].label : "";
  const key = p.at(-1)!;
  const title = label
    ? p[1] === "concurso"
      ? label + " · Concurso " + key
      : label + " · " + (p[1] || "Resultados")
    : key[0].toUpperCase() + key.slice(1);
  return meta(
    title,
    "/" + p.join("/"),
    title + " no Hub Sorte. Dados das Loterias CAIXA.",
  );
}
export default async function Page({ params, searchParams }: Props) {
  const { path } = await params;
  const [k, a, b] = path;
  if (path.length > 3) notFound();
  if (!a && Object.hasOwn(pages, k))
    return (
      <>
        <h1>{k[0].toUpperCase() + k.slice(1)}</h1>
        <p className="panel info">{pages[k]}</p>
      </>
    );
  if (k === "calendario" && !a) {
    const list = await api<
      {
        lottery_id: keyof typeof games;
        contest_number: number;
        expected_on: string;
      }[]
    >("calendar");
    return (
      <>
        <h1>Calendário</h1>
        <p>Datas previstas pela CAIXA, sujeitas a alteração.</p>
        {list?.length ? (
          list.map((t) => (
            <Link className="row" key={t.lottery_id} href={"/" + t.lottery_id}>
              <b>
                {games[t.lottery_id].label} · {t.contest_number}
              </b>
              {date(t.expected_on)}
            </Link>
          ))
        ) : (
          <Empty />
        )}
      </>
    );
  }
  if (
    k === "ferramentas" &&
    !b &&
    ["conferidor", "probabilidades"].includes(a)
  ) {
    const prob = a === "probabilidades",
      q = await searchParams,
      key = q.jogo || "mega-sena";
    return (
      <>
        <h1>{prob ? "Probabilidades" : "Conferir jogo"}</h1>
        <Tools
          prob={prob}
          initial={valid(key) ? key : "mega-sena"}
          records={prob ? [] : (await latest()) || []}
        />
      </>
    );
  }
  if (!valid(k) || (b && a !== "concurso")) notFound();
  const g = games[k];
  const title = (
    <>
      <h1>{g.label}</h1>
      <div className="chips">
        {[
          ["", "Resultado"],
          ["/historico", "Histórico"],
          ["/estatisticas", "Frequência"],
        ].map(([s, t]) => (
          <Link key={s} href={"/" + k + s}>
            {t}
          </Link>
        ))}
        <a href={source(k)}>Regras ↗</a>
      </div>
    </>
  );
  if (a === "estatisticas") {
    const data = await api<{
      total: number;
      frequencies: { number: number; frequency: number }[];
    }>(k + "/statistics");
    return (
      <>
        {title}
        <h2>Frequência em {data?.total || 0} concursos do acervo</h2>
        {k === "super-sete" && <p>Contagem das sete colunas em conjunto.</p>}
        {k === "federal" && (
          <p>Até cem bilhetes mais frequentes nos cinco prêmios principais.</p>
        )}
        <p>Números mais frequentes não têm mais chances no próximo sorteio.</p>
        {data?.total ? (
          <div className="panel info">
            {data.frequencies.map((t) => (
              <div key={t.number} className="flex gap-4 items-center">
                <b>{digits(k, t.number)}</b>
                <progress
                  max={
                    data.total *
                    (k === "super-sete" ? 7 : k === "dupla-sena" ? 2 : 1)
                  }
                  value={t.frequency}
                />
                {t.frequency}
              </div>
            ))}
          </div>
        ) : (
          <Empty />
        )}
      </>
    );
  }
  if (a === "historico") {
    const { cursor } = await searchParams;
    if (cursor && !/^[1-9]\d{0,7}$/.test(cursor)) notFound();
    const data = await api<{ items: Published[]; next: number | null }>(
      k + "/history?limit=20" + (cursor ? "&cursor=" + cursor : ""),
    );
    return (
      <>
        {title}
        <p>
          <a href={"/api/arquivo/" + k}>Baixar histórico de números · CSV</a>
        </p>
        {k === "federal" && (
          <p>
            O arquivo da CAIXA não inclui as extrações 5367 a 5375 e 5490 a
            5498.
          </p>
        )}
        <form action={"/" + k + "/busca"}>
          <label>
            Número do concurso{" "}
            <input
              name="numero"
              inputMode="numeric"
              pattern="[1-9][0-9]{0,7}"
              required
            />
          </label>
          <button className="check">Buscar</button>
        </form>
        {data?.items.length ? (
          data.items.map((t) => (
            <Link
              href={"/" + k + "/concurso/" + t.number}
              key={t.number}
              className="row"
            >
              <b>
                {t.number} · {date(t.date)}
              </b>
              {t.numbers.map((n) => digits(k, n)).join(" ") +
                " " +
                suffix(k, t.extra)}
            </Link>
          ))
        ) : (
          <Empty />
        )}
        {data?.next && (
          <Link href={"/" + k + "/historico?cursor=" + data.next}>
            Anteriores →
          </Link>
        )}
      </>
    );
  }
  if (a === "busca") {
    const { numero } = await searchParams;
    if (!numero || !/^[1-9]\d{0,7}$/.test(numero)) notFound();
    const { redirect } = await import("next/navigation");
    redirect("/" + k + "/concurso/" + numero);
  }
  if (a && (a !== "concurso" || !b || !/^[1-9]\d{0,7}$/.test(b))) notFound();
  const d = await api<Published>(k + (b ? "/draws/" + b : "/latest"));
  if (!d && b) notFound();
  if (!d)
    return (
      <>
        {title}
        <Empty />
      </>
    );
  return (
    <>
      {title}
      <Card d={d} />
      <Updated d={d} />
      <h2>Premiação · Concurso {d.number}</h2>
      <div className="panel info">
        {d.date < "1994-07-01" && (
          <p>
            Valores históricos anteriores ao Real. Consulte a fonte para a moeda
            da época.
          </p>
        )}
        <table>
          <thead>
            <tr>
              <th>
                {k === "federal"
                  ? "Prêmio"
                  : k === "mais-milionaria"
                    ? "Acertos + trevos"
                    : "Acertos"}
              </th>
              <th>Ganhadores</th>
              <th>Por aposta</th>
            </tr>
          </thead>
          <tbody>
            {d.tiers.map((t) => (
              <tr key={t.tier}>
                <td>{t.hits}</td>
                <td>{t.winners?.toLocaleString("pt-BR") ?? "—"}</td>
                <td>{t.winners || k === "federal" ? money(t.cents) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.city && <p>Faixa principal · {d.city}</p>}
        <p>Arrecadação · {money(d.revenue)}</p>
        <p>Acumulado para o próximo concurso · {money(d.accumulated)}</p>
      </div>
      <h2>Confira este concurso</h2>
      <Tools fixed prob={false} initial={k} records={[d]} />
    </>
  );
}

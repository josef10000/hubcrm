"use client";
import { useEffect, useState } from "react";
import {
  games,
  keys,
  minimum,
  chance,
  digits,
  months,
  type Game,
} from "./games";
import { date } from "../packages/shared";
import type { Published } from "./data";
type Bet = { key: Game; nums: number[]; bonus: number[]; team: string };
const storage = "sorte-jogos-v1";
const normalize = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();
const toggle = (a: number[], n: number) =>
  a.includes(n) ? a.filter((x) => x !== n) : [...a, n].sort((x, y) => x - y);
export function Tools({
  records,
  prob,
  initial,
  fixed = false,
}: {
  records: Published[];
  prob: boolean;
  initial: Game;
  fixed?: boolean;
}) {
  const [key, setKey] = useState(initial),
    [nums, set] = useState<number[]>([]),
    [bonus, extra] = useState<number[]>([]),
    [team, name] = useState(""),
    [checked, show] = useState(false),
    [amount, count] = useState(minimum(initial)),
    [t, trevos] = useState(2),
    [saved, save] = useState<Bet[]>([]),
    [msg, say] = useState("");
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem(storage) || "[]");
      if (Array.isArray(a)) save(a);
    } catch {
      say("Armazenamento local indisponível.");
    }
  }, []);
  function persist(a: Bet[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(a));
      save(a);
      say("Lista atualizada neste aparelho.");
    } catch {
      say("Não foi possível salvar neste aparelho.");
    }
  }
  function reset(k: Game) {
    setKey(k);
    set([]);
    extra([]);
    name("");
    show(false);
    count(minimum(k));
    say("");
  }
  const g = games[key],
    min = minimum(key),
    d = records.find((x) => x.game === key),
    fed = key === "federal",
    million = key === "mais-milionaria",
    super7 = key === "super-sete",
    day = key === "dia-de-sorte",
    time = key === "timemania";
  const ok =
    nums.length >= min &&
    (!million || bonus.length >= 2) &&
    (!day || bonus.length === 1) &&
    (!time || !!normalize(team));
  const matches = (a: number[]) =>
    nums.filter((v, i) => (super7 ? a[i] === v : a.includes(v))).length;
  const bet = { key, nums, bonus, team };
  return (
    <section className={"panel info " + key}>
      <label>
        Modalidade
        <select
          disabled={fixed}
          value={key}
          onChange={(e) => reset(e.target.value as Game)}
        >
          {keys.map((k) => (
            <option key={k} value={k}>
              {games[k].label}
            </option>
          ))}
        </select>
      </label>
      {prob ? (
        fed ? (
          <p>
            Chance do 1º prêmio por série, conforme a extração. Quarta · 1 em
            92.000. Sábado · 1 em 96.000. Milionária · 1 em 84.000. Natal · 1 em
            85.000. Confira a emissão no bilhete.
          </p>
        ) : (
          <>
            <label>
              Números marcados
              <select value={amount} onChange={(e) => count(+e.target.value)}>
                {Array.from({ length: g.max - min + 1 }, (_, i) => (
                  <option key={i}>{min + i}</option>
                ))}
              </select>
            </label>
            {million && (
              <label>
                Trevos
                <select value={t} onChange={(e) => trevos(+e.target.value)}>
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            <h2 aria-live="polite">
              1 em{" "}
              {chance(key, amount, t).toLocaleString("pt-BR", {
                maximumFractionDigits: 2,
              })}
            </h2>
            <p>
              Chance aproximada por sorteio de acertar {g.size} números
              {million
                ? " e os dois trevos"
                : super7
                  ? " nas respectivas colunas"
                  : ""}
              .
            </p>
          </>
        )
      ) : d ? (
        <>
          <h2>
            Concurso {d.number} · {date(d.date)}
          </h2>
          <div onChange={() => show(false)}>
            {fed || super7 ? (
              <label>
                {fed
                  ? "Número do bilhete (5 ou 6 dígitos)"
                  : "Jogo simples · um dígito por coluna, na ordem"}
                <input
                  inputMode="numeric"
                  value={nums.join("")}
                  maxLength={fed ? 6 : 7}
                  onChange={(e) =>
                    set(e.target.value.replace(/\D/g, "").split("").map(Number))
                  }
                />
              </label>
            ) : (
              <>
                <p>
                  Marque {min === g.max ? min : min + " a " + g.max} números.
                </p>
                <div className="pick">
                  {Array.from(
                    { length: g.pool },
                    (_, i) => i + Number(key !== "lotomania"),
                  ).map((n) => (
                    <button
                      key={n}
                      disabled={nums.length === g.max && !nums.includes(n)}
                      aria-pressed={nums.includes(n)}
                      onClick={() => {
                        show(false);
                        set(toggle(nums, n));
                      }}
                    >
                      {digits(key, n)}
                    </button>
                  ))}
                </div>
              </>
            )}
            {million && (
              <>
                <p>Escolha de 2 a 6 trevos</p>
                <div className="pick">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      aria-pressed={bonus.includes(n)}
                      onClick={() => {
                        show(false);
                        extra(toggle(bonus, n));
                      }}
                    >
                      ♣ {n}
                    </button>
                  ))}
                </div>
              </>
            )}
            {day && (
              <label>
                Mês da Sorte
                <select
                  value={bonus[0] || 0}
                  onChange={(e) =>
                    extra(+e.target.value ? [+e.target.value] : [])
                  }
                >
                  <option value="0">Escolha o mês</option>
                  {months.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {time && (
              <label>
                Time do Coração · nome e UF como no bilhete
                <input
                  value={team}
                  maxLength={80}
                  onChange={(e) => name(e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="flex gap-5 items-center flex-wrap">
            <button
              className="check"
              disabled={!ok || (fed && nums.length < 5)}
              onClick={() => show(true)}
            >
              Conferir · {nums.length} marcados
            </button>
            <button
              disabled={!ok || (fed && nums.length < 5)}
              onClick={() =>
                persist([
                  bet,
                  ...saved.filter(
                    (b) => JSON.stringify(b) !== JSON.stringify(bet),
                  ),
                ])
              }
            >
              Salvar jogo
            </button>
            <button onClick={() => reset(key)}>Limpar</button>
          </div>
          {checked && (
            <h2 role="status">
              {fed ? (
                (d.numbers.includes(+nums.join(""))
                  ? d.numbers.indexOf(+nums.join("")) + 1 + "º prêmio"
                  : "Fora dos cinco prêmios principais") +
                " · Consulte as demais faixas na CAIXA"
              ) : (
                <>
                  {matches(d.numbers)}{" "}
                  {matches(d.numbers) === 1 ? "acerto" : "acertos"}
                  {key === "dupla-sena" &&
                    " no 1º · " + matches(d.extra as number[]) + " no 2º"}
                  {million &&
                    " · Trevos certos — " +
                      bonus.filter((x) => (d.extra as number[]).includes(x))
                        .length}
                  {day &&
                    (d.extra === null
                      ? " · Mês pendente"
                      : bonus[0] === d.extra
                        ? " · Mês certo"
                        : " · Mês diferente")}
                  {time &&
                    (normalize(team) === normalize(String(d.extra))
                      ? " · Time certo"
                      : " · Verifique o time sorteado — " + d.extra)}
                </>
              )}
            </h2>
          )}
          <h2>Meus jogos</h2>
          <p>
            Salvos apenas neste navegador. Selecione para conferir neste
            concurso.
          </p>
          <p role="status">{msg}</p>
          {saved.map(
            (b, i) =>
              b.key === key && (
                <div className="row" key={i}>
                  <button
                    onClick={() => {
                      set(b.nums);
                      extra(b.bonus);
                      name(b.team);
                      show(true);
                    }}
                  >
                    {b.nums
                      .map((n) => (fed ? n : digits(key, n)))
                      .join(fed ? "" : " ")}{" "}
                    {day ? months[b.bonus[0] - 1] : b.team || b.bonus.join(" ")}
                  </button>
                  <button onClick={() => persist(saved.filter((x) => x !== b))}>
                    Excluir
                  </button>
                </div>
              ),
          )}
        </>
      ) : (
        <p>Concurso indisponível.</p>
      )}
    </section>
  );
}

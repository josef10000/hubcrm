"use client";
import { useState } from "react";
import {
  games,
  keys,
  odds,
  hits,
  type Game,
} from "../../../packages/lottery-engine";
import { pad, date } from "../../../packages/shared";
import type { Published } from "./data";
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
    [amount, count] = useState<number>(games[key].size),
    [checked, show] = useState(false);
  const g = games[key],
    d = records.find((t) => t.game === key);
  const matches = d && checked ? hits(key, nums, d.numbers) : [];
  return (
    <section className={"panel info " + key}>
      <label>
        Modalidade
        <select
          disabled={fixed}
          value={key}
          onChange={(e) => {
            const k = e.target.value as Game;
            setKey(k);
            count(games[k].size);
            set([]);
            show(false);
          }}
        >
          {keys.map((k) => (
            <option key={k} value={k}>
              {games[k].label}
            </option>
          ))}
        </select>
      </label>
      {prob ? (
        <>
          <label>
            Números marcados
            <select value={amount} onChange={(e) => count(+e.target.value)}>
              {Array.from({ length: g.max - g.size + 1 }, (_, i) => (
                <option key={i}>{g.size + i}</option>
              ))}
            </select>
          </label>
          <h2 aria-live="polite">
            1 em{" "}
            {odds(key, amount).toLocaleString("pt-BR", {
              maximumFractionDigits: 2,
            })}
          </h2>
          <p>
            Chance aproximada de acertar todos os {g.size} números sorteados.
            Dividimos as combinações possíveis pelas combinações cobertas pelo
            seu jogo.
          </p>
        </>
      ) : d ? (
        <>
          <h2>
            Concurso {d.number} · {date(d.date)}
          </h2>
          <p>
            Marque de {g.size} a {g.max} números. Os dados ficam no navegador.
          </p>
          <div className="pick">
            {Array.from({ length: g.pool }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                disabled={nums.length === g.max && !nums.includes(n)}
                aria-pressed={nums.includes(n)}
                onClick={() => {
                  show(false);
                  set(
                    nums.includes(n)
                      ? nums.filter((v) => v !== n)
                      : [...nums, n],
                  );
                }}
              >
                {pad(n)}
              </button>
            ))}
          </div>
          <div className="flex gap-5 items-center flex-wrap">
            <button
              className="check"
              disabled={nums.length < g.size}
              onClick={() => show(true)}
            >
              Conferir · {nums.length} marcados
            </button>
            <button
              onClick={() => {
                set([]);
                show(false);
              }}
            >
              Limpar
            </button>
          </div>
          {checked && (
            <h2 role="status">
              {matches.length} {matches.length === 1 ? "acerto" : "acertos"}{" "}
              {matches.map(pad).join(" · ")}
            </h2>
          )}
        </>
      ) : (
        <p>Concurso indisponível para conferência.</p>
      )}
    </section>
  );
}

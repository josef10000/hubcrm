import { setDoc, type DocumentReference } from "firebase/firestore";
import type { FormEvent } from "react";
import {
  field,
  panel,
  type Publication,
  type Review,
} from "./distributionModel";
export function WeeklyReview({
  products,
  product,
  posts,
  week,
  today,
  reviews,
  busy,
  submit,
  recordRef,
}: {
  products: Map<string, string>;
  product: string;
  posts: Publication[];
  busy: boolean;
  submit: (
    event: FormEvent<HTMLFormElement>,
    action: (get: (name: string) => string) => Promise<void>,
  ) => void;
  recordRef: (name: string, id?: string) => DocumentReference;
  week: string;
  today: string;
  reviews: Review[];
}) {
  return (
    <section className={panel}>
      <h2>Revisão semanal · desde {week}</h2>
      {Array.from(products, ([id, name]) => {
        if (product && id !== product) return null;
        const recent = posts.filter(
          (p) =>
            p.product === id && p.published >= week && p.published <= today,
        );
        const top = [...recent]
          .filter((p) => (p.checkoutSales ?? p.sales ?? 0) > 0)
          .sort(
            (a, b) =>
              (b.checkoutSales ?? b.sales ?? 0) -
              (a.checkoutSales ?? a.sales ?? 0),
          )[0];
        const action = reviews.find((r) => r.product === id && r.week === week);
        return (
          <details key={id}>
            <summary>
              {name} ·{" "}
              {recent.length
                ? recent.length + " publicações"
                : "Sem divulgação registrada"}
            </summary>
            {top && (
              <p>
                Considerar nova versão ·{" "}
                <a href={top.url} target="_blank" rel="noreferrer">
                  {top.channel} · {top.profile} ↗
                </a>{" "}
                ({top.checkoutSales ?? top.sales} vendas)
              </p>
            )}
            {recent.map((p) => (
              <p key={p.id}>
                <a href={p.url} target="_blank" rel="noreferrer">
                  {p.channel} · {p.profile} ↗
                </a>
                {p.clicks != null &&
                p.clicks > 0 &&
                (p.checkoutSales ?? p.sales) === 0
                  ? " · Cliques sem vendas registradas"
                  : ""}
              </p>
            ))}
            <form
              onSubmit={(e) =>
                submit(e, async (get) =>
                  setDoc(
                    recordRef(
                      "weekly_actions",
                      encodeURIComponent(id).slice(0, 1000) + "_" + week,
                    ),
                    { product: id, week, action: get("action") },
                  ),
                )
              }
            >
              <input
                key={action?.action}
                className={field}
                required
                name="action"
                defaultValue={action?.action}
                placeholder="Próxima ação desta semana"
              />
              <button className="p-2" disabled={busy}>
                Salvar ação
              </button>
            </form>
          </details>
        );
      })}
    </section>
  );
}

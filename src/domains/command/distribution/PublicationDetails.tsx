import {
  collection,
  doc,
  updateDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";
import { field, panel, webUrl, type Publication } from "./distributionModel";
import type { FormEvent } from "react";
export function PublicationDetails({
  p,
  productName,
  org,
  canReadOrders,
  busy,
  save,
  submit,
}: {
  p: Publication;
  productName?: string;
  org: string;
  canReadOrders: boolean;
  busy: boolean;
  save: (action: () => Promise<void>) => Promise<void>;
  submit: (
    event: FormEvent<HTMLFormElement>,
    action: (get: (key: string) => string) => Promise<void>,
  ) => void;
}) {
  return (
    <details className={panel} key={p.id}>
      <summary>
        {p.channel} · {p.profile} · {p.published} · {productName}
      </summary>
      <a href={p.url} target="_blank" rel="noreferrer">
        Abrir publicação ↗
      </a>
      <p>
        Código para utm_content <code>{p.id}</code>
      </p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            const link = new URL(webUrl(String(data.get("destination"))));
            link.searchParams.set("utm_content", p.id);
            link.searchParams.set("utm_source", p.channel.toLowerCase());
            link.searchParams.set("utm_medium", "organic");
            link.searchParams.set("utm_campaign", p.product);
            await navigator.clipboard.writeText(link.href);
            toast.success("Link de divulgação copiado.");
          } catch {
            toast.error("Não foi possível copiar o link de divulgação.");
          }
        }}
      >
        <input
          className={field}
          type="url"
          required
          name="destination"
          placeholder="Destino da divulgação"
        />
        <button>Copiar link rastreado</button>
      </form>
      {canReadOrders && (
        <div>
          <button
            disabled={busy}
            onClick={() =>
              void save(async () => {
                const orders = await getDocs(
                  query(
                    collection(db, "organizations", org, "orders"),
                    where("attribution.utmContent", "==", p.id),
                  ),
                );
                const checkoutSales = orders.docs.filter(
                  (order) =>
                    order.get("status") === "paid" &&
                    order.get("offerId") === p.product,
                ).length;
                await updateDoc(
                  doc(db, "organizations", org, "content_publications", p.id),
                  { checkoutSales, checkoutChecked: new Date().toISOString() },
                );
              })
            }
          >
            Consultar vendas no checkout
          </button>
          {p.checkoutChecked && (
            <p>
              Checkout · {p.checkoutSales} pagas ·{" "}
              {new Date(p.checkoutChecked).toLocaleString("pt-BR")}
            </p>
          )}
        </div>
      )}
      <p>
        {p.source
          ? p.source + " · " + new Date(p.updated).toLocaleString("pt-BR")
          : "Sem dados"}
      </p>
      <form
        key={p.updated}
        className="flex flex-wrap gap-2"
        onSubmit={(e) =>
          submit(e, async (get) => {
            const count = (k: string) =>
              get(k) === "" ? null : Number(get(k));
            await updateDoc(
              doc(db, "organizations", org, "content_publications", p.id),
              {
                views: count("views"),
                visits: count("visits"),
                clicks: count("clicks"),
                sales: count("sales"),
                source: get("source"),
                updated: new Date().toISOString(),
              },
            );
          })
        }
      >
        {(
          [
            ["views", "Visualizações"],
            ["visits", "Visitas"],
            ["clicks", "Cliques"],
            ["sales", "Vendas"],
          ] as const
        ).map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              className={field + " block w-28"}
              type="number"
              min="0"
              name={k}
              defaultValue={p[k] ?? ""}
            />
          </label>
        ))}
        <label>
          Fonte
          <input
            className={field + " block"}
            required
            name="source"
            defaultValue={p.source}
            placeholder="Ex.: Instagram Insights"
          />
        </label>
        <button disabled={busy}>Salvar métricas</button>
      </form>
    </details>
  );
}

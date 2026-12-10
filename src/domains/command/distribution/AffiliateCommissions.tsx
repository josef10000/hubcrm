import { setDoc, updateDoc, type DocumentReference } from "firebase/firestore";
import type { FormEvent } from "react";
import {
  field,
  panel,
  stages,
  webUrl,
  type Publication,
  type Commission,
} from "./distributionModel";
import { HubSelect } from '@/shared/components/HubSelect';
export function AffiliateCommissions({
  products,
  product,
  posts,
  commissions,
  busy,
  submit,
  save,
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
  commissions: Commission[];
  save: (action: () => Promise<void>) => Promise<void>;
}) {
  return (
    <section className={panel}>
      <h2>Comissões de afiliados</h2>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) =>
          submit(e, async (get) => {
            const key = product || "affiliate:" + get("affiliate");
            await setDoc(recordRef("affiliate_commissions"), {
              product: key,
              platform: get("platform"),
              url: webUrl(get("link")),
              cents: Math.round(Number(get("amount")) * 100),
              status: get("stage"),
              publication: get("post"),
            });
          })
        }
      >
        {!product && (
          <input
            required
            className={field}
            name="affiliate"
            placeholder="Nome do produto afiliado"
          />
        )}
        <input
          className={field}
          required
          name="platform"
          placeholder="Plataforma"
        />
        <input
          className={field}
          required
          type="url"
          name="link"
          placeholder="Link de afiliação"
        />
        <input
          className={field}
          required
          type="number"
          min=".01"
          step=".01"
          name="amount"
          placeholder="Comissão em R$"
        />
        <HubSelect className={field} name="stage">
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </HubSelect>
        <HubSelect className={field} name="post">
          <option value="">Origem desconhecida</option>
          {posts
            .filter((p) => p.product === product)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.channel} · {p.profile} · {p.published}
              </option>
            ))}
        </HubSelect>
        <button disabled={busy}>Registrar comissão</button>
      </form>
      {commissions
        ?.filter((c) => !product || product === c.product)
        .map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3">
            <a href={c.url} target="_blank" rel="noreferrer">
              {products.get(c.product)} · {c.platform} ↗
            </a>
            <span>
              {(c.cents / 100).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            </span>
            {c.publication && posts.find(p=>p.id===c.publication) && <a href={posts.find(p=>p.id===c.publication)?.url} target="_blank" rel="noreferrer">Publicação de origem ↗</a>}
                <HubSelect
              aria-label="Situação da comissão"
              className={field}
              disabled={busy}
              value={c.status}
              onChange={(e) =>
                void save(() =>
                  updateDoc(recordRef("affiliate_commissions", c.id), {
                    status: e.target.value,
                  }),
                )
              }
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </HubSelect>
          </div>
        ))}
    </section>
  );
}

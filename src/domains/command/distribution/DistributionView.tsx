import { PerformanceTable } from "./PerformanceTable";
import { AffiliateCommissions } from "./AffiliateCommissions";
import { WeeklyReview } from "./WeeklyReview";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { collection, doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usePermissions } from "@auth";
import { useCRM } from "@crm";
import { toast } from "sonner";

import {
  field,
  panel,
  date,
  useRecords,
  webUrl,
  type Publication,
  type Commission,
  type Review,
} from "./distributionModel";
import { PublicationDetails } from "./PublicationDetails";
import { HubSelect } from '@/shared/components/HubSelect';
export default function DistributionView({ org }: { org: string }) {
  const [params] = useSearchParams();
  const { offers } = useCRM();
  const { hasPermission } = usePermissions();
  const publications = useRecords<Publication>(org, "content_publications");
  const commissions = useRecords<Commission>(org, "affiliate_commissions");
  const reviews = useRecords<Review>(org, "weekly_actions");
  const [product, setProduct] = useState(params.get("product") || "");
  const [niche, setNiche] = useState("");
  const [profile, setProfile] = useState("");
  const [busy, setBusy] = useState(false);
  const today = date(new Date());
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = date(monday);
  const ref = (name: string, id?: string) =>
    id
      ? doc(db, "organizations", org, name, id)
      : doc(collection(db, "organizations", org, name));
  async function save(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      toast.success("Salvo.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  }
  function submit(
    e: FormEvent<HTMLFormElement>,
    action: (get: (name: string) => string) => Promise<void>,
  ) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    void save(async () => {
      await action((name) => String(data.get(name) ?? "").trim());
      form.reset();
    });
  }
  const posts = publications.rows ?? [];
  const products = new Map(offers.map((o) => [o.id, o.name]));
  for (const key of [
    product,
    ...posts.map((p) => p.product),
    ...(commissions.rows ?? []).map((c) => c.product),
  ])
    if (key && !products.has(key))
      products.set(key, key.replace(/^affiliate:/, ""));
  const visible = posts
    .filter(
      (p) =>
        (!params.get("creative") || p.creative === params.get("creative")) &&
        (!product || p.product === product) &&
        (!niche || p.niche === niche) &&
        (!profile || p.profile === profile),
    )
    .sort((a, b) => b.published.localeCompare(a.published));
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-5 text-slate-100">
      <Link to="/products">← Produtos</Link><Link className="ml-4 text-teal-300" to="/growth">Crescimento e jornada →</Link>
      <h1 className="text-3xl font-semibold">Distribuição e desempenho</h1>
      <label className="grid gap-1">
        Produto
        <HubSelect
          className={field}
          value={product}
          onChange={(e) => setProduct(e.target.value)}
        >
          <option value="">Todos os produtos</option>
          {Array.from(products, ([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </HubSelect>
      </label>
      {[publications, commissions, reviews].some((r) => r.error) ? (
        <p role="alert">
          Não foi possível carregar os registros da organização.
        </p>
      ) : [publications, commissions, reviews].some((r) => r.rows === null) ? (
        <p>Carregando registros…</p>
      ) : (
        <>
          {params.get("creative") && (
            <form
              className={panel}
              onSubmit={(e) =>
                submit(e, async (get) => {
                  if (!product) throw new Error("Selecione o produto.");
                  await setDoc(ref("content_publications"), {
                    product,
                    creative: params.get("creative"),
                    channel: get("channel"),
                    profile: get("profile"),
                    niche: get("niche"),
                    url: webUrl(get("url")),
                    published: get("published"),
                    views: null,
                    visits: null,
                    clicks: null,
                    sales: null,
                    source: "",
                    updated: "",
                  });
                })
              }
            >
              <h2>Registrar publicação · {params.get("title")}</h2>
              <div className="flex flex-wrap gap-2">
                <HubSelect className={field} name="channel">
                  {[
                    "Instagram",
                    "TikTok",
                    "YouTube",
                    "YouTube Shorts",
                    "Kwai",
                    "Pinterest",
                    "Blog",
                    "Outro",
                  ].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </HubSelect>
                <input
                  className={field}
                  name="profile"
                  placeholder="Perfil ou site"
                  required
                />
                <input
                  className={field}
                  name="niche"
                  placeholder="Nicho"
                  defaultValue={params.get("niche") || ""}
                />
                <input
                  className={field}
                  type="url"
                  name="url"
                  required
                  placeholder="URL da publicação"
                />
                <input
                  className={field}
                  type="date"
                  name="published"
                  required
                  max={today}
                  defaultValue={today}
                />
                <button disabled={busy}>Registrar</button>
              </div>
            </form>
          )}
          <section className={panel}>
            <h2>Resultados por publicação</h2>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["Nicho", niche, setNiche, posts.map((p) => p.niche)],
                  ["Perfil", profile, setProfile, posts.map((p) => p.profile)],
                ] as const
              ).map(([label, value, set, options]) => (
                <label key={label}>
                  {label}{" "}
                  <HubSelect
                    className={field}
                    value={value}
                    onChange={(e) => set(e.target.value)}
                  >
                    <option value="">Todos</option>
                    {[...new Set(options.filter(Boolean))].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </HubSelect>
                </label>
              ))}
            </div>
            <PerformanceTable posts={visible} />
            {!visible.length && <p>Nenhuma publicação neste filtro.</p>}
            {visible.map((p) => (
              <PublicationDetails
                key={p.id}
                p={p}
                productName={products.get(p.product)}
                org={org}
                canReadOrders={
                  offers.some((o) => o.id === p.product) &&
                  hasPermission("MANAGE_FINANCE")
                }
                busy={busy}
                save={save}
                submit={submit}
              />
            ))}
          </section>
          <WeeklyReview
            products={products}
            product={product}
            posts={posts}
            week={week}
            today={today}
            reviews={reviews.rows ?? []}
            busy={busy}
            submit={submit}
            recordRef={ref}
          />
          <AffiliateCommissions
            products={products}
            product={product}
            posts={posts}
            commissions={commissions.rows ?? []}
            busy={busy}
            submit={submit}
            save={save}
            recordRef={ref}
          />
        </>
      )}
    </main>
  );
}

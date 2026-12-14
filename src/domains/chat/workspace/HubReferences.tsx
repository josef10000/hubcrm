import { createContext, useContext, useMemo } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@auth";
import { useQuery } from "@tanstack/react-query";
import { AgentsContext } from "./OfficeAvatar";
export const collections = {
  produto: "offers",
  ideia: "ideas",
  criativo: "hubads_creatives",
  funil: "funnels",
} as const;
export type Kind = keyof typeof collections | "agente";
export interface HubRef {
  kind: Kind;
  id: string;
  name: string;
}
export function referencePath(ref: HubRef) {
  const id = encodeURIComponent(ref.id);
  return {
    produto: "/products?offerId=" + id,
    ideia: "/ideas-studio?ideaId=" + id,
    criativo: "/hub-ads?creativeId=" + id,
    funil: "/funnels/" + id,
    agente: "/chat?agentId=" + id,
  }[ref.kind];
}
export type Preview = {
  title: string;
  detail: string;
  path: string;
  actions?: React.ReactNode;
};
export const PreviewContext = createContext<(preview: Preview) => void>(
  () => {},
);
export function ReferenceButton({ item }: { item: HubRef }) {
  const open = useContext(PreviewContext);
  const { userProfile } = useAuth();
  return (
    <button
      type="button"
      className="font-semibold text-teal-500 underline"
      onClick={async () => {
        const org = userProfile?.orgId;
        if (!org) return;
        let detail =
          item.kind === "agente" ? "Conversa direta com o agente." : "";
        if (item.kind !== "agente") {
          try {
            const snap = await getDoc(
              doc(db, "organizations", org, collections[item.kind], item.id),
            );
            const data = snap.data();
            detail = data && !(item.kind === "ideia" && data.trashedAt)
              ? String(
                  data.body ||
                    data.description ||
                    data.headline ||
                    data.name ||
                    data.title ||
                    item.name,
                )
              : "Registro indisponível.";
          } catch {
            detail = "Não foi possível carregar a prévia.";
          }
        }
        open({ title: item.name, detail, path: referencePath(item) });
      }}
    >
      @{item.name}
    </button>
  );
}
export function ReferenceOptions({
  org,
  query,
  select,
}: {
  org: string;
  query: string;
  select: (ref: HubRef) => void;
}) {
  const { user } = useAuth();
  const agents = useContext(AgentsContext);
  const catalog = useQuery({
    queryKey: ["chat-reference-options", org, user?.uid],
    enabled: Boolean(org && user),
    staleTime: 60000,
    queryFn: async () => {
      const results = await Promise.allSettled(
        Object.entries(collections).map(async ([kind, path]) => {
          const snap = await getDocs(
            collection(db, "organizations", org, path),
          );
          return snap.docs
            .filter((d) => kind !== "ideia" || !d.get("trashedAt"))
            .filter((d) => kind !== "criativo" || d.get("origin") === "own")
            .map((d) => ({
              kind: kind as Kind,
              id: d.id,
              name: String(d.get("name") || d.get("title") || d.id),
            }));
        }),
      );
      return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    },
  });
  const items = useMemo(
    () => [
      ...agents.map((a) => ({
        kind: "agente" as const,
        id: a.id,
        name: a.name,
      })),
      ...(catalog.data ?? []),
    ],
    [agents, catalog.data],
  );
  return (
    <>
      {items
        .filter((i) =>
          (i.name + " " + i.kind)
            .toLocaleLowerCase()
            .includes(query.toLocaleLowerCase()),
        )
        .slice(0, 25)
        .map((i) => (
          <button
            type="button"
            key={i.kind + i.id}
            onClick={() => select(i)}
            className="block w-full px-3 py-2 text-left hover:bg-teal-500/10"
          >
            {i.name} <small>{i.kind}</small>
          </button>
        ))}
    </>
  );
}

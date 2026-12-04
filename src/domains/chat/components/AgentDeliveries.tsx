import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usePermissions } from "@auth";

interface Delivery {
  id: string;
  title: string;
  status: string;
}
const statusLabels: Record<string, string> = {
  pending: "Para revisar",
  approved: "Aprovada",
  rejected: "Rejeitada",
};
export function AgentDeliveries({ org, chat }: { org: string; chat: string }) {
  const { hasPermission } = usePermissions();
  const allowed = hasPermission("MANAGE_SETTINGS");
  const [params] = useSearchParams();
  const message =
    params.get("chatId") === chat ? params.get("messageId") : null;
  const [origin, setOrigin] = useState("");
  const [items, setItems] = useState<Delivery[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!allowed) return;
    const source = query(
      collection(db, "organizations", org, "operation_approvals"),
      where("chatId", "==", chat),
    );
    return onSnapshot(
      source,
      (snapshot) => {
        setFailed(false);
        setItems(
          snapshot.docs.map((item) => ({
            id: item.id,
            title: item.get("title"),
            status: item.get("status"),
          })),
        );
      },
      () => setFailed(true),
    );
  }, [org, chat, allowed]);
  useEffect(() => {
    let current = true;
    setOrigin("");
    if (message && !message.includes("/"))
      void getDoc(
        doc(db, "organizations", org, "chats", chat, "messages", message),
      )
        .then((row) => {
          if (current)
            setOrigin(
              row.exists() && !row.get("isDeleted")
                ? row.get("text") || "Mensagem com anexo"
                : "Mensagem indisponível",
            );
        })
        .catch(() => {
          if (current) setOrigin("Não foi possível abrir a mensagem.");
        });
    return () => {
      current = false;
    };
  }, [org, chat, message]);
  if (!allowed || (!items.length && !origin && !failed)) return null;
  return (
    <div className="max-h-36 overflow-auto px-4 py-2 text-sm">
      {origin && <blockquote>Pedido original · {origin}</blockquote>}
      {failed && <span>Não foi possível carregar as entregas.</span>}
      {!!items.length && (
        <details>
          <summary>Entregas desta conversa ({items.length})</summary>
          {items.map((item) => (
            <Link
              key={item.id}
              className="block py-1 text-teal-400"
              to={"/operation-desk?review=" + encodeURIComponent(item.id)}
            >
              {item.title} · {statusLabels[item.status]}
            </Link>
          ))}
        </details>
      )}
    </div>
  );
}

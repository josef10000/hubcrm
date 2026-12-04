import { useState, useEffect, useContext } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PreviewContext } from "./HubReferences";
import { ReviewActions } from "./ReviewActions";
import type { Chat } from "@/types/chat.types";
export function AttentionInbox({
  org,
  chats,
  uid,
  onSelect,
}: {
  org: string;
  chats: Chat[];
  uid: string;
  onSelect: (id: string) => void;
}) {
  const open = useContext(PreviewContext);
  const [rows, setRows] = useState<
    | {
        id: string;
        title: string;
        detail: string;
        path: string;
        pending: boolean;
      }[]
    | null
  >(null);
  const [error, setError] = useState(false);
  useEffect(
    () =>
      onSnapshot(
        query(
          collection(db, "organizations", org, "operation_approvals"),
          where("status", "in", ["pending", "rejected"]),
        ),
        (snap) => {
          setError(false);
          setRows(
            snap.docs.map((d) => ({
              id: d.id,
              pending: d.get("status") === "pending",
              title: d.get("title"),
              detail: [d.get("detail"), d.get("decisionNote")]
                .filter(Boolean)
                .join("\n"),
              path: d.get("targetPath") || "",
            })),
          );
        },
        () => setError(true),
      ),
    [org],
  );
  const directed = chats.filter(
    (c) =>
      c.unreadMentions?.[uid] > 0 ||
      (c.agentId &&
        c.unreadCount?.[uid] > 0 &&
        c.lastMessage?.text.includes("?")),
  );
  return (
    <details className="mx-3 my-1 max-h-48 overflow-auto text-sm">
      <summary className="cursor-pointer py-2">
        Precisa de mim {rows && "(" + (rows.length + directed.length) + ")"}
      </summary>
      {directed.map((c) => (
        <button
          className="block py-2"
          key={c.id}
          onClick={() => onSelect(c.id)}
        >
          {c.name} · {c.lastMessage?.text}
        </button>
      ))}
      {error
        ? "Falha ao carregar revisões."
        : rows === null
          ? "Carregando…"
          : !rows.length
            ? "Nenhuma aprovação pendente."
            : rows.map((r) => (
                <button
                  className="block py-2"
                  key={r.id}
                  onClick={() =>
                    open({
                      ...r,
                      actions: r.pending ? (
                        <ReviewActions key={r.id} org={org} id={r.id} />
                      ) : undefined,
                    })
                  }
                >
                  {r.title} · {r.pending ? "Para revisar" : "Ajuste solicitado"}
                </button>
              ))}
    </details>
  );
}

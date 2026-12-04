import { useContext,useEffect, useState } from "react";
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

import {PreviewContext} from '../workspace/HubReferences';
import {ReviewActions} from '../workspace/ReviewActions';
import {useCRM} from '@crm';
interface Delivery {
  detail:string; path:string; productId:string; agentId:string;version:string;note:string;
  id: string;
  title: string;
  status: string;
}
const statusLabels: Record<string, string> = {
  pending: "Para revisar",
  approved: "Aprovada",
  rejected: "Devolvida",
};
export function AgentDeliveries({ org, chat }: { org: string; chat: string }) {
  const open=useContext(PreviewContext); const {offers}=useCRM();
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
            detail:item.get("detail")||"",path:item.get("targetPath")||"",productId:item.get("productId")||"",agentId:item.get("agentId")||"",version:String(item.get("version")||item.id.slice(-6)),note:item.get("decisionNote")||"",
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
            <button key={item.id} className="block py-2 text-left text-teal-500" onClick={()=>open({title:item.title,detail:[offers.find(o=>o.id===item.productId)?.name, item.agentId, 'Versão '+item.version,item.detail,item.note].filter(Boolean).join('\n'),path:item.path,actions:item.status==='pending'?<ReviewActions key={item.id} org={org} id={item.id}/>:undefined})}>{item.title} · {statusLabels[item.status]} <small>Ver entrega</small></button>
          ))}
        </details>
      )}
    </div>
  );
}

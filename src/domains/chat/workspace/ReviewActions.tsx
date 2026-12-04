import { useState } from "react";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@auth";
import { toast } from "sonner";
export function ReviewActions({ org, id }: { org: string; id: string }) {
  const { user } = useAuth();
  const [note, setNote] = useState("");
  const [state, setState] = useState<"ready" | "busy" | "done">("ready");
  async function decide(status: "approved" | "rejected") {
    if (!user || state !== "ready") return;
    if (status === "rejected" && !note.trim()) {
      toast.error("Descreva o ajuste solicitado.");
      return;
    }
    setState("busy");
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "organizations", org, "operation_approvals", id);
        const record = await tx.get(ref);
        if (record.get("status") !== "pending")
          throw new Error("Esta entrega já foi revisada.");
        tx.update(ref, {
          status,
          decisionNote: note.trim(),
          decidedBy: user.uid,
          decidedAt: Date.now(),
        });
      });
      setState("done");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao salvar.");
      setState("ready");
    }
  }
  return state === "done" ? (
    <p>Decisão registrada.</p>
  ) : (
    <div className="grid gap-2">
      <textarea
        placeholder="Comentário sobre esta versão"
        aria-label="Comentário sobre esta versão"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button
        disabled={state === "busy"}
        onClick={() => void decide("approved")}
      >
        Aprovar
      </button>
      <button
        disabled={state === "busy"}
        onClick={() => void decide("rejected")}
      >
        Pedir ajuste
      </button>
    </div>
  );
}

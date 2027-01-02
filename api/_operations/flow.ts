import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "../_utils/firebase.js";
import { configRef, orgRef } from "./store.js";
import { OperationsError, parseInput } from "./errors.js";
import {
  command,
  apply,
  emptyBoard,
  type Board,
} from "../../src/shared/operations/flow.js";
export async function flow(
  org: string,
  uid: string,
  body: Record<string, unknown>,
) {
  const ref = orgRef(org).collection("operations").doc("flow1");
  if (body.mode === "models") {
    const key = process.env.ADAPTION_API_KEY;
    if (!key || process.env.ADAPTION_ORG_ID !== org)
      return { configured: false, models: [] };
    try {
      const r = await fetch(
        "https://api.prod.adaptionlabs.ai/api/v1/models?type=hosted",
        {
          headers: { Authorization: "Bearer " + key },
          signal: AbortSignal.timeout(8000),
          redirect: "error",
        },
      );
      if (!r.ok) throw Error();
      const list = z
        .object({ data: z.array(z.object({ id: z.string().max(180) })) })
        .parse(await r.json());
      return { configured: true, models: list.data.map((m) => m.id) };
    } catch {
      throw new OperationsError(
        502,
        "catalog",
        "Catálogo indisponível. Confira a chave e a conexão.",
      );
    }
  }
  if (body.mode === "read") return (await ref.get()).data() ?? emptyBoard();
  const c = parseInput(command, body.command);
  const log = orgRef(org).collection("operationEvents").doc();
  const id = randomUUID();
  return db.runTransaction(async (tx) => {
    const b = ((await tx.get(ref)).data() ?? emptyBoard()) as Board;
    if (body.revision !== b.revision)
      throw new OperationsError(
        409,
        "conflict",
        "Outra sessão atualizou o painel. Recarregue antes de continuar.",
      );
    const cfg = (await tx.get(configRef(org))).data();
    const now = Date.now();
    let next: Board;
    try {
      next = apply(
        b,
        c,
        now,
        id,
        !!(cfg?.policy?.paused || cfg?.secretsEmergency),
      );
    } catch (e) {
      throw new OperationsError(409, "flow_state", (e as Error).message);
    }
    if (Buffer.byteLength(JSON.stringify(next)) > 780000)
      throw new OperationsError(
        413,
        "size",
        "Limite de espaço da esteira atingido.",
      );
    tx.set(ref, next);
    tx.set(log, {
      action: "flow_" + (c.action === "decision" ? c.decision : c.action),
      actor: uid,
      entityId: "id" in c ? c.id : c.action === "create" ? id : "flow",
      atMs: now,
    });
    if (
      c.action === "project" ||
      c.action === "decision" ||
      c.action === "review"
    )
      tx.set(ref.collection("history").doc(String(next.revision)), {
        ...c,
        uid,
        at: now,
      });
    return next;
  });
}

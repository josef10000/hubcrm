import { hosted, probe, reserve } from "./adaption.js";
import { createHash, randomUUID } from "node:crypto";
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

  if (body.mode === "history") {
    const id = parseInput(z.string().uuid(), body.id);
    const snapshot = await ref
      .collection("history")
      .where("id", "==", id)
      .limit(100)
      .get();
    return snapshot.docs
      .map((doc) => {
        const { at, decision, reason, brief, evidence } = doc.data();
        return { at, decision, reason, brief, evidence };
      })
      .sort((a, b) => b.at - a.at);
  }
  const lab = orgRef(org).collection("operations").doc("adaptionLab");
  type Sample = {
    id: string;
    model: string;
    at: number;
    state: string;
    ms?: number;
    tokens?: number | null;
  };
  if (body.mode === "lab")
    return {
      samples: (await lab.get()).data()?.samples ?? [],
      configured: Boolean(
        process.env.ADAPTION_API_KEY && process.env.ADAPTION_ORG_ID === org,
      ),
    };
  if (body.mode === "models" || body.mode === "probe") {
    const key = process.env.ADAPTION_API_KEY;
    if (!key || process.env.ADAPTION_ORG_ID !== org) {
      if (body.mode === "models") return { configured: false, models: [] };
      throw new OperationsError(
        409,
        "config",
        "Configure a chave no servidor.",
      );
    }
    const models = await hosted(key);
    if (body.mode === "models") return { configured: true, models };
    const { model, id } = parseInput(
      z.object({
        model: z.string(),
        id: z.string().uuid(),
        consent: z.literal(true),
      }),
      body,
    );
    if (!models.includes(model))
      throw new OperationsError(400, "model", "Atualize o catálogo.");
    await db.runTransaction(async (tx) => {
      const cfg = (await tx.get(configRef(org))).data();
      const samples: Sample[] = (await tx.get(lab)).data()?.samples ?? [];
      const at = Date.now();
      reserve(
        samples,
        id,
        at,
        !!(cfg?.policy?.paused || cfg?.secretsEmergency),
      );
      tx.set(lab, {
        samples: [{ id, model, at, state: "pending" }, ...samples.slice(0, 49)],
      });
    });
    let update: Partial<Sample> = { state: "error" };
    try {
      const result = await probe(key, model);
      update = {
        state: result.ok ? "ok" : "unexpected",
        ms: result.ms,
        tokens: result.tokens,
      };
    } finally {
      await db.runTransaction(async (tx) => {
        const samples: Sample[] = (await tx.get(lab)).data()?.samples ?? [];
        tx.set(lab, {
          samples: samples.map((s) => (s.id === id ? { ...s, ...update } : s)),
        });
      });
    }
    return update;
  }
  if (body.mode === "copy") {
    const part = parseInput(z.enum(["missions", "team", "costs"]), body.part);
    return { content: (await ref.get()).data()?.copies?.[part] ?? null };
  }
  if (body.mode === "read")
    return { ...((await ref.get()).data() ?? emptyBoard()), copies: {} };
  const c = parseInput(command, body.command);
  const log = orgRef(org).collection("operationEvents").doc();
  const id = randomUUID();
  return db.runTransaction(async (tx) => {
    const b = ((await tx.get(ref)).data() ?? emptyBoard()) as Board;
    if (c.action === "backup") {
      const before = b.copies[c.key];
      const hash = before
        ? createHash("sha256").update(before).digest("hex")
        : null;
      if (body.mode !== "sync" || body.base !== hash)
        throw new OperationsError(
          409,
          "conflict",
          "Cópia atualizada em outro dispositivo.",
        );
    } else if (body.revision !== b.revision)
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
    if (c.action === "backup") next.revision = b.revision;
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
    return c.action === "backup" ? { ok: true } : { ...next, copies: {} };
  });
}

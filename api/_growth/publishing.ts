import {emit20} from '../_operations/events20.js';
import { held } from "../../src/shared/operations/shield.js";
import { recordReceipt } from "../_operations/shield.js";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "../_utils/firebase.js";
import { orgRef, readCredential } from "../_operations/store.js";
import { OperationsError, parseInput } from "../_operations/errors.js";
import {
  publicationSchema,
  channels,
} from "../../src/shared/growth/contracts.js";
import { keyOf } from "./ingestion.js";

export async function queuePublication(orgId: string, input: unknown) {
  const publication = parseInput(publicationSchema, input),
    root = orgRef(orgId);
  if (publication.scheduledAt < Date.now() - 60000)
    throw new OperationsError(
      400,
      "invalid_schedule",
      "Escolha uma data futura.",
    );
  if (
    publication.mode === "paid" &&
    (publication.dailyBudgetCents <= 0 || publication.format !== "campaign")
  )
    throw new OperationsError(
      400,
      "paid_budget",
      "Campanhas pagas exigem orçamento diário e formato de campanha.",
    );
  const ref = root.collection("growth_queue").doc(keyOf(publication.requestId));
  return db.runTransaction(async (tx) => {
    const [existing, connection, product, metadata] = await Promise.all([
      tx.get(ref),
      tx.get(
        root.collection("growth_connections").doc(publication.connectionId),
      ),
      tx.get(root.collection("offers").doc(publication.productId)),
      tx.get(root.collection("growth_products").doc(publication.productId)),
    ]);
    if (existing.exists) return { id: ref.id, duplicate: true };
    if (!connection.exists || !connection.get("enabled"))
      throw new OperationsError(
        400,
        "missing_connection",
        "Configure e habilite a conta do canal.",
      );
    const guard = connection.get("shield");
    if (held(guard)) throw new OperationsError(409, "shield_paused", "O Hub Shield suspendeu as publicações desta conta. Consulte Saúde e custos.");
    if (!product.exists && !metadata.exists)
      throw new OperationsError(
        400,
        "missing_product",
        "Produto não encontrado.",
      );
    if (connection.get("mode") !== publication.mode)
      throw new OperationsError(
        400,
        "mode_mismatch",
        "O tipo da publicação deve corresponder à conexão.",
      );
    const destination = new URL(publication.destination);
    destination.searchParams.set("utm_source", connection.get("channel"));
    destination.searchParams.set(
      "utm_medium",
      publication.mode === "paid" ? "paid" : "organic",
    );
    destination.searchParams.set("utm_campaign", publication.productId);
    destination.searchParams.set("utm_content", ref.id);
    tx.create(ref, {
      ...publication,
      shieldEpoch: guard?.epoch ?? 0,
      destination: destination.href,
      channel: connection.get("channel"),
      accountId: connection.get("accountId"),
      status: "queued",
      attempt: 0,
      createdAt: Date.now(),
    });
    return { id: ref.id, status: "queued" };
  });
}
export async function claimPublication(orgId: string, input: unknown) {
  const supported = parseInput(
    z.object({ channels: z.array(z.enum(channels)).min(1).max(8) }).strict(),
    input,
  ).channels;
  const root = orgRef(orgId),
    now = Date.now();
  const candidates = await root
    .collection("growth_queue")
    .where("status", "in", ["queued", "running"])
    .where("scheduledAt", "<=", now)
    .orderBy("scheduledAt")
    .limit(100)
    .get();
  for (const candidate of candidates.docs) {
    const claimed = await db.runTransaction(async (tx) => {
      const snapshot = await tx.get(candidate.ref),
        job = snapshot.data();
      if (
        !job ||
        !(
          job.status === "queued" ||
          (job.status === "running" && job.leaseUntil < now)
        )
      )
        return null;
      if (job.attempt >= 5) {
        tx.update(candidate.ref, {
          status: "failed",
          error:
            "Tentativas esgotadas. Confirme o estado no provedor antes de reenviar.",
        });
        return null;
      }
      const connection = await tx.get(
        root.collection("growth_connections").doc(job.connectionId),
      );
      const guard = connection.get("shield");
      if (held(guard) || (guard?.epoch ?? 0) !== (job.shieldEpoch ?? 0)) {
        tx.update(candidate.ref, {
          status: "failed",
          error: "Publicação interrompida pelo Hub Shield. Confira o canal antes de criar novo agendamento.",
          leaseToken: "", leaseUntil: 0, finishedAt: now,
        });
        return null;
      }
      if (
        !connection.get("enabled") ||
        connection.get("status") !== "verified" ||
        !supported.includes(connection.get("channel"))
      )
        return null;
      if (
        job.accountId !== connection.get("accountId") ||
        job.channel !== connection.get("channel") ||
        job.mode !== connection.get("mode")
      ) {
        tx.update(candidate.ref, {
          status: "failed",
          error:
            "A conta ou modalidade foi alterada depois do agendamento. Prepare a publicação novamente.",
        });
        return null;
      }
      const lease = randomBytes(24).toString("hex");
      tx.update(candidate.ref, {
        status: "running",
        attempt: job.attempt + 1,
        leaseToken: lease,
        leaseUntil: now + 10 * 60000,
      });
      return {
        id: candidate.id,
        ...job,
        leaseToken: lease,
        leaseUntil: now + 10 * 60000,
        connection: { id: connection.id, ...connection.data() },
      };
    });
    if (claimed) {
      const secret = await readCredential(
        orgId,
        "growth:" + claimed.connection.id,
      );
      return {
        ...claimed,
        credential: secret || null,
        idempotencyKey: claimed.id,
      };
    }
  }
  return null;
}
const resultSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{64}$/),
    leaseToken: z.string().min(16).max(100),
    status: z.enum(["published", "failed"]),
    remoteId: z.string().max(300).default(""),
    remoteUrl: z
      .union([z.string().url().startsWith("https://"), z.literal("")])
      .default(""),
    error: z.string().max(500).default(""),
  })
  .strict();
export async function publicationResult(orgId: string, input: unknown) {
  const result = parseInput(resultSchema, input),
    root = orgRef(orgId),
    ref = root.collection("growth_queue").doc(result.id);
  if (result.status === "published" && !result.remoteId)
    throw new OperationsError(
      400,
      "missing_receipt",
      "O canal deve retornar o identificador da publicação.",
    );
  const receipt=await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref),
      job = snapshot.data();
    if (job?.status === "published" && job.remoteId === result.remoteId)
      return { accepted: true, duplicate: true };
    if (
      !job ||
      job.status !== "running" ||
      job.leaseToken !== result.leaseToken ||
      job.leaseUntil < Date.now()
    )
      throw new OperationsError(
        409,
        "lease_expired",
        "A reserva expirou. Confirme o resultado com o canal antes de repetir.",
      );
    const paused = await recordReceipt(tx, root, job, result.status);
    tx.update(ref, {
      status: result.status,
      remoteId: result.remoteId,
      remoteUrl: result.remoteUrl,
      error: result.error,
      leaseToken: "",
      leaseUntil: 0,
      finishedAt: Date.now(),
    });
    if (result.status === "published") {
      tx.set(root.collection("agent_office").doc("runtime"), {lastPublicationAt:Date.now()}, {merge:true});
    }
    if (result.status === "published")
      tx.set(
        root.collection("content_publications").doc(result.id),
        {
          product: job.productId,
          creative: job.creativeId,
          niche: job.niche,
          channel: job.channel || "",
          profile: job.connectionId,
          url: result.remoteUrl,
          published: new Date().toISOString().slice(0, 10),
          views: null,
          clicks: null,
          sales: null,
          source: "gateway",
          updated: new Date().toISOString(),
        },
        { merge: true },
      );
    return { accepted: true, duplicate: false, paused };
  });
  if (receipt.duplicate) return { accepted: true, duplicate: true };
  if (result.status === 'failed') {
    const event = {source:'operations', correlation:result.id, occurredAt:Date.now()} as const;
    await Promise.all([
      emit20(orgId,{...event, type:'integration_error', id:'publication:'+result.id}),
      receipt.paused && emit20(orgId,{...event, type:'security_alert', id:'hold:'+result.id}),
    ]);
  }
  return { accepted: true };
}

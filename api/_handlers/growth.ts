import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "../_utils/firebase.js";
import { verifyAuth, verifyHubOwner, checkRateLimit } from "../_utils/authMiddleware.js";
import { verifyGateway } from "../_operations/runtime.js";
import {
  orgRef,
  writeCredential,
  readCredential,
} from "../_operations/store.js";
import {
  OperationsError,
  parseInput,
  safeId,
  record,
} from "../_operations/errors.js";
import {
  siteSchema,
  connectionSchema,
  eventSchema,
} from "../../src/shared/growth/contracts.js";
import { funnelLiveReport, funnelProducts, growthOverview, invalidateFunnelProducts, journey } from "../_growth/report.js";
import { collectEvent, invalidateTrackingSite, keyOf, parsePublicEvent, storeEvent, trackingSite } from "../_growth/ingestion.js";
import {
  queuePublication,
  claimPublication,
  publicationResult,
} from "../_growth/publishing.js";

export default async function growthHandler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const op = String(req.query.op || ""),
      body = record(req.body);
    if (JSON.stringify(body).length > 30000)
      throw new OperationsError(413, "too_large", "Requisição muito grande.");
    if (!["GET", "POST"].includes(req.method || ""))
      throw new OperationsError(405, "method", "Método não permitido.");
    if (op === "link-resolve") {
      if(req.method!=="GET"&&req.method!=="HEAD")return res.status(405).end();
      const { resolveLink } = await import("../_growth/links.js");
      return resolveLink(req,res);
    }
    const isRead = ["finance-insight","product-audit","city-overview", "archive-day", "assets-list", "distribution-list", "links-list","research", "intelligence", "intelligence-range", "pulse-config", "business", "overview", "journey", "funnel-report", "funnel-products"].includes(op);
    if (req.method !== (isRead ? "GET" : "POST"))
      throw new OperationsError(
        405,
        "method",
        "Método não permitido para esta operação.",
      );
    if(op==='recovery-member'){
      const uid=await verifyAuth(req,res);
      if(!uid)return;
      const {recovery15}=await import('../_growth/recovery15.js');
      return res.status(200).json(await recovery15(safeId(body.orgId),uid,body.input,false));
    }
    const machine = op.startsWith("worker-");
    let orgId: string;
    if (machine) {
      orgId = safeId(body.orgId);
      await verifyGateway(orgId, req.headers.authorization);
      if(op==='worker-city-observe'){
        const {cityConnected}=await import('../_growth/cityBridge70.js');
        if(!cityConnected(orgId))throw new OperationsError(403,'city_disabled','Cidade não configurada.');
        const {cityOverview}=await import('../_growth/cityOverview.js');
        const {period,products,sales}=await cityOverview(orgId);
        const active=products.filter(product=>product.active).length;
        return res.status(200).json({day:period,products:active,sales,level:[6,16,31,51,101,251].filter(n=>active>=n).length,goals:0});
      }
    } else {
      const uid = await verifyHubOwner(req, res);
      if (!uid) return;
      const requestedOrg = isRead ? req.query.orgId : body.orgId;
      const profile = requestedOrg === uid ? undefined : (await db.collection("profiles").doc(uid).get()).data();
      orgId = safeId(
        requestedOrg || profile?.orgId || uid,
      );
      if (orgId !== uid && orgId !== profile?.orgId)
        throw new OperationsError(
          403,
          "org_forbidden",
          "Organização não autorizada.",
        );
      if (op === "finance-insight") {
        const { financeInsight } = await import("../_growth/financeInsight.js");
        return res.status(200).json(await financeInsight(orgId, req.query.from, req.query.to));
      }
      if (op === "product-audit") {
        const { productAudit } = await import("../_growth/productAudit.js");
        return res.status(200).json(await productAudit(orgId));
      }
      if(op==='recovery'){
        const {recovery15}=await import('../_growth/recovery15.js');
        return res.status(200).json(await recovery15(orgId,uid,body.input,true));
      }
      if (op === "city-ticket") {
        const {cityTicket}=await import("../_growth/cityBridge70.js");
        return res.status(200).json(await cityTicket(orgId));
      }
      if (op === "city-overview") {
        const { cityOverview } = await import("../_growth/cityOverview.js");
        return res.status(200).json(await cityOverview(orgId));
      }
      if (op === "archive-day" || op === "archive-create") {
        const { archiveAction } = await import("../_growth/dayArchive.js");
        return res.status(200).json(await archiveAction(orgId, op, isRead ? req.query : body.input));
      }
      if (op === "research" || op === "review-research") {
        const { radar } = await import("../_growth/radar.js");
        return res.status(200).json(await radar(orgId, op, body.input, uid));
      }
      if (op === "distribution-list" || op === "distribution-save") {
        const { distribution } = await import("../_growth/distribution.js");
        return res.status(200).json(await distribution(orgId, uid, op, body.input));
      }
      if (op === "assets-list" || op === "assets-save") {
        const { digitalAssets } = await import("../_growth/assets.js");
        return res.status(200).json(await digitalAssets(orgId, uid, op, body.input));
      }
      if (op === "links-list" || op === "links-save") {
        const { linksAction } = await import("../_growth/links.js");
        return res.status(200).json(await linksAction(orgId, uid, op, body.input));
      }
      if (op === "automation") {
        const { automation } = await import("../_growth/automation.js");
        return res.status(200).json(await automation(orgId, body.input, uid));
      }
      if (["pulse-config", "pulse-save", "intelligence", "intelligence-range", "insight-action"].includes(op)) {
        const { handleInsights } = await import("../_growth/insights.js");
        return res.status(200).json(await handleInsights(orgId, uid, op, isRead ? req.query : body.input));
      }
    }
    const input = record(body.input),
      root = orgRef(orgId);
    if(op==="worker-distribution-claim" || op==="worker-distribution-metrics" || op==="worker-distribution-site") {
      const { distribution } = await import("../_growth/distribution.js");
      return res.status(200).json(await distribution(orgId, "gateway", op, body.input));
    }
    if (op === "business") {
      const { business } = await import("../_growth/business.js");
      return res.status(200).json(await business(orgId,req.query.from,req.query.to));
    }
    if (op === "overview")
      return res
        .status(200)
        .json(await growthOverview(orgId, req.query.from, req.query.to));
    if (op === "funnel-report")
      return res.status(200).json(await funnelLiveReport(
        orgId,
        req.query.productId,
        req.query.from,
        req.query.to,
      ));
    if (op === "funnel-products")
      return res.status(200).json(await funnelProducts(orgId));
    if (op === "journey")
      return res
        .status(200)
        .json(
          await journey(
            orgId,
            String(req.query.visitorKey || ""),
            req.query.before ? String(req.query.before) : undefined,
          ),
        );
    if (op === "save-product") {
      const product = parseInput(
        z
          .object({ productId: z.string(), niche: z.string().trim().max(120) })
          .strict(),
        input,
      );
      const id = safeId(product.productId),
        [offer, post, affiliate] = await Promise.all([
          root.collection("offers").doc(id).get(),
          root
            .collection("content_publications")
            .where("product", "==", id)
            .limit(1)
            .get(),
          root
            .collection("growth_affiliate_orders")
            .where("productId", "==", id)
            .limit(1)
            .get(),
        ]);
      if (!offer.exists && post.empty && affiliate.empty)
        throw new OperationsError(
          404,
          "product_missing",
          "Produto não encontrado.",
        );
      await root
        .collection("growth_products")
        .doc(id)
        .set({ niche: product.niche });
      invalidateFunnelProducts(orgId);
      return res.status(200).json({ ok: true });
    }
    if (op === "save-site") {
      const site = parseInput(siteSchema, input),
        id = site.id || randomUUID(),
        origin = new URL(site.origin);
      if (
        origin.protocol !== "https:" ||
        origin.username ||
        origin.password ||
        origin.pathname !== "/" ||
        origin.search ||
        origin.hash
      )
        throw new OperationsError(
          400,
          "invalid_origin",
          "Informe apenas a origem HTTPS do site.",
        );
      const existing = await db.collection("growthSiteDirectory").doc(id).get();
      if (existing.exists && existing.get("orgId") !== orgId)
        throw new OperationsError(
          403,
          "site_forbidden",
          "Site não pertence à organização.",
        );
      const batch = db.batch();
      batch.set(root.collection("growth_sites").doc(id), {
        ...site,
        id,
        origin: origin.origin,
      });
      batch.set(db.collection("growthSiteDirectory").doc(id), { orgId });
      await batch.commit();
      invalidateTrackingSite(id);
      return res.status(200).json({ id });
    }
    if (op === "save-connection") {
      const parsed = parseInput(connectionSchema, input),
        id = parsed.id || randomUUID(),
        { secret, ...fields } = parsed;
      const ref = root.collection("growth_connections").doc(id),
        existing = await ref.get();
      if (parsed.channel === "google_ads" && parsed.mode !== "paid")
        throw new OperationsError(
          400,
          "paid_channel",
          "Google Ads deve usar a modalidade de mídia paga.",
        );
      if (secret) await writeCredential(orgId, "growth:" + id, secret);
      await ref.set({
        ...fields,
        id,
        credentialConfigured: Boolean(
          secret || existing.get("credentialConfigured"),
        ),
        status: parsed.enabled ? "prepared" : "disabled",
        note: "Configuração salva. Aguarda autorização e verificação do canal pelo worker.",
        verifiedAt: 0,
      }, { merge: true }); // Preserve the server-owned Shield state when editing the account.
      return res.status(200).json({ id });
    }
    if (op === "queue")
      return res.status(200).json(await queuePublication(orgId, input));
    if (op === "cancel") {
      const id = safeId(input.id),
        ref = root.collection("growth_queue").doc(id);
      await db.runTransaction(async (tx) => {
        const job = await tx.get(ref);
        if (job.get("status") !== "queued")
          throw new OperationsError(
            409,
            "invalid_state",
            "Somente publicações na fila podem ser canceladas.",
          );
        tx.update(ref, { status: "cancelled" });
      });
      return res.status(200).json({ ok: true });
    }
    if (op === "worker-research") {
      const { radar } = await import("../_growth/radar.js");
      return res.status(200).json(await radar(orgId, op, body.input));
    }
    if (op === "worker-claim")
      return res
        .status(200)
        .json({ publication: await claimPublication(orgId, input) });
    if (op === "worker-result")
      return res.status(200).json(await publicationResult(orgId, input));
    if (op === "worker-config") {
      const connections = await root
        .collection("growth_connections")
        .where("enabled", "==", true)
        .get();
      const configuration = await Promise.all(
        connections.docs.map(async (d) => ({
          ...d.data(),
          credential: (await readCredential(orgId, "growth:" + d.id)) || null,
        })),
      );
      return res.status(200).json({ version: 1, connections: configuration });
    }
    if (op === "worker-verify") {
      const verified = parseInput(
        z
          .object({
            id: z.string(),
            status: z.enum(["verified", "error"]),
            accountId: z.string().min(1).max(200),
            note: z.string().max(500),
          })
          .strict(),
        input,
      );
      const ref = root
        .collection("growth_connections")
        .doc(safeId(verified.id));
      await db.runTransaction(async (tx) => {
        const connection = await tx.get(ref);
        if (
          !connection.exists ||
          !connection.get("enabled") ||
          connection.get("accountId") !== verified.accountId
        )
          throw new OperationsError(
            409,
            "account_mismatch",
            "A conta foi alterada. Verifique novamente.",
          );
        tx.update(ref, {
          status: verified.status,
          note: verified.note,
          verifiedAt: Date.now(),
        });
      });
      return res.status(200).json({ ok: true });
    }
    if (op === "worker-metrics") {
      const metrics = parseInput(
        z
          .object({
            connectionId: z.string(),
            publicationId: z.string(),
            productId: z.string(),
            day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            impressions: z.number().int().min(0),
            clicks: z.number().int().min(0),
            spendCents: z.number().int().min(0),
            updatedAt: z.number().int().positive(),
          })
          .strict(),
        input,
      );
      const connection = await root
        .collection("growth_connections")
        .doc(safeId(metrics.connectionId))
        .get();
      if (!connection.exists)
        throw new OperationsError(
          404,
          "connection_missing",
          "Conta não encontrada.",
        );
      const ref = root
        .collection("growth_channel_metrics")
        .doc(
          keyOf(
            metrics.connectionId,
            metrics.publicationId,
            metrics.productId,
            metrics.day,
          ),
        );
      await db.runTransaction(async (tx) => {
        const previous = await tx.get(ref);
        if ((previous.get("updatedAt") || 0) > metrics.updatedAt) return;
        tx.set(ref, {
          ...metrics,
          channel: connection.get("channel"),
          profile: connection.get("name"),
          mode: connection.get("mode"),
        });
      });
      return res.status(200).json({ id: ref.id });
    }
    if (op === "worker-affiliate-sale") {
      const sale = parseInput(
        z
          .object({
            externalId: z.string().min(1).max(200),
            platform: z.string().min(1).max(80),
            productId: z.string().min(1).max(160),
            productName: z.string().max(160),
            saleAmount: z.number().min(0).max(1000000),
            commissionCents: z.number().int().min(0).max(100000000),
            status: z.enum(["paid", "refunded", "chargeback"]),
            paidAt: z.number().int().positive(),
            updatedAt: z.number().int().positive(),
            attribution: z.record(z.string(), z.string().max(500)).default({}),
          })
          .strict(),
        input,
      );
      const ref = root
        .collection("growth_affiliate_orders")
        .doc(keyOf(sale.platform, sale.externalId));
      await db.runTransaction(async (tx) => {
        const previous = await tx.get(ref);
        if ((previous.get("updatedAt") || 0) > sale.updatedAt) return;
        tx.set(ref, sale);
      });
      return res.status(200).json({ id: ref.id });
    }
    if (op === "worker-touch") {
      const parsed = parseInput(
        z.object({ connectionId: z.string(), event: eventSchema }).strict(),
        input,
      );
      const connection = await root
        .collection("growth_connections")
        .doc(safeId(parsed.connectionId))
        .get();
      if (!connection.exists || !connection.get("enabled"))
        throw new OperationsError(
          404,
          "connection_missing",
          "Conexão não encontrada.",
        );
      if (Math.abs(Date.now() - parsed.event.occurredAt) > 86400000)
        throw new OperationsError(
          400,
          "event_expired",
          "Evento fora da janela de ingestão.",
        );
      return res.status(200).json(
        await storeEvent(
          orgId,
          {
            ...parsed.event,
            siteId: "channel:" + parsed.connectionId,
            source: connection.get("channel"),
          },
          100000,
        ),
      );
    }
    if (op === "worker-identify") {
      const identity = parseInput(
        z
          .object({
            siteId: z.string(),
            visitorId: z.string(),
            clientId: z.string(),
          })
          .strict(),
        input,
      );
      const ref = root
        .collection("growth_visitors")
        .doc(keyOf(safeId(identity.siteId), safeId(identity.visitorId)));
      const client = await root
        .collection("clients")
        .doc(safeId(identity.clientId))
        .get();
      if (!client.exists)
        throw new OperationsError(
          404,
          "client_missing",
          "Lead não encontrado.",
        );
      await ref.set(
        {
          clientId: identity.clientId,
          siteId: identity.siteId,
          visitorId: identity.visitorId,
          identificationSource: "gateway",
          identifiedAt: Date.now(),
        },
        { merge: true },
      );
      return res.status(200).json({ ok: true });
    }
    throw new OperationsError(
      400,
      "unknown_operation",
      "Operação de crescimento inválida.",
    );
  } catch (error) {
    if (error instanceof OperationsError)
      return res
        .status(error.status)
        .json({ error: error.message, code: error.code });
    console.error("[growth] Operation failed.");
    return res
      .status(500)
      .json({ error: "Não foi possível concluir a operação de crescimento." });
  }
}
export async function publicJourneyHandler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST" && req.method !== "OPTIONS")
      throw new OperationsError(405, "method", "Método não permitido.");
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
    if (!/^https:\/\//i.test(origin))
      throw new OperationsError(403, "origin_forbidden", "Origem não autorizada.");
    if (req.method === "POST" && JSON.stringify(req.body ?? null).length > 10000)
      throw new OperationsError(413, "too_large", "Evento muito grande.");
    const event = req.method === "POST" ? parsePublicEvent(req.body) : null;
    const forwarded = req.headers["x-forwarded-for"];
    const address =
      typeof forwarded === "string"
        ? forwarded.split(",")[0].trim()
        : req.socket?.remoteAddress || "unknown";
    if (!(await checkRateLimit("growth:" + address))) {
      res.setHeader("Retry-After", "60");
      throw new OperationsError(
        429,
        "rate_limited",
        "Aguarde antes de enviar novos eventos.",
      );
    }
    const siteId = safeId(event?.siteId ?? req.query.siteId);
    if (event && req.query.siteId && req.query.siteId !== siteId)
      throw new OperationsError(400, "invalid_site", "Identificador do site divergente.");
    const tracked = await trackingSite(siteId);
    if (!tracked)
      throw new OperationsError(404, "site_missing", "Site não encontrado.");
    const { orgId, site } = tracked;
    if (!site.enabled || site.origin !== origin)
      throw new OperationsError(
        403,
        "origin_forbidden",
        "Origem não autorizada.",
      );
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Max-Age", "600");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Expose-Headers", "Retry-After");
    if (!event) return res.status(204).end();
    const reply = await collectEvent(orgId, event, origin, site);
    return res.status(202).json(reply);
  } catch (error) {
    if (error instanceof OperationsError) {
      if (error.status === 429 && error.code !== "rate_limited") res.setHeader("Retry-After", "3600");
      return res.status(error.status).json({ error: error.message });
    }
    return res.status(500).json({ error: "Falha ao receber o evento." });
  }
}

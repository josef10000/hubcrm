import { OperationsError } from "../_operations/errors.js";
import type { DailyMetric, GrowthSession, JourneyEvent } from "../../src/shared/growth/contracts.js";
import { keyOf, reportDay } from "./journeyKeys.js";

type Parameter = string | number;
type Range = { from: string; to: string };
type Daily = DailyMetric & { updatedAt: number };
type JourneyRow = { id: string; visitorKey: string; receivedAt: number; payload: string };
type Touch = { at: number; source: string; medium: string; campaign: string; publicationId: string; path: string };

function configuration() {
  const account = process.env.HUB_JOURNEY_D1_ACCOUNT_ID || process.env.R2_ACCOUNT_ID;
  const database = process.env.HUB_JOURNEY_D1_DATABASE_ID;
  const token = process.env.HUB_JOURNEY_D1_TOKEN || process.env.CodexD1Vercel;
  const from = process.env.HUB_JOURNEY_D1_FROM_DAY;
  if (!account && !database && !token && !from) return null;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) ||
      !database || !/^[a-f0-9-]{36}$/i.test(database) ||
      !token || !from || !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
      !Number.isFinite(Date.parse(from)) || new Date(from).toISOString().slice(0, 10) !== from) {
    throw new OperationsError(503, "journey_configuration", "A configuração do armazenamento de jornadas está incompleta.");
  }
  return { account, database, token, from };
}

export function d1FromDay() {
  return configuration()?.from;
}

async function query<T>(sql: string, params: Parameter[] = []) {
  const config = configuration();
  if (!config) throw new Error("D1 journey is disabled");
  const unavailable = () => new OperationsError(503, "journey_unavailable", "O armazenamento de jornadas está indisponível.");
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${config.account}/d1/database/${config.database}/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ sql, params }),
        signal: AbortSignal.timeout(6000),
      },
    );
    const data = await response.json() as {
      success?: boolean;
      errors?: Array<{ message?: string }>;
      result?: Array<{ success: boolean; results: T[]; meta?: { changes?: number }; error?: string }>;
    };
    const result = data.result?.[0];
    if (response.ok && data.success && result?.success) return result;
    const message = [result?.error, ...(data.errors ?? []).map(item => item.message)].join(" ");
    if (message.includes("journey_daily_limit")) {
      throw new OperationsError(429, "daily_limit", "Limite diário de eventos atingido.");
    }
    throw unavailable();
  } catch (error) {
    if (error instanceof OperationsError) throw error;
    throw unavailable();
  }
}

export async function storeD1Event(orgId: string, event: JourneyEvent, dailyLimit: number, day: string) {
  const id = keyOf(event.siteId, event.id);
  const visitorKey = keyOf(event.siteId, event.visitorId);
  const sessionKey = keyOf(event.siteId, event.sessionId, event.productId, day);
  const now = Date.now();
  const result = await query<never>(
    `INSERT INTO journey_events (
      org_id, id, site_id, visitor_key, session_key, day, quota_day, daily_limit, occurred_at, received_at, payload
    ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    WHERE NOT EXISTS (SELECT 1 FROM journey_events WHERE org_id = ? AND id = ?)`,
    [orgId, id, event.siteId, visitorKey, sessionKey, day, new Date(now).toISOString().slice(0, 10),
      dailyLimit, event.occurredAt, now, JSON.stringify(event), orgId, id],
  );
  return { accepted: true, duplicate: result.meta?.changes === 0 };
}

export async function readD1Daily(orgId: string, range: Range, productId?: string): Promise<Daily[]> {
  const from = d1FromDay();
  if (!from || range.to < from) return [];
  const result = await query<Omit<Daily, "id" | "steps"> & { steps: string }>(
    `SELECT day, product_id AS productId, source, publication_id AS publicationId,
      json_group_object(kind, count) AS steps, max(updated_at) AS updatedAt
    FROM journey_daily
    WHERE org_id = ? AND day >= ? AND day <= ? ${productId ? "AND product_id = ?" : ""}
    GROUP BY day, product_id, source, publication_id
    ORDER BY day DESC, product_id, source, publication_id
    LIMIT 15001`,
    [orgId, range.from < from ? from : range.from, range.to, ...(productId ? [productId] : [])],
  );
  return result.results.map(row => ({
    ...row, id: keyOf(row.day, row.productId, row.source, row.publicationId), steps: JSON.parse(row.steps) as Daily["steps"],
  }));
}

export async function readD1Sessions(orgId: string, range: Range): Promise<GrowthSession[]> {
  const from = d1FromDay();
  if (!from || range.to < from) return [];
  const result = await query<Omit<GrowthSession, "steps"> & { steps: string }>(
    `SELECT id, day, visitor_key AS visitorKey, site_id AS siteId, session_id AS sourceSessionId,
      product_id AS productId, source, publication_id AS publicationId,
      first_at AS firstAt, last_at AS lastAt, steps
    FROM journey_sessions
    WHERE org_id = ? AND day >= ? AND day <= ?
    ORDER BY day DESC, last_at DESC, id
    LIMIT 1001`,
    [orgId, range.from < from ? from : range.from, range.to],
  );
  return result.results.map(row => ({ ...row, steps: JSON.parse(row.steps) as GrowthSession["steps"] }));
}

const eventFields = "id, visitor_key AS visitorKey, received_at AS receivedAt, payload";
const eventFromRow = ({ id, payload, ...fields }: JourneyRow) => ({
  ...JSON.parse(payload) as JourneyEvent, ...fields, id,
});

export async function readD1Events(orgId: string, visitorKeys: string[], cursor?: [number, string]) {
  if (!d1FromDay()) return [];
  // Each row comparison uses the visitor index and matches Firestore's descending cursor.
  const result = await query<JourneyRow>(
    `SELECT ${eventFields} FROM journey_events WHERE org_id = ?
    AND visitor_key IN (${visitorKeys.map(() => "?").join(",")})
    AND received_at >= ? ${cursor ? "AND (occurred_at, id) < (?, ?)" : ""}
    ORDER BY occurred_at DESC, id DESC LIMIT 51`,
    [orgId, ...visitorKeys, Date.now() - 90 * 86400000, ...(cursor ?? [])],
  );
  return result.results.map(eventFromRow);
}

function touch(event: JourneyEvent): Touch {
  return {
    at: event.occurredAt, source: event.source, medium: event.medium, campaign: event.campaign,
    publicationId: event.publicationId || event.content, path: event.path,
  };
}

export async function readD1Visitor(orgId: string, visitorKeys: string[]) {
  if (!d1FromDay()) return null;
  const selector = `SELECT ${eventFields} FROM journey_events
    WHERE org_id = ? AND visitor_key IN (${visitorKeys.map(() => "?").join(",")}) AND received_at >= ?
    ORDER BY occurred_at`;
  const params = [orgId, ...visitorKeys, Date.now() - 90 * 86400000];
  const result = await query<JourneyRow>(
    `SELECT * FROM (${selector} ASC, id ASC LIMIT 1)
      UNION ALL SELECT * FROM (${selector} DESC, id DESC LIMIT 1)`,
    [...params, ...params],
  );
  if (!result.results.length) return null;
  const first = eventFromRow(result.results[0]);
  const last = eventFromRow(result.results.at(-1)!);
  return { siteId: first.siteId, visitorId: first.visitorId, firstTouch: touch(first), lastTouch: touch(last) };
}

export async function pruneD1Journey() {
  if (!d1FromDay()) return;
  const now = Date.now();
  // Bound maintenance work so one run cannot exhaust the D1 write quota.
  await query("DELETE FROM journey_events WHERE rowid IN (SELECT rowid FROM journey_events WHERE received_at < ? ORDER BY received_at LIMIT 5000)", [now - 90 * 86400000]);
  await query(`DELETE FROM journey_sessions WHERE (org_id, id) IN (
    SELECT org_id, id FROM journey_sessions WHERE day < ? LIMIT 5000
  )`, [reportDay(now - 90 * 86400000)]);
  await query("DELETE FROM journey_quotas WHERE day < ?", [new Date(now - 3 * 86400000).toISOString().slice(0, 10)]);
}

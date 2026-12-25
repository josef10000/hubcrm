import { z } from "zod";
export const channels = [
  "instagram",
  "facebook",
  "tiktok",
  "kwai",
  "pinterest",
  "youtube",
  "google_ads",
  "blog",
] as const;
export const channelNames: Record<(typeof channels)[number], string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  kwai: "Kwai",
  pinterest: "Pinterest",
  youtube: "YouTube",
  google_ads: "Google Ads",
  blog: "Blog / site",
};
const id = z.string().regex(/^[a-zA-Z0-9_.:@%-]{1,160}$/);
const optionalId = z.union([id, z.literal("")]).default("");
export const eventKinds = [
  "session_started",
  "page_view",
  "product_view",
  "link_click",
  "lead_created",
  "checkout_started",
  "message_received",
  "comment_received",
] as const;
export type EventKind = (typeof eventKinds)[number];
export const eventSchema = z
  .object({
    id,
    siteId: id,
    visitorId: id,
    sessionId: id,
    kind: z.enum(eventKinds),
    consent: z.literal(true),
    occurredAt: z.number().int().positive(),
    productId: optionalId,
    publicationId: optionalId,
    path: z.string().max(500).default("/"),
    referrer: z.string().max(500).default(""),
    source: z.string().max(100).default("direct"),
    medium: z.string().max(100).default(""),
    campaign: z.string().max(160).default(""),
    content: z.string().max(160).default(""),
    term: z.string().max(160).default(""),
  })
  .strict();
export type JourneyEvent = z.infer<typeof eventSchema>;
export const siteSchema = z
  .object({
    id: optionalId,
    name: z.string().trim().min(1).max(120),
    origin: z.string().url().max(300),
    productIds: z.array(id).min(1).max(100),
    enabled: z.boolean(),
    dailyLimit: z.number().int().min(100).max(100000).default(10000),
  })
  .strict();
export type TrackingSite = z.infer<typeof siteSchema>;
export const connectionSchema = z
  .object({
    id: optionalId,
    channel: z.enum(channels),
    name: z.string().trim().min(1).max(120),
    accountId: z.string().max(200),
    businessId: z.string().max(200).default(""),
    appId: z.string().max(200).default(""),
    mode: z.enum(["organic", "paid"]),
    enabled: z.boolean(),
    secret: z.string().max(12000).optional(),
  })
  .strict();
export type ChannelConnection = Omit<
  z.infer<typeof connectionSchema>,
  "secret"
> & {
  shield?: Pick<import('../operations/shield.js').Guard, 'phase'>;
  credentialConfigured: boolean;
  status: "prepared" | "verified" | "disabled" | "error";
  verifiedAt?: number;
  note?: string;
};
export const publicationSchema = z
  .object({
    requestId: id,
    connectionId: id,
    productId: id,
    niche: z.string().max(120).default(""),
    creativeId: optionalId,
    title: z.string().trim().min(1).max(150),
    text: z.string().max(10000),
    mediaUrl: z.union([z.string().url().startsWith("https://"), z.literal("")]),
    destination: z.string().url().startsWith("https://"),
    scheduledAt: z.number().int().positive(),
    mode: z.enum(["organic", "paid"]),
    format: z
      .enum(["post", "reel", "story", "video", "pin", "article", "campaign"])
      .default("post"),
    dailyBudgetCents: z.number().int().min(0).max(100000000).default(0),
    objective: z.enum(["traffic", "leads", "sales"]).default("sales"),
  })
  .strict();
export type QueuedPublication = z.infer<typeof publicationSchema> & {
  id: string;
  status: "queued" | "running" | "published" | "failed" | "cancelled";
  attempt: number;
  remoteId?: string;
  remoteUrl?: string;
  error?: string;
  createdAt: number;
};
export interface DailyMetric {
  id: string;
  day: string;
  productId: string;
  source: string;
  publicationId: string;
  steps: Partial<Record<EventKind, number>>;
}
export interface GrowthOrder {
  visitorKey?: string;
  id: string;
  offerId: string;
  productName?: string;
  amount: number;
  status: string;
  firstTouchAt?: number;
  paidAt?: number;
  createdAt?: number;
  attribution?: Record<string, string>;
  commissionCents?: number;
  kind?: "own" | "affiliate";
}
export interface GrowthSession {
  id: string;
  sourceSessionId?: string;
  siteId?: string;
  visitorKey: string;
  day: string;
  productId: string;
  source: string;
  publicationId: string;
  steps: Partial<Record<EventKind, boolean>>;
  firstAt: number;
  lastAt: number;
}
export interface GrowthProduct {
  id: string;
  name: string;
  niche: string;
  kind: "own" | "affiliate";
}
export interface GrowthPublication {
  id: string;
  product: string;
  niche: string;
  channel: string;
  profile: string;
  creative: string;
  published: string;
  views: number | null;
  clicks: number | null;
}
export interface ChannelObservation {
  id: string;
  day: string;
  productId: string;
  publicationId: string;
  connectionId: string;
  channel: string;
  profile: string;
  impressions: number;
  clicks: number;
  spendCents: number;
  mode: "organic" | "paid";
  updatedAt: number;
}
export interface GrowthOverview {
  cohorts?: {
    orders: number;
    identified: number;
    months: { month: string; people: number; repeat: number; cents: number }[];
  };
  observations?: ChannelObservation[];
  trackingBudget?: { backend: "firestore" | "d1"; dailyLimit: number; cutover?: string };
  products: GrowthProduct[];
  publications: GrowthPublication[];
  daily: DailyMetric[];
  orders: GrowthOrder[];
  sessions: GrowthSession[];
  connections: ChannelConnection[];
  sites: TrackingSite[];
  queue: QueuedPublication[];
  partial: boolean;
  secretsReady: boolean;
  from: string;
  to: string;
}
export interface FunnelLiveReport {
  productId: string;
  from: string;
  to: string;
  updatedAt: number | null;
  trackingSites: number;
  partial: boolean;
  stages: Partial<Record<EventKind, number>>;
  paidOrders: number;
  refundedOrders: number;
  chargebacks: number;
  grossRevenue: number;
  affiliateCommissions: number;
  channels: Array<{
    channel: string;
    sessions: number;
    paidOrders: number;
    revenue: number;
    impressions: number | null;
    clicks: number | null;
    spendCents: number | null;
  }>;
}
export const stageNames: Record<EventKind, string> = {
  session_started: "Visitas",
  page_view: "Páginas vistas",
  product_view: "Página do produto",
  link_click: "Cliques",
  lead_created: "Leads",
  checkout_started: "Checkout",
  message_received: "Conversa recebida",
  comment_received: "Comentário recebido",
};

export const organicFormats: Record<(typeof channels)[number], string[]> = {
  instagram: ["post", "reel", "story"],
  facebook: ["post", "reel", "story", "video"],
  tiktok: ["video"],
  kwai: ["video"],
  pinterest: ["pin"],
  youtube: ["video"],
  google_ads: [],
  blog: ["article"],
};

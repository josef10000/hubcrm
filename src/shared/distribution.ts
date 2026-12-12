import { z } from 'zod';
const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const text = z.string().trim().max(500).default('');
const url = z.union([z.literal(''), z.string().url().max(2000).startsWith('https://')]).default('');
export const platforms = [
  'youtube',
  'tiktok',
  'instagram',
  'facebook',
  'pinterest',
  'kwai',
  'google',
  'linkedin',
  'x',
  'threads',
  'bluesky',
  'mastodon',
  'reddit',
  'snapchat',
  'twitch',
  'telegram',
  'whatsapp',
  'discord',
  'medium',
  'tumblr',
  'vk',
  'dailymotion',
  'vimeo',
  'rumble',
  'spotify',
  'apple_podcasts',
  'google_business',
  'other',
] as const;
const base = {
  id,
  name: z.string().trim().min(1).max(140),
  revision: z.number().int().nonnegative().default(0),
  archived: z.boolean().default(false),
};
export const accountSchema = z
  .object({
    ...base,
    platform: z.enum(platforms),
    handle: text,
    niche: text,
    productId: text,
    agentId: text,
    permissions: z.array(z.string().max(80)).max(30).default([]),
    credentialRef: z.string().max(180).default(''),
    enabled: z.boolean().default(false),
  })
  .strict();
export const siteSchema = z
  .object({
    ...base,
    url,
    productId: text,
    niche: text,
    agentId: text,
    kind: z.enum(['blog', 'store', 'page', 'other']).default('blog'),
    trackingEnabled: z.boolean().default(false),
  })
  .strict();
export const contentSchema = z
  .object({
    ...base,
    productId: text,
    niche: text,
    hook: text,
    durationSeconds: z.number().nonnegative().max(86400).default(0),
    narration: text,
    music: text,
    style: text,
    avatar: z.boolean().default(false),
    cta: text,
    costCents: z.number().int().nonnegative().max(1e10).default(0),
  })
  .strict();
export const publicationSchema = z
  .object({
    ...base,
    contentId: id,
    accountId: id,
    remoteId: z.string().max(200).default(''),
    url,
    publishedAt: z.number().int().nonnegative().max(8640000000000000),
    linkId: text,
  })
  .strict();
export const schemas = {
  account: accountSchema,
  site: siteSchema,
  content: contentSchema,
  publication: publicationSchema,
};
export const counts = z
  .object({
    views: z.number().int().nonnegative().max(1e12).nullable().default(null),
    likes: z.number().int().nonnegative().max(1e12).nullable().default(null),
    comments: z.number().int().nonnegative().max(1e12).nullable().default(null),
    shares: z.number().int().nonnegative().max(1e12).nullable().default(null),
    clicks: z.number().int().nonnegative().max(1e12).nullable().default(null),
    followers: z.number().int().nonnegative().max(1e12).nullable().default(null),
    watchSeconds: z.number().nonnegative().max(1e15).nullable().default(null),
  })
  .strict();
export const metricsSchema = z
  .object({
    id,
    leaseToken: z.string().min(32).max(100),
    observedAt: z.number().int().positive(),
    remoteId: z.string().min(1).max(200),
    status: z.enum(['ok', 'failed']),
    metrics: counts.default(() => ({
      views: null,
      likes: null,
      comments: null,
      shares: null,
      clicks: null,
      followers: null,
      watchSeconds: null,
    })),
    error: z.string().max(300).default(''),
  })
  .strict();
export const collectionNames = {
  account: 'distributionAccounts',
  site: 'distributionSites',
  content: 'distributionContents',
  publication: 'distributionPublications',
};
export type Kind = keyof typeof schemas;
export type Account = z.infer<typeof accountSchema>;
export type Site = z.infer<typeof siteSchema>;
export type Content = z.infer<typeof contentSchema>;
export type Publication = z.infer<typeof publicationSchema>;
export function nextPoll(publishedAt: number, now: number, failures: number) {
  if (failures > 0) return now + Math.min(86400000, 15 * 60000 * 2 ** Math.min(7, failures - 1));
  const age = now - publishedAt;
  return (
    now +
    (age < 2 * 86400000 ? 15 * 60000 : age < 14 * 86400000 ? 3600000 : age < 90 * 86400000 ? 21600000 : 86400000)
  );
}

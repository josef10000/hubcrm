import { z } from 'zod';

// Only fields used by the Studio projection cross this boundary.
const sourceSchema = z.object({
  id: z.string(), name: z.string().default(''), title: z.string().default(''),
  description: z.string().default(''), details: z.string().default(''), niche: z.string().default(''),
  pitchNotes: z.string().default(''), catchyName: z.string().default(''), promise: z.string().default(''),
  mechanism: z.string().default(''), headline: z.string().default(''), copyText: z.string().default(''),
  productConfig: z.object({ linkedFunnelId: z.string().default('') }).optional(),
  productId: z.string().default(''), icpId: z.string().default(''), origin: z.string().default(''),
  displayContext: z.string().optional(), active: z.boolean().optional(), linkedOfferIds: z.array(z.string()).default([]),
  nodes: z.array(z.object({ subType: z.string().default(''), offerId: z.string().optional(), icpId: z.string().optional() })).default([]),
});
export type StudioSourceRecord = z.infer<typeof sourceSchema>;
export const emptyStudioSources = () => ({ products: [] as StudioSourceRecord[], icps: [] as StudioSourceRecord[], blueprints: [] as StudioSourceRecord[], funnels: [] as StudioSourceRecord[], creatives: [] as StudioSourceRecord[] });
export function parseStudioSource(id: string, data: unknown): StudioSourceRecord | null {
  if (!data || typeof data !== 'object') return null;
  const result = sourceSchema.safeParse({ ...data, id });
  return result.success ? result.data : null;
}

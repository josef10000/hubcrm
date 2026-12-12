import { z } from 'zod';
export const linkInput = z
  .object({
    id: z
      .string()
      .regex(/^[A-Za-z0-9_-]{16}$/)
      .optional(),
    revision: z.number().int().nonnegative().default(0),
    title: z.string().trim().min(1).max(160),
    destination: z
      .string()
      .url()
      .max(2000)
      .refine((v) => {
        const u = new URL(v);
        return u.protocol === 'https:' && !u.username && !u.password;
      }, 'Use HTTPS sem credenciais na URL.'),
    enabled: z.boolean().default(true),
    expiresAt: z.number().int().nonnegative().default(0),
    source: z.string().trim().max(100).default(''),
    medium: z.string().trim().max(100).default('organic'),
    campaign: z.string().trim().max(160).default(''),
    publicationId: z.string().trim().max(160).default(''),
    productId: z.string().max(200).default(''),
  })
  .strict();
export type HubLink = z.infer<typeof linkInput> & {
  id: string;
  revision: number;
  createdAt: number;
  updatedAt: number;
  clicks: number;
};
export function destinationFor(
  link: Pick<HubLink, 'destination' | 'source' | 'medium' | 'campaign' | 'publicationId'>,
) {
  const url = new URL(link.destination);
  for (const [key, value] of Object.entries({
    utm_source: link.source,
    utm_medium: link.medium,
    utm_campaign: link.campaign,
    utm_content: link.publicationId,
  }))
    if (value) url.searchParams.set(key, value);
  return url.href;
}
export function countClick(method: string, agent: string, purpose: string) {
  return (
    method === 'GET' &&
    !/bot|crawler|spider|preview|slurp|facebookexternalhit|whatsapp|telegrambot/i.test(agent) &&
    !/prefetch|preview/i.test(purpose)
  );
}
export const linkPath = (id: string) =>
  '/api/system_handler?action=growth&op=link-resolve&slug=' + encodeURIComponent(id);

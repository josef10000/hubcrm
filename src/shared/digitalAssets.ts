import { z } from 'zod';
export const assetKinds = ['domain','subdomain','site','social','ads','server','integration','subscription','brand','other'] as const;
export const assetInput = z.object({
  id:z.string().regex(/^[A-Za-z0-9_-]{12,40}$/).optional(),
  revision:z.number().int().min(0).default(0),
  name:z.string().trim().min(2).max(140),
  kind:z.enum(assetKinds),
  url:z.union([z.literal(''),z.url().refine(value=>value.startsWith('https://'),'Use endereço HTTPS.')]).default(''),
  provider:z.string().trim().max(100).default(''),
  ownerNote:z.string().trim().max(160).default(''),
  productIds:z.array(z.string().regex(/^[A-Za-z0-9_-]{1,120}$/)).max(30).default([]),
  renewalAt:z.number().int().min(0).max(4102444800000).default(0),
  active:z.boolean().default(true),
  archived:z.boolean().default(false),
  notes:z.string().trim().max(1000).default(''),
});
export type DigitalAsset = z.infer<typeof assetInput> & {id:string; createdAt:number;updatedAt:number};

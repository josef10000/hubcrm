import { z } from 'zod';

const documentId = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/).refine(id => id !== '.' && id !== '..');
const customerId = z.string().min(1);

const paymentSchema = z.object({
  id: documentId,
  customer: customerId.optional(),
  subscription: documentId.nullish(),
  refunds:z.array(z.object({status:z.string(),value:z.number().nonnegative()})).nullish(),
  value: z.number().nonnegative().nullish(),
  netValue: z.number().nullish(),
  dueDate: z.iso.date().nullish(),
  paymentDate: z.iso.date().nullish(),
  confirmedDate: z.iso.date().nullish(),
  description: z.string().nullish(),
  invoiceUrl: z.string().nullish(),
  bankSlipUrl: z.string().nullish(),
});

export type WebhookPayment = z.infer<typeof paymentSchema>;

const webhookSchema = z.object({
  event: z.string().regex(/^[A-Z][A-Z0-9_]{0,99}$/),
  id: documentId.optional(),
  payment: paymentSchema.nullish(),
  subscription: z.object({ id: documentId.optional(), customer: customerId.optional() }).nullish(),
  customer: z.union([customerId, z.object({ id: customerId })]).nullish(),
  transfer: z.looseObject({ id: documentId.optional() }).nullish(),
});

export function parseWebhookBody(body: unknown) {
  try {
    return webhookSchema.safeParse(typeof body === 'string' ? JSON.parse(body) : body);
  } catch {
    return undefined;
  }
}

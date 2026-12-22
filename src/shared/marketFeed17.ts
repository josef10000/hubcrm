import { z } from 'zod';
export const marketFeed = z
  .array(
    z
      .object({
        title: z.string().trim().min(1).max(100),
        category: z.enum(['Demanda', 'Preço', 'Concorrência', 'Reclamações', 'Tendência']),
        source: z.string().trim().min(1).max(200),
        date: z.string().date(),
        summary: z.string().trim().min(1).max(2000),
        price: z.number().min(0).max(100000000).optional(),
      })
      .strict(),
  )
  .max(75);
export type Observation = z.infer<typeof marketFeed>[number];

import { z } from 'zod';
import { empty, issue, revise, type Memory } from '@/shared/memory/library';

export const channels = [
  'Blog',
  'Newsletter',
  'Instagram',
  'Pinterest',
  'TikTok',
  'YouTube Shorts',
  'Kwai',
  'LinkedIn',
  'Facebook',
] as const;
const day = z.iso.date();
const url = z
  .string()
  .trim()
  .max(180)
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash;
    } catch {
      return false;
    }
  });
export const signal = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(120),
    link: url.refine(Boolean),
    date: day,
    topic: z.enum(['Preço', 'Concorrência', 'Busca', 'Sazonalidade', 'Lacuna de conteúdo']),
    value: z.number().nonnegative().max(1e9).nullable(),
    note: z.string().trim().min(1).max(700),
  })
  .refine((s) => s.topic !== 'Preço' || s.value !== null);
export type Signal = z.infer<typeof signal>;
export const post = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(140),
    channel: z.enum(channels),
    date: day,
    content: z.string().max(2500),
    url,
    source: z.string().uuid().optional(),
    status: z.enum(['Planejado', 'Em produção', 'Pronto', 'Publicado']),
  })
  .refine((p) => p.status !== 'Publicado' || !!p.url);
export type Post = z.infer<typeof post>;
export const desk = z.object({ signals: signal.array().max(700), posts: post.array().max(1000) });
export type Desk = z.infer<typeof desk>;
export const keyOf = (org: string, user: string, brand: string, product: string) =>
  'studio30:' + JSON.stringify([org, user, brand, product]);
export function change(current: Signal, rows: Signal[]) {
  if (current.topic !== 'Preço' || current.value === null) return;
  const last = rows
    .filter(
      (r) => r.topic === 'Preço' && r.link === current.link && r.date < current.date && r.value !== null,
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return last?.value ? (100 * (current.value - last.value)) / last.value : undefined;
}
export function addPosts(current: Post[], added: Post[]) {
  const ids = new Set(current.map((p) => JSON.stringify([p.title.toLowerCase(), p.channel, p.date])));
  return [
    ...current,
    ...added.filter((p) => {
      const id = JSON.stringify([p.title.toLowerCase(), p.channel, p.date]);
      if (ids.has(id)) return false;
      ids.add(id);
      return true;
    }),
  ];
}
export function draftMemory(data: Record<string, string>, rows: Memory[], scope: string[]) {
  const m = revise(undefined, {
    ...empty,
    title: data.title,
    body: data.body,
    subject: data.subject,
    source: data.source,
    evidence: data.evidence,
    expires: data.expires,
    confidence: data.confidence as Memory['confidence'],
    type: data.type as Memory['type'],
    links: scope,
  });
  const msg = issue(m, rows);
  if (msg) throw Error(msg);
  return m;
}

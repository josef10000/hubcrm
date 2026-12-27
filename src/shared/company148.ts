import { z } from 'zod';
import { cnpjValid, regimes, type Book } from './books58.js';
import { validateItem, type Item78 } from './fiscal78.js';
export const period148 = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export type Policy148 = { from: string; regime: string; profile: Item78; revision: number };
export type Company148 = { key: string; cnpj: string; revision: number; timeline: Policy148[] };
export function policy148(c: Company148, month: string) {
  return c.timeline.filter((x) => x.from <= month).at(-1);
}
export function configure148(previous: Company148 | undefined, input: Record<string, unknown>) {
  if ((previous?.revision || 0) !== input.revision)
    throw Error('Versão desatualizada. Reabra Empresa e tributação.');
  const cnpj = z
    .string()
    .refine((v) => !v || cnpjValid(v))
    .parse(input.cnpj);
  if (previous?.cnpj && cnpj !== previous.cnpj)
    throw Error('Confira a identidade da Hub Central. Não é possível trocar o titular dos livros.');
  const revision = (previous?.revision || 0) + 1;
  const profile = validateItem({ area: 'profile', values: input.values }, revision);
  const from = period148.parse(input.from);
  if (profile.values[6].slice(0, 7) > from) throw Error('Confira o início de atividade e a vigência.');
  const regime = z.enum(regimes).parse(input.regime);
  const timeline = [
    ...(previous?.timeline || []).filter((x) => x.from !== from),
    { from, regime, profile, revision },
  ].sort((a, b) => a.from.localeCompare(b.from));
  if (timeline.length > 240) throw Error('Limite de vigências atingido.');
  return { key: previous?.key || cnpj || 'hub', cnpj, revision, timeline };
}
export function apply148(book: Book, c: Company148, month: string) {
  if (book.closed) return book;
  const policy = policy148(c, month);
  if (!policy) throw Error('Confira a vigência no Financeiro para esta competência.');
  if (book.mei && policy.regime !== 'MEI') return { ...book, checks: [], policyConflict: true };
  const changed = book.policyRevision !== policy.revision;
  return {
    ...book,
    regime: policy.regime,
    policyRevision: policy.revision,
    checks: changed ? [] : book.checks,
    fiscal: [...(book.fiscal || []).filter((i) => i.area !== 'profile'), policy.profile],
  };
}

import { z } from 'zod';
import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { parseInput, OperationsError } from '../_operations/errors.js';
import { keyOf } from './journeyKeys.js';

const signal = z
  .object({
    source: z.enum(['Google Trends', 'Pinterest', 'TikTok', 'YouTube', 'Marketplace', 'Cliente', 'Pesquisa']),
    externalId: z.string().trim().min(1).max(180),
    title: z.string().trim().min(1).max(140),
    note: z.string().trim().min(1).max(700),
    url: z
      .string()
      .url()
      .max(1000)
      .regex(/^https:\/\//i),
  })
  .strict();

export async function radar(org: string, op: string, raw: unknown, uid?: string) {
  const root = orgRef(org),
    inbox = root.collection('enterpriseResearch');
  if (op === 'worker-research') {
    const item = parseInput(signal, raw);
    const ref = inbox.doc(keyOf(item.source, item.externalId));
    return db.runTransaction(async (tx) => {
      if ((await tx.get(ref)).exists) return { duplicate: true };
      tx.create(ref, { ...item, at: Date.now(), pending: true });
      return { duplicate: false };
    });
  }
  if (!uid) throw new OperationsError(403, 'forbidden', 'Acesso restrito.');
  if (op === 'research') {
    const docs = await inbox.where('pending', '==', true).limit(30).get();
    return docs.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  }
  const { id, accept } = parseInput(
    z.object({ id: z.string().regex(/^[\w-]{1,120}$/), accept: z.boolean() }),
    raw,
  );
  const ref = inbox.doc(id);
  return db.runTransaction(async (tx) => {
    const item = (await tx.get(ref)).data();
    if (!item?.pending) throw new OperationsError(409, 'reviewed', 'Este sinal já foi processado.');
    const at = Date.now();
    if (accept)
      tx.create(root.collection('ideas').doc('radar_' + id), {
        title: item.title,
        body: item.note,
        url: item.url,
        createdAt: new Date(at),
        updatedAt: new Date(at),
        createdBy: uid,
        status: 'inbox',
        collection: 'Radar',
        tags: [item.source],
        relations: [],
        canvasIds: [],
        imageUrl: '',
        research: [{ at, source: item.source, note: item.note, url: item.url, by: uid }],
      });
    tx.update(ref, { pending: false, accepted: accept, reviewedAt: at });
    tx.create(root.collection('enterpriseAudit').doc(), {
      title: accept ? 'Sinal convertido em ideia' : 'Sinal dispensado',
      actor: uid,
      at,
      status: item.source,
    });
    return { saved: true };
  });
}

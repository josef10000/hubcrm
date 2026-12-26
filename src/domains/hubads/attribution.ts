import type { CreativeEntity } from './entities/creative.entity';

// Duplicate legacy codes must not count one lead twice or crown an arbitrary winner.
export function attributedLeads(
  creatives: Pick<CreativeEntity, 'id' | 'trackingCode' | 'origin'>[],
  leads: { leadSource?: string }[],
) {
  const codes = new Map<string, string | null>();
  const byId = new Map<string, number>();
  for (const { id, trackingCode, origin } of creatives) {
    if (origin === 'own' && trackingCode) codes.set(trackingCode, codes.has(trackingCode) ? null : id);
  }
  let total = 0;
  for (const lead of leads) {
    const id = lead.leadSource && codes.get(lead.leadSource);
    if (id) {
      byId.set(id, (byId.get(id) ?? 0) + 1);
      total++;
    }
  }
  const top = [...byId].sort((a, b) => b[1] - a[1]);
  return {
    byId,
    total,
    winner: top[0]?.[1] === top[1]?.[1] ? undefined : top[0]?.[0],
    tie: !!top.length && top[0][1] === top[1]?.[1],
  };
}

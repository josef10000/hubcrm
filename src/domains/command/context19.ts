export interface Segment {
  productId: string;
  campaign: string;
  channel: string;
  niche: string;
}
export type Attributed = { productId?: string; niche?: string; campaign?: string; channel?: string };
export const company: Segment = { productId: '', campaign: '', channel: '', niche: '' };
export function inSegment(item: Attributed, segment: Segment, niches: Map<string, string>) {
  if (segment.productId && item.productId !== segment.productId) return false;
  if (segment.niche && (item.niche || niches.get(item.productId || '')) !== segment.niche) return false;
  if (segment.channel && item.channel?.trim().toLowerCase() !== segment.channel.trim().toLowerCase())
    return false;
  return !segment.campaign || item.campaign === segment.campaign;
}

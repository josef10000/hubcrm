import type { ICP, FunnelDataSource, FunnelProductCategory } from '@/types';
export type { FunnelDataSource, FunnelProductCategory } from '@/types';
export type FunnelDataKind = 'product' | 'page' | 'creative' | 'channel' | 'icp' | 'funnel' | 'ticket' | 'publication';
export interface FunnelDataRecord {
  key: string;
  source: FunnelDataSource;
  id: string;
  kind: FunnelDataKind;
  title: string;
  description: string;
  category?: FunnelProductCategory;
  price?: number;
  url?: string;
  links?: { label: string; url: string }[];
  imageUrl?: string;
  variantId?: string;
  commissionRate?: number;
  planLabel?: string;
  targetPath?: string;
  status?: string;
  icp?: ICP;
}

export const funnelDataKey = (source: FunnelDataSource, id: string, variantId?: string) => `${source}:${id}${variantId ? ':' + variantId : ''}`;

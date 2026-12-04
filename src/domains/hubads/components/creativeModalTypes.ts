import type { CreativeEntity } from '../entities/creative.entity';

export type CreativeModalTab = 'creative' | 'campaign' | 'performance';

export interface CreativeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  onDelete?: () => Promise<void>;
  creative?: CreativeEntity | null;
  defaultOrigin?: CreativeEntity['origin'];
  products?: Array<{ id: string; name: string }>;
}

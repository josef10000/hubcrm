import { Calculator, Globe, Image as ImageIcon } from 'lucide-react';
import type { CreativeEntity } from '../entities/creative.entity';

type Tab = 'creative' | 'campaign' | 'performance';

interface CreativeModalTabsProps {
  activeTab: Tab;
  origin: CreativeEntity['origin'];
  onSelect: (tab: Tab) => void;
}

export function CreativeModalTabs({ activeTab, origin, onSelect }: CreativeModalTabsProps) {
  return (
    <div className="flex border-b border-white/10 bg-[#06090e]">
      <button onClick={() => onSelect('creative')} className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-all flex items-center justify-center gap-2 ${activeTab === 'creative' ? 'border-primary-500 text-primary-400 bg-primary-500/5' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
        <ImageIcon className="w-4 h-4" /> Criativo & Mídia
      </button>
      <button onClick={() => onSelect('campaign')} className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-all flex items-center justify-center gap-2 ${activeTab === 'campaign' ? 'border-primary-500 text-primary-400 bg-primary-500/5' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
        <Globe className="w-4 h-4" /> Classificação & Produto
      </button>
      {origin === 'own' && <button onClick={() => onSelect('performance')} className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-all flex items-center justify-center gap-2 ${activeTab === 'performance' ? 'border-primary-500 text-primary-400 bg-primary-500/5' : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'}`}>
        <Calculator className="w-4 h-4" /> Performance Financeira
      </button>}
    </div>
  );
}

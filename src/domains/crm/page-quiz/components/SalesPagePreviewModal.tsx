import { X } from 'lucide-react';
import { toast } from 'sonner';
import type { PageQuizSection } from '@/types';

interface SalesPagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: PageQuizSection[];
  device: 'desktop' | 'mobile';
  onDeviceChange: (device: 'desktop' | 'mobile') => void;
}

export function SalesPagePreviewModal({ isOpen, onClose, sections, device, onDeviceChange }: SalesPagePreviewModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-xl flex flex-col text-white animate-in fade-in select-none">
      <div className="p-3.5 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-6 shrink-0">
        <span className="text-xs font-black uppercase text-emerald-400 bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-500/30">
          🌐 Visualização Online da Página
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-zinc-900 border border-zinc-800 p-1 rounded-xl text-xs">
            <button onClick={() => onDeviceChange('desktop')} className={`px-3 py-1 rounded-lg font-bold ${device === 'desktop' ? 'bg-indigo-600 text-white' : 'text-zinc-400'}`}>Desktop</button>
            <button onClick={() => onDeviceChange('mobile')} className={`px-3 py-1 rounded-lg font-bold ${device === 'mobile' ? 'bg-indigo-600 text-white' : 'text-zinc-400'}`}>Mobile</button>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-xl bg-zinc-900 hover:bg-zinc-800" aria-label="Fechar visualização">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 lg:p-8 flex justify-center bg-[#050816]">
        <div className={`transition-all duration-300 bg-[#060a17] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-fit mb-32 ${device === 'mobile' ? 'w-full max-w-[390px]' : 'w-full max-w-5xl'}`}>
          <div className="p-6 lg:p-12 space-y-16">
            {sections.map(section => (
              <div key={section.id} className="text-center space-y-6">
                <h2 className="text-2xl sm:text-3xl font-black text-white">{section.headline}</h2>
                {section.buttonText && (
                  <button onClick={() => toast.success('Redirecionando para o Checkout Seguro...')} className="px-10 py-5 bg-gradient-to-r from-emerald-500 to-indigo-600 text-white font-black text-sm uppercase rounded-2xl shadow-xl hover:scale-105 transition-transform">
                    {section.buttonText}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

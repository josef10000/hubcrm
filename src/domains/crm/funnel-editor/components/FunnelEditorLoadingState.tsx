import { RefreshCw } from 'lucide-react';

export function FunnelEditorLoadingState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#050914] text-white">
      <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
      <p className="text-sm text-gray-400 font-medium">Carregando arquiteto de funis...</p>
    </div>
  );
}

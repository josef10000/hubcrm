import { FileText, Edit3, Trash2 } from 'lucide-react';
import type { AIPrompt } from './productionTemplateTypes';

interface ProductionPromptGridProps {
  prompts: AIPrompt[];
  canManage: boolean;
  onEdit: (prompt: AIPrompt) => void;
  onDelete: (id: string) => void;
}

export function ProductionPromptGrid({ prompts, canManage, onEdit, onDelete }: ProductionPromptGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {prompts.map(prompt => (
        <div
          key={prompt.id}
          className="bg-black/40 dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-3xl p-6 backdrop-blur-md flex flex-col justify-between hover:border-primary-500/30 transition-all"
        >
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 dark:text-white text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary-500" /> {prompt.name}
              </h3>
              {canManage && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(prompt)}
                    className="p-1 hover:bg-white/5 text-gray-400 hover:text-white rounded transition-colors"
                    title="Editar"
                    aria-label={`Editar prompt ${prompt.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(prompt.id)}
                    className="p-1 hover:bg-red-500/10 text-gray-400 hover:text-red-400 rounded transition-colors"
                    title="Excluir"
                    aria-label={`Excluir prompt ${prompt.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-4 bg-black/20 border border-white/5 rounded-2xl p-4 max-h-[150px] overflow-y-auto font-mono text-[10px] text-gray-400 whitespace-pre-wrap leading-relaxed select-all">
              {prompt.content}
            </div>
          </div>
          <div className="text-[10px] text-gray-500 mt-4 text-right">
            Criado em: {new Date(prompt.createdAt).toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
}

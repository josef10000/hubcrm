import type { Dispatch, MouseEvent, SetStateAction } from 'react';
import { EllipsisVertical, Pencil, TrashBin, Heart } from '@gravity-ui/icons';
import { LayoutTemplate, Maximize2, Eye, Palette, Sparkles } from 'lucide-react';
import type { ProductionTemplate } from './productionTemplateTypes';

interface ProductionTemplateGridProps {
  templates: ProductionTemplate[];
  canManage: boolean;
  favoriteTemplates: string[];
  activeDropdownId: string | null;
  setActiveDropdownId: Dispatch<SetStateAction<string | null>>;
  onPreview: (template: ProductionTemplate) => void;
  onOpenDemo: (htmlContent: string) => void;
  onEdit: (template: ProductionTemplate, event: MouseEvent<HTMLButtonElement>) => void;
  onDelete: (id: string, event: MouseEvent<HTMLButtonElement>) => void;
  onToggleFavorite: (id: string) => void;
  onUse: (template: ProductionTemplate) => void;
}

export function ProductionTemplateGrid({
  templates,
  canManage,
  favoriteTemplates,
  activeDropdownId,
  setActiveDropdownId,
  onPreview,
  onOpenDemo,
  onEdit,
  onDelete,
  onToggleFavorite,
  onUse,
}: ProductionTemplateGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {templates.map(template => (
        <div
          key={template.id}
          className="group flex flex-col bg-black/40 dark:bg-[#111111] border border-gray-200 dark:border-white/10 rounded-3xl hover:border-primary-500/40 shadow-sm hover:shadow-lg transition-all duration-300 backdrop-blur-md"
        >
          <div className="relative aspect-video w-full overflow-hidden bg-black/20 border-b border-gray-200 dark:border-white/10 rounded-t-[1.4rem]">
            {template.previewImageUrl ? (
              <img
                src={template.previewImageUrl}
                alt={template.niche}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                onError={event => {
                  event.currentTarget.src = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=600&auto=format&fit=crop';
                }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary-900/30 to-purple-900/20 flex flex-col items-center justify-center gap-2 select-none group-hover:scale-105 transition-transform duration-500 rounded-t-[1.4rem]">
                <LayoutTemplate className="w-8 h-8 text-white/20" />
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Sem Preview Cadastrado</span>
              </div>
            )}

            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity duration-300">
              {template.previewImageUrl && (
                <button
                  type="button"
                  onClick={() => onPreview(template)}
                  className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 backdrop-blur-sm transition-all hover:scale-105"
                  title="Ver Print Ampliado"
                >
                  <Maximize2 className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenDemo(template.htmlContent)}
                className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 backdrop-blur-sm transition-all hover:scale-105 flex items-center gap-1.5 font-bold text-xs"
                title="Abrir Demo Estática"
              >
                <Eye className="w-4 h-4" /> Demo
              </button>
            </div>

            <span className="absolute top-4 left-4 px-3 py-1 bg-[#090d16]/80 backdrop-blur-md border border-white/10 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider">
              {template.type}
            </span>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base group-hover:text-primary-400 transition-colors">
                    {template.type} — {template.niche}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Modo: <span className="font-medium text-gray-300">Personalizados</span>
                  </p>
                </div>
                {canManage && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      aria-label="Favoritar"
                      onClick={() => onToggleFavorite(template.id)}
                      className="p-1 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-all"
                    >
                      <Heart className={`size-4 transition-colors ${favoriteTemplates.includes(template.id) ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Ações"
                        onClick={event => {
                          event.stopPropagation();
                          setActiveDropdownId(current => current === template.id ? null : template.id);
                        }}
                        className="p-1 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-all"
                      >
                        <EllipsisVertical className="outline-none size-4" />
                      </button>
                      {activeDropdownId === template.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setActiveDropdownId(null)} />
                          <div className="absolute right-0 mt-2 w-48 bg-neutral-900 border border-white/10 rounded-xl shadow-xl p-2 z-20">
                            <div className="px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Ações</div>
                            <button
                              type="button"
                              onClick={event => {
                                setActiveDropdownId(null);
                                onEdit(template, event);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 rounded-lg text-left"
                            >
                              <Pencil className="size-4 text-gray-400" />
                              <span>Editar Template</span>
                            </button>
                            <div className="border-t border-white/5 my-1" />
                            <div className="px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Zona de Perigo</div>
                            <button
                              type="button"
                              onClick={event => {
                                setActiveDropdownId(null);
                                onDelete(template.id, event);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg text-left"
                            >
                              <TrashBin className="size-4 text-red-500" />
                              <span>Excluir Template</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 mt-3">
                <Palette className="w-3.5 h-3.5 text-gray-400" />
                <div className="flex gap-1">
                  {template.colors.map((color, index) => (
                    <div
                      key={index}
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUse(template)}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-primary-500 border border-gray-200 dark:border-white/10 hover:border-primary-500 text-gray-900 dark:text-white hover:text-white rounded-xl font-bold text-xs transition-all"
            >
              <Sparkles className="w-4 h-4" /> Usar para Cliente
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

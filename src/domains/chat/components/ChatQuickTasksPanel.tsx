import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckSquare, X, Check, Trash } from 'lucide-react';
import { toast } from 'sonner';
import type { NexusTask } from '@store/useNexusStore';
interface Props {
 setIsTasksOpen: (open: boolean) => void;
 newTaskText: string; setNewTaskText: (value: string) => void;
 nexusTasks: NexusTask[]; setNexusTasks: (tasks: NexusTask[]) => Promise<void>;
}
export function ChatQuickTasksPanel({ setIsTasksOpen, newTaskText, setNewTaskText, nexusTasks, setNexusTasks }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(true, () => setIsTasksOpen(false), panelRef);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [isMobilePanel, setIsMobilePanel] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobilePanel(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!isMobilePanel) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => previous?.focus();
  }, [isMobilePanel]);
  return (
          <>
            {/* Backdrop para mobile (clique fora para fechar) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTasksOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            />
            <div ref={panelRef}
              role={isMobilePanel ? 'dialog' : 'complementary'}
              aria-modal={isMobilePanel || undefined}
              aria-label="Tarefas rápidas"
              data-dock-suppress={isMobilePanel ? 'true' : undefined}
              onKeyDown={event => {
                if (event.key === 'Escape') { event.stopPropagation(); setIsTasksOpen(false); }
                if (event.key !== 'Tab' || !isMobilePanel) return;
                const items = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]');
                if (!items?.length) return;
                const first = items[0], last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
              }}
              className="fixed inset-y-0 right-0 z-50 w-full sm:w-80 lg:relative lg:inset-auto lg:z-0 border-l border-gray-100 dark:border-white/10 bg-white dark:bg-zinc-950 lg:bg-white/50 lg:dark:bg-zinc-950/50 lg:backdrop-blur-xl animate-in slide-in-from-right duration-300 flex flex-col h-full">
              <div className="p-4 border-b border-gray-100 dark:border-white/10 flex justify-between items-center bg-white/10">
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} className="text-teal-500" />
                  <h4 className="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-white">Tarefas Rápidas</h4>
                </div>
                <button ref={closeRef} aria-label="Fechar tarefas rápidas" onClick={() => setIsTasksOpen(false)} className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors">
                  <X size={16} className="text-gray-400" />
                </button>
              </div>

              {/* Input de Nova Tarefa */}
              <div className="p-4 border-b border-gray-100 dark:border-white/5 bg-white/5 flex gap-2">
                <input
                  type="text"
                  aria-label="Nova tarefa rápida" placeholder="Nova tarefa rápida..."
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && newTaskText.trim()) {
                      const newTask = {
                        id: crypto.randomUUID(),
                        label: newTaskText,
                        completed: false,
                        createdAt: Date.now()
                      };
                      await setNexusTasks([...nexusTasks, newTask]);
                      setNewTaskText('');
                      toast.success("Tarefa rápida adicionada!");
                    }
                  }}
                  className="flex-1 min-w-0 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm rounded-xl px-3 py-2 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:border-teal-500/50"
                />
                <button
                  aria-label="Adicionar tarefa rápida"
                  disabled={!newTaskText.trim()}
                  onClick={async () => {
                    if (!newTaskText.trim()) return;
                    const newTask = {
                      id: crypto.randomUUID(),
                      label: newTaskText,
                      completed: false,
                      createdAt: Date.now()
                    };
                    await setNexusTasks([...nexusTasks, newTask]);
                    setNewTaskText('');
                    toast.success("Tarefa rápida adicionada!");
                  }}
                  className="px-3 min-w-10 disabled:opacity-50 bg-teal-600 hover:bg-teal-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-teal-500/20"
                >
                  +
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-2">
                {nexusTasks.map((task) => (
                  <div 
                    key={task.id} 
                    className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-teal-500/20 transition-all group/task"
                  >
                    <button
                      aria-label={task.completed ? `Reabrir ${task.label}` : `Concluir ${task.label}`}
                      aria-pressed={task.completed}
                      onClick={async () => {
                        const updated = nexusTasks.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t);
                        await setNexusTasks(updated);
                        if (!task.completed) {
                          toast.success("Tarefa concluída! 🎉");
                        }
                      }}
                      className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${
                        task.completed 
                          ? 'bg-teal-500 border-teal-500 text-white' 
                          : 'border-zinc-500/30 hover:border-teal-500/50'
                      }`}
                    >
                      {task.completed && <Check size={12} className="stroke-[3]" />}
                    </button>
                    <span 
                      className={`text-xs font-semibold flex-1 leading-tight ${
                        task.completed ? 'line-through text-zinc-500 opacity-60' : 'text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {task.label}
                    </span>
                    <button
                      onClick={async () => {
                        const filtered = nexusTasks.filter(t => t.id !== task.id);
                        await setNexusTasks(filtered);
                        toast.info("Tarefa removida.");
                      }}
                      aria-label={`Excluir ${task.label}`}
                      className="opacity-70 hover:opacity-100 focus-visible:opacity-100 p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-500 rounded-lg transition-all"
                      title="Excluir"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                ))}

                {nexusTasks.length === 0 && (
                  <div className="flex flex-col items-center justify-center mt-12 text-gray-600 dark:text-gray-300 text-center px-4">
                    <CheckSquare size={40} className="mb-4 text-zinc-400" />
                    <p className="text-xs font-bold uppercase tracking-widest leading-relaxed">Nenhuma tarefa rápida pendente.</p>
                  </div>
                )}
              </div>
            </div>
          </>
);
}

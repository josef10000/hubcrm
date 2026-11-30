import { Zap, Settings } from 'lucide-react';
import type { RefObject } from 'react';
interface Props { showTemplates: boolean; setShowTemplates: (open: boolean) => void; setIsManageTemplatesOpen: (open: boolean) => void; quickTemplates: Array<{id: string; title: string; text: string}>; setText: (text: string) => void; textareaRef: RefObject<HTMLTextAreaElement | null> }
export function MessageQuickTemplateMenu({ showTemplates, setShowTemplates, setIsManageTemplatesOpen, quickTemplates, setText, textareaRef }: Props) { return (
          <div className="relative">
            <button 
              type="button" 
              onClick={() => setShowTemplates(!showTemplates)}
              className={`p-2 rounded-lg transition-all ${showTemplates ? 'text-primary-500 bg-primary-500/10' : 'text-gray-400 hover:text-primary-500 hover:bg-primary-500/10'}`}
              title="Templates Rápidos"
            >
              <Zap size={18} />
            </button>
            {showTemplates && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowTemplates(false)} />
                <div className="absolute left-0 bottom-full mb-2 w-64 bg-white dark:bg-zinc-950 border border-gray-100 dark:border-white/10 rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-200 max-h-48 overflow-y-auto custom-scrollbar">
                  <div className="px-3 py-1 text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100 dark:border-white/5 mb-1 flex items-center justify-between">
                    <span>Templates de Resposta</span>
                    <button 
                      type="button"
                      onClick={() => {
                        setShowTemplates(false);
                        setIsManageTemplatesOpen(true);
                      }}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-white/5 rounded text-gray-400 hover:text-primary-500 transition-colors"
                      title="Gerenciar Templates"
                    >
                      <Settings size={12} />
                    </button>
                  </div>
                  {((quickTemplates && quickTemplates.length > 0) ? quickTemplates : [
                    { id: '1', title: 'Boas-vindas', text: 'Olá! Seja muito bem-vindo ao HubCRM. Como posso te ajudar hoje? 😊' },
                    { id: '2', title: 'Agradecimento', text: 'Muito obrigado pelo retorno! Estarei analisando os dados e te retorno em breve. 👍' },
                    { id: '3', title: 'Aguardando Proposta', text: 'Olá, acabei de enviar uma proposta comercial para sua aprovação no chat. Poderia verificar, por favor? 🚀' }
                  ]).map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setText(tpl.text);
                        setShowTemplates(false);
                        textareaRef.current?.focus();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-primary-500 hover:text-white transition-colors truncate"
                      title={tpl.text}
                    >
                      ⚡ <span className="font-semibold text-primary-500 dark:text-primary-400 mr-1">[{tpl.title}]</span> {tpl.text}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

);
}

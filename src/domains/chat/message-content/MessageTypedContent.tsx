import { Check, CheckCheck, Trash2 } from 'lucide-react';
import type { ChatMessage } from '@/types/chat.types';
import type { UserProfile } from '@/types';
import { ChecklistMessage } from '../components/ChecklistMessage';
import MarkdownText from '../components/MarkdownText';
import { LinkPreviewCard } from '../components/LinkPreviewCard';
import { extractFirstUrl } from './attachmentTypes';
interface Props { message: ChatMessage; userProfile?: Pick<UserProfile, 'uid' | 'displayName'> | null; isMine: boolean; onVote?: (messageId: string, optionId: string) => void; onApprove?: (id: string, status: 'approved' | 'rejected') => void; onImageClick?: (url: string) => void; activeChatId: string | null; effectiveOrgId?: string | null }
export function MessageTypedContent({ message, userProfile, isMine, onVote, onApprove, onImageClick, activeChatId, effectiveOrgId }: Props) { return (
message.type === 'poll' && message.poll ? (
                  <div className="space-y-4 my-2 min-w-[240px]">
                    <h4 className="font-bold text-lg leading-tight">{message.poll.question}</h4>
                    <div className="space-y-2">
                      {message.poll.options.map((option) => {
                        const totalVotes = message.poll?.options.reduce((acc, opt) => acc + opt.votes.length, 0) || 0;
                        const percentage = totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0;
                        const hasVoted = option.votes.includes(userProfile?.uid || '');

                        return (
                          <button
                            key={option.id}
                            onClick={() => onVote?.(message.id, option.id)}
                            className={`w-full relative p-3 rounded-xl border transition-all text-left overflow-hidden group ${
                              hasVoted 
                                ? 'border-primary-500 bg-primary-500/10' 
                                : 'border-gray-200 dark:border-white/10 hover:border-primary-500/50 bg-white/50 dark:bg-black/20'
                            }`}
                          >
                            {/* Barra de Progresso */}
                            <div 
                              className={`absolute inset-y-0 left-0 transition-all duration-1000 ease-out opacity-20 ${
                                hasVoted ? 'bg-primary-500' : 'bg-gray-400 dark:bg-white'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                            
                            <div className="relative flex justify-between items-center gap-4">
                              <span className="text-sm font-medium flex-1 break-words">{option.text}</span>
                              <div className="flex items-center gap-2">
                                {hasVoted && <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />}
                                <span className="text-xs font-bold opacity-60">{option.votes.length}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs opacity-40 font-bold uppercase tracking-wider text-center">
                      {message.poll.options.reduce((acc, opt) => acc + opt.votes.length, 0)} votos no total • Voto Anônimo
                    </p>
                  </div>
                ) : message.type === 'approval' && message.approval ? (
                  <div className="space-y-4 my-2 min-w-[260px] bg-white/10 dark:bg-black/20 p-4 rounded-3xl border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500">
                        <Check size={16} />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-widest opacity-60">Solicitação de Aprovação</span>
                    </div>
                    
                    <h4 className="font-bold text-lg leading-tight">{message.approval.question}</h4>
                    
                    {message.approval.status === 'pending' ? (
                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={() => onApprove?.(message.id, 'approved')}
                          className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
                        >
                          Aprovar
                        </button>
                        <button 
                          onClick={() => onApprove?.(message.id, 'rejected')}
                          className="flex-1 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-xs font-bold transition-all"
                        >
                          Rejeitar
                        </button>
                      </div>
                    ) : (
                      <div className={`mt-4 p-3 rounded-2xl border flex items-center justify-center gap-2 ${
                        message.approval.status === 'approved' 
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600' 
                          : 'bg-red-500/10 border-red-500/20 text-red-600'
                      }`}>
                        {message.approval.status === 'approved' ? <CheckCheck size={16} /> : <Trash2 size={16} />}
                        <span className="text-xs font-bold uppercase tracking-widest">
                          {message.approval.status === 'approved' ? 'Aprovado' : 'Rejeitado'}
                        </span>
                      </div>
                    )}
                  </div>
                ) : message.type === 'rich_link' && message.richPreview ? (
                   <div 
                    onClick={() => window.open(message.richPreview?.url, '_blank')}
                    className="my-2 min-w-[260px] bg-white/10 dark:bg-black/20 rounded-3xl border border-white/10 overflow-hidden cursor-pointer hover:bg-white/20 transition-all group/card"
                   >
                     {message.richPreview.image && (
                       <img src={message.richPreview.image} alt="" className="w-full h-32 object-cover" />
                     )}
                     <div className="p-4">
                       <h4 className="font-bold text-sm text-primary-500 mb-1 group-hover/card:underline">{message.richPreview.title}</h4>
                       <p className="text-[11px] opacity-70 line-clamp-2">{message.richPreview.description}</p>
                       <div className="mt-3 flex items-center justify-between">
                         <span className="text-[10px] font-black uppercase bg-primary-500/10 text-primary-600 px-2 py-0.5 rounded-full">
                           {message.richPreview.status || 'Vincular'}
                         </span>
                         <span className="text-[10px] font-bold opacity-60">{message.richPreview.value}</span>
                       </div>
                     </div>
                   </div>
                ) : message.type === 'sticker' && message.attachments?.[0] ? (
                  <div 
                    onClick={() => onImageClick?.(message.attachments[0])}
                    className="cursor-pointer hover:scale-105 transition-transform"
                  >
                    <img 
                      src={message.attachments[0]} 
                      alt="Sticker" 
                      className="w-[140px] h-auto object-contain rounded-lg"
                    />
                  </div>
                ) : message.type === 'checklist' && message.checklist ? (
                  <ChecklistMessage 
                    messageId={message.id}
                    chatId={activeChatId || ''}
                    orgId={effectiveOrgId || ''}
                    userId={userProfile?.uid || ''}
                    userName={userProfile?.displayName || ''}
                    items={message.checklist}
                  />
                ) : (
                  <div className="space-y-1.5">
                    <MarkdownText text={message.text} isMine={isMine} />
                    {(!message.type || message.type === 'text') && extractFirstUrl(message.text) && (
                      <LinkPreviewCard url={extractFirstUrl(message.text)!} />
                    )}
                  </div>
                ));
}

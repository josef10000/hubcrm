import { Video, Download, FileText } from 'lucide-react';
import type { ChatMessage } from '@/types/chat.types';
import { AudioPlayer } from './AudioPlayer';
import { isAudioFile, isVideoFile, isImageFile, getFileNameFromUrl, getFileExtension } from './attachmentTypes';
export function MessageAttachments({ message, isMine, onImageClick }: { message: ChatMessage; isMine: boolean; onImageClick?: (url: string) => void }) { return (
                   <div className="mt-3 flex flex-col gap-3 max-w-full relative z-30">
                     {message.attachments.map((url, i) => {
                       if (isAudioFile(url)) {
                         return (
                           <AudioPlayer 
                             key={i} 
                             url={url} 
                             isMine={isMine} 
                             messageId={message.id}
                             transcription={message.transcription}
                           />
                         );
                       }
 
                       if (isVideoFile(url)) {
                         return (
                           <div 
                             key={i} 
                             className="flex flex-col gap-2 p-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 max-w-md shadow-sm"
                           >
                             <div className="flex items-center gap-2.5">
                               <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                                 <Video size={18} />
                               </div>
                               <div className="min-w-0 flex-1">
                                 <p className="text-xs font-black truncate dark:text-white leading-tight">
                                   {getFileNameFromUrl(url)}
                                 </p>
                                 <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                                   Vídeo Anexo • {getFileExtension(url)}
                                 </span>
                               </div>
                               <a 
                                 href={url} 
                                 download 
                                 target="_blank" 
                                 rel="noreferrer"
                                 className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-lg text-gray-400 hover:text-primary-500 transition-colors shrink-0"
                                 title="Baixar Vídeo"
                               >
                                 <Download size={14} />
                               </a>
                             </div>
                             <video 
                               controls 
                               src={url} 
                               className="w-full rounded-xl overflow-hidden max-h-[300px] border border-black/5 dark:border-white/10 shadow-sm" 
                             />
                           </div>
                         );
                       }
 
                       if (isImageFile(url)) {
                         return (
                           <div 
                             key={i} 
                             onClick={() => onImageClick?.(url)}
                             className="block rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 hover:opacity-95 transition-all outline-none cursor-pointer max-w-md relative group/img shadow-md"
                           >
                             <div 
                               className="absolute inset-0 bg-cover bg-center blur-3xl opacity-20 scale-110"
                               style={{ backgroundImage: `url(${url})` }}
                             />
                             <img 
                               src={url} 
                               alt="Anexo" 
                               className="relative z-10 w-full h-full object-contain max-h-[400px] transition-transform duration-500 group-hover/img:scale-[1.01]"
                             />
                             <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/5 transition-colors z-20" />
                           </div>
                         );
                       }
 
                       // Caso padrão: Documentos ou outros arquivos
                       return (
                         <div 
                           key={i} 
                           className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 max-w-sm shadow-sm"
                         >
                           <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-500 flex items-center justify-center shrink-0">
                             <FileText size={20} />
                           </div>
                           <div className="min-w-0 flex-1">
                             <p className="text-xs font-black truncate dark:text-white leading-tight">
                               {getFileNameFromUrl(url)}
                             </p>
                             <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                               Documento • {getFileExtension(url)}
                             </span>
                           </div>
                           <a 
                             href={url} 
                             download 
                             target="_blank" 
                             rel="noreferrer"
                             className="p-2 bg-white dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl text-gray-500 dark:text-gray-300 border border-gray-150 dark:border-white/10 shadow-sm transition-all hover:scale-105 shrink-0 flex items-center justify-center"
                             title="Baixar Arquivo"
                           >
                             <Download size={15} />
                           </a>
                         </div>
                       );
                     })}
                   </div>
);
}

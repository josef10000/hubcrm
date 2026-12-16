import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GitBranch, X } from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { useChatStore } from '@/store/useChatStore';
import type { Chat, ChatMessage } from '@/types/chat.types';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';

type Branch = { source: string; excerpt: string };

export function BranchConversation({chat, messages, uid, org, open}: {
  chat: Chat; messages: ChatMessage[]; uid: string; org: string; open: (id:string)=>void;
}) {
  const [visible,setVisible]=useState(false);
  const [busy,setBusy]=useState(false);
  const [name,setName]=useState('');
  const masked=useHubPrivacy();
  const panel=useRef<HTMLDivElement>(null);
  useOutsideDismiss(visible && !busy,()=>setVisible(false),panel);
  const excerpt=messages.filter(m=>!m.isDeleted && m.status!=='scheduled')
    .map(m=>{
      const body=m.transcription?.trim()||m.text?.trim();
      return body ? m.senderName+' — '+body : '';
    })
    .filter(Boolean).join('\n\n');
  const canSave=!!excerpt && excerpt.length<=12000 && !!name.trim() && !busy;
  async function create() {
    if(!canSave || masked) return;
    setBusy(true);
    try {
      const ref=doc(collection(db,'organizations',org,'chats'));
      const stamp=serverTimestamp();
      await setDoc(ref,{
        name:name.trim(),type:'direct',orgId:org,members:[uid],adminIds:[uid],
        ...(chat.agentId && chat.routingMode==='agent' ? {agentId:chat.agentId,agentRole:chat.agentRole||'',routingMode:'agent'} : {}),
        branch:{source:chat.id,excerpt},lastMessage:null,unreadCount:{},unreadMentions:{},lastRead:{},
        createdAt:stamp,updatedAt:stamp,
      });
      setVisible(false);
      open(ref.id);
    } catch { toast.error('Não foi possível criar a ramificação.'); }
    finally {setBusy(false);}
  }
  if(masked) return null;
  return <>
    <button type="button" className="flex items-center gap-2 p-2 text-sm text-primary-400" onClick={()=>setVisible(true)}>
      <GitBranch size={16}/>Ramificar
    </button>
    {visible && createPortal(<div className="fixed inset-0 z-[100001] grid place-items-center bg-black/60 p-4" data-dock-suppress>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Ramificar conversa" className="hub-panel w-full max-w-lg max-h-[85dvh] overflow-y-auto space-y-4 rounded-2xl p-5 backdrop-blur-2xl" style={{backgroundColor:'var(--surface-elevated)'}}>
        <div className="flex justify-between"><h3 className="font-bold">Ramificar conversa</h3><button type="button" aria-label="Fechar" disabled={busy} onClick={()=>setVisible(false)}><X size={18}/></button></div>
        <label className="block text-sm">Nome da alternativa<input autoFocus maxLength={72} value={name} onChange={e=>setName(e.target.value)} className="mt-1 block w-full rounded-xl border border-current/15 bg-transparent p-3" placeholder="Ex. Outra abordagem de lançamento"/></label>
        <p className="text-xs text-text-muted">Uma nova conversa só para você{chat.agentId?' com o mesmo agente':''}. O trecho abaixo fica salvo como cópia independente. Anexos e mensagens agendadas ficam na origem.</p>
        <blockquote className="max-h-44 overflow-auto whitespace-pre-wrap break-words border-l-2 border-primary-400 pl-3 text-sm">{excerpt||'Selecione mensagens com texto ou transcrição.'}</blockquote>
        {excerpt.length>12000 && <p role="alert">Reduza a seleção para até 12 mil caracteres.</p>}
        <button type="button" className="hub-button disabled:opacity-50" disabled={!canSave} onClick={create}>{busy?'Criando…':'Criar ramificação'}</button>
      </div>
    </div>,document.body)}
  </>;
}

export function BranchOrigin({chat,open}:{chat:Chat;open:(id:string)=>void}) {
  const masked=useHubPrivacy();
  const branch=(chat as Chat & {branch?:Branch}).branch;
  const chats=useChatStore(state=>state.chats);
  const children=chats.filter(item=>(item as Chat & {branch?:Branch}).branch?.source===chat.id);
  if(masked || (!branch && !children.length)) return null;
  const related=children.length>0 && <nav aria-label="Alternativas desta conversa" className="flex flex-wrap gap-2 py-2">
    {children.map(child=><button type="button" className="max-w-full truncate rounded-xl border border-current/10 px-3 py-1 hover:text-primary-400" key={child.id} onClick={()=>open(child.id)}>{child.name}</button>)}
  </nav>;
  if(!branch || typeof branch.excerpt!=='string') return <details className="shrink-0 max-h-[24vh] overflow-auto px-4 py-2 text-sm border-b border-current/10">
    <summary className="cursor-pointer text-primary-400">Ramificações desta conversa · {children.length}</summary>{related}
  </details>;
  const {excerpt}=branch;
  const origin=chats.find(item=>item.id===branch.source);
  function quote() {
    const store=useChatStore.getState();
    const previous=store.drafts[chat.id]||'';
    if(!previous.includes(excerpt)) store.setDraft(chat.id,['Trecho de referência',excerpt,previous].join('\n\n'));
    toast.success('Trecho adicionado ao rascunho para revisão.');
  }
  return <details className="shrink-0 max-h-[30vh] overflow-auto px-4 py-2 text-sm border-b border-current/10">
    <summary className="cursor-pointer text-primary-400">Ramificação · Ver contexto inicial</summary>
    {related}
    <blockquote className="whitespace-pre-wrap break-words my-2">{branch.excerpt}</blockquote>
    <div className="flex flex-wrap gap-4 text-primary-400"><button type="button" onClick={quote}>Usar no rascunho</button>
      {origin && <button type="button" onClick={()=>open(origin.id)}>Voltar à conversa original →</button>}</div>
  </details>;
}

import { useRef, useState } from 'react';
import { Undo2, Redo2 } from 'lucide-react';
import { toast } from 'sonner';
import { ideasService, type IdeaRecord } from '../ideasService';
import type { useIdeaDraft } from '../useIdeaDraft';

export function IdeaHistory({draft,busy}:{draft:ReturnType<typeof useIdeaDraft>;busy:boolean}){
  const status=draft.localError?'Armazenamento local indisponível':draft.dirty?'Rascunho salvo neste dispositivo':'Sem alterações';
  return <div className="flex flex-wrap items-center gap-2 text-xs">
    <button type="button" className="rounded-lg px-2 disabled:opacity-35 hover:bg-white/5" disabled={busy||!draft.canUndo} onClick={()=>draft.step('undo')} aria-label="Desfazer alteração" title="Desfazer"><Undo2 size={16}/></button>
    <button type="button" className="rounded-lg px-2 disabled:opacity-35 hover:bg-white/5" disabled={busy||!draft.canRedo} onClick={()=>draft.step('redo')} aria-label="Refazer alteração" title="Refazer"><Redo2 size={16}/></button>
    <span role="status" className={draft.localError?'text-amber-300':'text-slate-400'}>{draft.online?'':'Sem conexão · '}{status}</span>
    {draft.dirty&&<button type="button" className="ml-auto text-rose-300" disabled={busy} onClick={draft.discard}>Descartar rascunho</button>}
  </div>;
}

type Props = {
  trash:IdeaRecord[]; org:string; uid:string;
  restore:(idea:IdeaRecord)=>Promise<void>;
  reload:()=>Promise<void>;
};

export function IdeaRecovery({trash,org,uid,restore,reload}:Props){
  const input=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  async function importFile(file:File){
    if(!navigator.onLine) return toast.warning('Reconecte para importar.');
    if(file.size>5_000_000) return toast.error('Use um arquivo de até 5 MB.');
    setBusy(true);
    try{
      const backup=ideasService.prepareImport(org,uid,await file.text());
      if(!window.confirm('Criar '+backup.count+' cópias nesta organização? Apenas conexões entre ideias do arquivo serão recriadas. As imagens continuam como links.')) return;
      await backup.commit();
      toast.success('Cópias criadas no Studio.');
      await reload();
    }catch{toast.error('Falha na importação. Confira a conexão e use um backup JSON do Studio com até 450 ideias e links HTTP ou HTTPS.');}
    finally{setBusy(false);}
  }
  return <>
    <input hidden ref={input} type="file" accept=".json,application/json" onChange={event=>{
      const file=event.target.files?.[0];event.target.value='';if(file) void importFile(file);
    }}/>
    <button className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-white/5" disabled={busy||!org||!uid} onClick={()=>input.current?.click()}>Importar cópias de backup JSON</button>
    <details open={new URLSearchParams(window.location.search).get('recover')==='trash'} className="border-t border-white/10 px-3 py-2 text-sm">
      <summary className="cursor-pointer">Lixeira ({trash.length})</summary>
      {!trash.length&&<p className="mt-2 text-xs text-slate-400">Nenhuma ideia na lixeira.</p>}
      {trash.map(idea=><div key={idea.id} className="flex items-center gap-2 py-2 text-xs">
        <div className="min-w-0 flex-1"><p className="break-words">{idea.title}</p><time className="text-slate-400">{idea.trashedAt?.toLocaleDateString('pt-BR')}</time></div>
        <button className="text-teal-300" disabled={busy} onClick={()=>{setBusy(true); void restore(idea).finally(()=>setBusy(false));}}>Restaurar</button>
      </div>)}
    </details>
  </>;
}

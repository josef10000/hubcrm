import {useEffect,useState,type SetStateAction} from 'react';
import { toast } from 'sonner';
import {change,draftKey,formFor,initialForm,parseDraft,sameForm,type History,type IdeaForm} from './ideaRecovery';
import type {IdeaRecord} from './ideasService';

const empty:History={past:[],form:initialForm,future:[]};

export function useIdeaDraft(org:string,uid:string){
  const [state,setState]=useState({...empty,key:'',base:initialForm});
  const [localError,setLocalError]=useState(false);
  const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{
    const sync=()=>setOnline(navigator.onLine);
    window.addEventListener('online',sync);
    window.addEventListener('offline',sync);
    return ()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync);};
  },[]);
  const {key,base,form}=state;
  const dirty=!sameForm(form,base);
  useEffect(()=>{
    if(!key) return;
    try{
      if(dirty) localStorage.setItem(key,JSON.stringify({base,form}));
      else localStorage.removeItem(key);
      setLocalError(false);
    }catch{setLocalError(true);}
  },[key,base,form,dirty]);

  function begin(idea?:IdeaRecord){
    if(!org||!uid) return false;
    const key=draftKey(org,uid,idea?.id);
    const base=formFor(idea);
    let form=base;
    try{
      const raw=localStorage.getItem(key);
      if(raw){
        const saved=parseDraft(raw);
        if(!sameForm(saved.base,base)&&!sameForm(saved.form,base)){
          if(!window.confirm('A ideia mudou desde o rascunho. Abrir o rascunho local para revisão? Desfaça para visualizar a versão atual.')) return false;
        }
        form=saved.form;
        if(!sameForm(form,base)) toast.info('Rascunho recuperado deste dispositivo.');
      }
    }catch{toast.warning('Não foi possível ler o rascunho local.');}
    setState({...change({...empty,form:base},form),key,base});
    return true;
  }
  function setForm(value:SetStateAction<IdeaForm>){
    setState(s=>({...s,...change(s,typeof value==='function'?value(s.form):value)}));
  }
  function step(action:'undo'|'redo'){setState(s=>({...s,...change(s,action)}));}
  function saved(){
    try{localStorage.removeItem(key);}catch{toast.warning('Não foi possível limpar o rascunho local.');}
    setState({...empty,key:'',base:initialForm});
  }
  return {begin,form,setForm,saved,online,dirty,localError,step,canUndo:!!state.past.length,canRedo:!!state.future.length,discard:()=>setForm(base)};
}

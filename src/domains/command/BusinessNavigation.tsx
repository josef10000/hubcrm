import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, Star } from 'lucide-react';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';

export const businessSections = ['Vendas','Lançamentos','Saúde dos dados','Decisões','Simulador','Inteligência','Linha do tempo','Pulse','Automações','Biblioteca','Experimentos','Canais e sites','Links','Ativos digitais','Dependências','Visão geral'] as const;
export const businessTabs = ['vendas','lancamentos','saude','decisoes','simulador','inteligencia','historico','pulse','automacoes','biblioteca','experimentos','distribuicao','links','ativos','dependencias','inicio'] as const;
const groups = [['Acompanhar',15,0,5,6,7],['Planejar',1,4,10],['Gerenciar',11,12,13,14,8,9,2,3]] as const;
const defaults = [15,0,3,2,11];
function readFavorites(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (Array.isArray(saved)) return [...new Set(saved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < businessTabs.length))].slice(0,5);
  } catch { /* Local preference may be unavailable. */ }
  return defaults;
}
export function BusinessNavigation({active,onChange,scope}:{active:number;onChange:(index:number)=>void;scope:string}) {
  const key = `hub-business-favorites:${scope}`;
  const [favorites,setFavorites] = useState<number[]>(() => readFavorites(key));
  const [open,setOpen] = useState(false);
  const [search,setSearch] = useState('');
  const ref=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);
  useOutsideDismiss(open,()=>setOpen(false),ref);
  useEffect(()=>setFavorites(readFavorites(key)),[key]);
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(favorites));}catch{/* Optional local preference. */}},[key,favorites]);
  useEffect(()=>{if(open)input.current?.focus({preventScroll:true});else setSearch('');},[open]);
  function select(index:number){onChange(index);setOpen(false);}
  function toggle(index:number){setFavorites(current=>current.includes(index)?current.filter(n=>n!==index):current.length<5?[...current,index]:[...current.slice(1),index]);}
  const query=search.trim().toLocaleLowerCase('pt-BR');
  return <div className="relative mt-5" ref={ref}>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" aria-label="Escolher área da Central" aria-expanded={open} aria-controls="business-areas-menu" onClick={()=>setOpen(value=>!value)} className="hub-panel flex min-w-[12rem] items-center justify-between gap-5 rounded-2xl px-4 py-3 text-left font-semibold transition hover:border-primary-400/40"><span className="min-w-0"><small className="block text-[10px] font-semibold uppercase tracking-widest text-text-muted">Área atual</small><span>{businessSections[active]}</span></span><ChevronDown size={17} className={open?'rotate-180 transition':'transition'}/></button>
      <nav aria-label="Áreas favoritas da Central" className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{favorites.map(index=><button key={index} type="button" aria-current={active===index?'page':undefined} onClick={()=>select(index)} className="rounded-xl px-3 py-2 text-sm text-text-muted transition hover:bg-white/5 hover:text-text-main aria-[current=page]:bg-primary-500/15 aria-[current=page]:text-primary-400">{businessSections[index]}</button>)}{favorites.length===0&&<span className="text-sm text-text-muted">Marque até cinco áreas favoritas no menu.</span>}</nav>
    </div>
    {open&&<div id="business-areas-menu" data-hub-popup className="hub-panel business-areas-menu absolute left-0 top-full z-40 mt-2 max-h-[min(70dvh,38rem)] w-[min(100%,44rem)] overflow-y-auto rounded-2xl border border-current/10 p-4 shadow-xl"><label className="flex items-center gap-2 rounded-xl border border-current/10 px-3"><Search size={16}/><input ref={input} type="search" aria-label="Buscar área" placeholder="Buscar uma área…" value={search} onChange={event=>setSearch(event.target.value)} className="w-full bg-transparent py-3 outline-none"/></label><div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">{groups.map(([label,...ids])=>{const matches=ids.filter(index=>businessSections[index].toLocaleLowerCase('pt-BR').includes(query));return matches.length?<section key={label} className="min-w-0"><h2 className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-text-muted">{label}</h2><div className="space-y-1">{matches.map(index=><div key={index} className="flex min-w-0 items-center gap-1 rounded-xl hover:bg-white/5"><button type="button" onClick={()=>select(index)} aria-current={active===index?'page':undefined} className="min-w-0 flex-1 truncate rounded-xl px-2 py-2.5 text-left text-sm aria-[current=page]:text-primary-400">{businessSections[index]}</button><button type="button" onClick={()=>toggle(index)} aria-label={`${favorites.includes(index)?'Remover':'Adicionar'} favorito ${businessSections[index]}`} aria-pressed={favorites.includes(index)} className="rounded-lg p-2 text-primary-400 hover:bg-primary-500/10"><Star size={15} fill={favorites.includes(index)?'currentColor':'none'}/></button></div>)}</div></section>:null})}</div>{!groups.some(([, ...ids])=>ids.some(index=>businessSections[index].toLocaleLowerCase('pt-BR').includes(query)))&&<p className="py-5 text-sm text-text-muted">Nenhuma área encontrada.</p>}<p className="mt-3 text-xs text-text-muted">Escolha até cinco favoritos. A seleção fica neste dispositivo.</p></div>}
  </div>;
}

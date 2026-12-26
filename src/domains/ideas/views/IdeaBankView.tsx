import {DocumentView,useInspector,usePosition} from '../components/StudioExperience';
import {BookOpenText,PenLine} from 'lucide-react';
import type {CSSProperties} from 'react';
import { IdeaPortfolio } from '../components/IdeaPortfolio';
import { IdeaJourney } from '../components/IdeaJourney';
import {useMemoryLibrary} from '@/shared/memory/useMemoryLibrary';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Radar, Brain, Bookmark, ExternalLink, GitBranch, Grid2X2, Inbox, Layers3, Link2, List, LoaderCircle, Maximize2, Minimize2, Plus, Search, Sparkles, Trash2, Upload, Wrench, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, usePermissions } from '@auth';
import { ideasService, type IdeaRecord, type IdeaRelation, type IdeaStatus } from '../ideasService';
import { IdeaConstellation, type GraphBackdrop } from '../components/IdeaConstellation';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { buildStudioGraph, studioKindLabel, type StudioGraphNode } from '../studioGraph';
import '../ideas.css';
import { emptyStudioSources, parseStudioSource } from '../studioSources';
import { IdeaHistory, IdeaRecovery } from '../components/IdeaRecovery';
import { useIdeaDraft } from '../useIdeaDraft';
import { getIdeaTools } from '../ideaTools';
import { uploadToR2 } from '@/lib/r2';
import { HubSelect } from '@/shared/components/HubSelect';

import { StudioKnowledge } from '../components/StudioKnowledge';
import { indexStudio, normalize, searchMemory } from '../knowledge';

type ViewMode = 'document' | 'graph' | 'mural' | 'list' | 'radar' | 'memory';
const statuses: { id: IdeaStatus; name: string; color: string }[] = [{ id: 'inbox', name: 'Entrada', color: 'text-slate-300' }, { id: 'exploring', name: 'Explorando', color: 'text-sky-300' }, { id: 'chosen', name: 'Escolhida', color: 'text-emerald-300' }, { id: 'archived', name: 'Arquivada', color: 'text-slate-500' }];
const relationTypes = ['Relacionada a', 'Inspira', 'Continua', 'Exemplo de', 'Derivada de', 'Contrapõe'];
const draftTypes = ['Produto', 'Projeto', 'ICP', 'Oferta', 'Funil', 'Criativo', 'Conteúdo'];
export default function IdeaBankView({ standalone = false }: { standalone?: boolean }) {
  const {user,userProfile}=useAuth();
  return <ScopedIdeaBank key={JSON.stringify([userProfile?.orgId,user?.uid])} standalone={standalone}/>;
}

function ScopedIdeaBank({standalone}:{standalone:boolean}){
  const { user, userProfile } = useAuth(); const { hasPermission } = usePermissions(); const orgId = userProfile?.orgId; const userId = user?.uid || '';
  const isOwner = user?.email?.toLowerCase() === 'jfs102019@hotmail.com';
  const canReadProducts = isOwner || hasPermission('MANAGE_CLIENTS');
  const canReadMarketing = isOwner || hasPermission('MANAGE_CLIENTS') || hasPermission('MANAGE_LEADS');
  const navigate = useNavigate(); const [queryParams] = useSearchParams(); const graphRef = useRef<HTMLDivElement>(null); const formRef = useRef<HTMLFormElement>(null); const previousFocusRef = useRef<HTMLElement | null>(null);
  const [ideas, setIdeas] = useState<IdeaRecord[]>([]); const [loading, setLoading] = useState(true);
  const [studioSources, setStudioSources] = useState(emptyStudioSources); const [mode, setMode] = useState<ViewMode>('graph');
  useEffect(() => {
    const view = queryParams.get('view');
    setMode(view==='radar'||view==='memory' ? view : 'graph');
  }, [queryParams]);
  const scope=JSON.stringify([orgId,userId,standalone])
  const inspector=useInspector(scope)
  const [writing,write]=useState(false)
  const researchMode=mode==='radar'||mode==='memory';
  const [backdrop, setBackdrop] = useState<GraphBackdrop>('deep'); const [clustered, setClustered] = useState(false); const [graphFullscreen, setGraphFullscreen] = useState(false); const [canvases, setCanvases] = useState<Array<{id:string;title:string}>>([]); const [canvasChoice, setCanvasChoice] = useState('');
  const [toolsOpen, setToolsOpen] = useState(()=>new URLSearchParams(window.location.search).get('recover')==='trash');
  const toolsRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(toolsOpen, () => setToolsOpen(false), toolsRef);
  const [filtersOpen,setFiltersOpen] = useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);
  useOutsideDismiss(filtersOpen, () => setFiltersOpen(false), filtersRef);
  const [detailsExpanded,setDetailsExpanded] = useState(false);
  const [draftKind, setDraftKind] = useState(draftTypes[0]);
  const [search, setSearch] = useState(''); const [collectionFilter, setCollectionFilter] = useState(''); const [statusFilter, setStatusFilter] = useState<IdeaStatus | 'all'>('all'); const [tagFilter, setTagFilter] = useState(''); const [kindFilter, setKindFilter] = useState(''); const [reminderFilter, setReminderFilter] = useState(false);
  const filterCount = [collectionFilter, statusFilter !== 'all', tagFilter, kindFilter, reminderFilter].filter(Boolean).length;
  const [selectedId, setSelectedId] = useState(''); const [editing, setEditing] = useState<IdeaRecord | null>(null); const [showForm, setShowForm] = useState(false); const draft=useIdeaDraft(orgId||"",userId); const {form,setForm}=draft; const [saving, setSaving] = useState(false); const [uploading, setUploading] = useState(false); const [relationId, setRelationId] = useState(''); const [relationLabel, setRelationLabel] = useState('Relacionada a');
  const [trash,setTrash]=useState<IdeaRecord[]>([]);
  const reload = useCallback(async () => { if (!orgId) { setLoading(false); return; } setLoading(true); try { const {active:data,trash} = await ideasService.list(orgId); setTrash(trash); setIdeas(data); if (data.length) setSelectedId(current => current || data[0].id); } catch { toast.error('Não foi possível carregar suas ideias.'); } finally { setLoading(false); } }, [orgId]);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!orgId || !userId) { setCanvases([]); return; }
    return onSnapshot(collection(db, 'organizations', orgId, 'canvases'), snapshot => {
      setCanvases(snapshot.docs.map(item => ({ id: item.id, title: String(item.data().title || ''), createdBy: item.data().createdBy, isPublic: item.data().isPublic }))
        .filter(item => item.isPublic || item.createdBy === userId).map(({ id, title }) => ({ id, title })));
    }, error => console.warn('[Estúdio de Ideias] Não foi possível ler pranchetas.', error.code));
  }, [orgId, userId]);
  useEffect(() => {
    if (!orgId) { setStudioSources({ products: [], icps: [], blueprints: [], funnels: [], creatives: [] }); return; }
    setStudioSources({ products: [], icps: [], blueprints: [], funnels: [], creatives: [] });
    const sourceCollections = [
      ...(canReadProducts ? ['offers', 'offer_blueprints'] as const : []),
      ...(canReadMarketing ? ['icps', 'hubads_creatives'] as const : []),
      'funnels' as const,
    ];
    const unsubscribers = sourceCollections.map(name => onSnapshot(collection(db, 'organizations', orgId, name), snapshot => {
      const records = snapshot.docs.map(item => parseStudioSource(item.id, item.data())).filter(item => item !== null);
      setStudioSources(current => ({ ...current, ...(name === 'offers' ? { products: records } : name === 'icps' ? { icps: records } : name === 'offer_blueprints' ? { blueprints: records } : name === 'funnels' ? { funnels: records } : { creatives: records }) }));
    }, error => console.warn(`[Estúdio de Ideias] Não foi possível ler ${name}.`, error.code)));
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [orgId, canReadProducts, canReadMarketing]);
  useEffect(() => { const canvasId = queryParams.get('canvasId'); if (canvasId) setCanvasChoice(canvasId); }, [queryParams]);
  useEffect(() => { const update = () => setGraphFullscreen(document.fullscreenElement === graphRef.current); document.addEventListener('fullscreenchange', update); return () => document.removeEventListener('fullscreenchange', update); }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (!showForm && (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') { e.preventDefault(); openCreate(); } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [showForm,saving,uploading]);
  useEffect(() => { if (!showForm){write(false);return;} return () => previousFocusRef.current?.focus(); }, [showForm]);
  const collections = useMemo(() => [...new Set(ideas.map(i => i.collection).filter(Boolean))].sort(), [ideas]);
  const library=useMemoryLibrary({orgId:orgId||'',userId});
  const [layer,setLayer]=useState(queryParams.get('view')==='knowledge'?'all':'ideas');
  const graphNodes = useMemo(() => buildStudioGraph({ ...studioSources, ideas, canvases, orgId: orgId || '', standalone, memories:mode==='graph'&&layer!=='ideas'&&library.records?library.records:[] }), [studioSources, ideas, canvases, orgId, standalone,mode,layer,library.records]);
  const knowledgeIndex = useMemo(()=>researchMode?indexStudio(graphNodes):[],[researchMode,graphNodes]);
  const byIdeaId = useMemo(() => new Map(ideas.map(i => [i.id,i])), [ideas]);
  const knowledgeMatches = useMemo(()=>{
    const matches=searchMemory(knowledgeIndex,search);
    const term=normalize(search);
    if (researchMode && term) {
      for (const idea of ideas) {
        if(idea.research?.some(row=>normalize(row.source+' '+row.note).includes(term))) matches.add(idea.id);
      }
    }
    return matches;
  },[researchMode, knowledgeIndex, search, ideas]);
  const filtered = useMemo(() => graphNodes.filter(node => {
    const q = search.toLowerCase().trim();
    if (mode==='graph' && (layer==='memories'&&node.nodeKind!=='memory'||layer==='isolated'&&(node.nodeKind!=='memory'||node.relations.length)))return false;
    const matchesText = !q || (researchMode && knowledgeMatches.has(node.id)) || `${node.title} ${node.body} ${node.url} ${node.tags.join(' ')} ${node.collection} ${node.subtitle || ''}`.toLowerCase().includes(q);
    const matchesCollection = !collectionFilter || (node.nodeKind === 'idea' && node.collection === collectionFilter);
    const matchesStatus = statusFilter === 'all' || (node.nodeKind === 'idea' && node.status === statusFilter);
    const matchesTag = !tagFilter || (node.nodeKind === 'idea' && node.tags.includes(tagFilter));
    const matchesKind = !kindFilter || node.nodeKind === kindFilter;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const idea = node.nodeKind === 'idea' ? byIdeaId.get(node.sourceId) : undefined;
    const hasReminder = Boolean(idea?.revisitAt && new Date(idea.revisitAt).setHours(0, 0, 0, 0) <= today.getTime());
    return matchesText && matchesCollection && matchesStatus && matchesTag && matchesKind && (!reminderFilter || hasReminder);
  }), [mode,layer,researchMode, knowledgeMatches, graphNodes, byIdeaId, search, collectionFilter, statusFilter, tagFilter, kindFilter, reminderFilter]);
  const scrollRef=usePosition('ideas-scroll-'+scope+mode,!loading&&filtered.length>0&&(mode==='list'||mode==='mural'))
  const selectedGraphNode = graphNodes.find(node => node.id === selectedId) || null;
  const selected = selectedGraphNode?.nodeKind === 'idea' ? ideas.find(i => i.id === selectedGraphNode.sourceId) || null : null;
  useEffect(() => {
    const ideaId = queryParams.get('ideaId');
    if (ideaId && ideas.some(idea => idea.id === ideaId)) setSelectedId(ideaId);
  }, [queryParams, ideas]);
  const [archiveNote,setArchiveNote]=useState('');
  const archiving=form.status==='archived' && editing?.status!=='archived';
  function openForm(idea?:IdeaRecord,focus=false){
    if (saving||uploading) return;
    if(!draft.begin(idea)) return;
    previousFocusRef.current=document.activeElement as HTMLElement|null;
    setArchiveNote('');
    setEditing(idea||null);write(focus);
    setShowForm(true);
  }
  function openCreate(){openForm();}
  function openEdit(idea:IdeaRecord){openForm(idea);}
  async function saveIdea(e: FormEvent) { e.preventDefault(); if(saving||uploading||!draft.online) return; if (!orgId || !form.title.trim() || !form.body.trim()) { toast.error('Preencha o título e o texto da ideia.'); return; }
    if(archiving&&!archiveNote.trim()){toast.warning('Informe o motivo do arquivamento.');return;}
    const archive=archiving?{source:'Decisão' as const,note:'Arquivamento · '+archiveNote.trim(),at:Date.now(),by:userId,url:''}:undefined;
    setSaving(true); try { const data = { title: form.title.trim(), body: form.body.trim(), url: form.url.trim(), imageUrl: form.imageUrl, tags: [...new Set(form.tags.split(',').map(t => t.trim()).filter(Boolean))], collection: form.collection.trim(), audience: form.audience.trim(), problem: form.problem.trim(), promise: form.promise.trim(), hook: form.hook.trim(), channel: form.channel.trim(), nextStep: form.nextStep.trim(), revisitAt: form.revisitAt ? new Date(`${form.revisitAt}T12:00:00`) : null, status: form.status }; if (editing) {
      const saved=await ideasService.saveEditor(orgId,editing,data,archive);
      if(!saved){
        toast.warning('A ideia mudou ou foi removida. Reabra para revisar seu rascunho antes de salvar.');
        await reload();
        return;
      }
    } else { const id = await ideasService.create(orgId, {...data,...(archive?{research:[archive]}:{}),relations:[],canvasIds:[],createdBy:userId}); setSelectedId(id); } draft.saved(); setShowForm(false); await reload(); toast.success(editing ? 'Ideia atualizada.' : 'Ideia guardada.'); } catch { toast.error('Não foi possível salvar. Verifique os dados e tente novamente.'); } finally { setSaving(false); } }
  async function createLinkedDraft(idea: IdeaRecord) { if (!orgId) return; setSaving(true); try { const title = `${idea.title} — rascunho de ${draftKind.toLowerCase()}`; const relation: IdeaRelation = { id: idea.id, label: 'Derivada de' }; const id = await ideasService.create(orgId, { title, body: `Rascunho de ${draftKind.toLowerCase()} derivado de “${idea.title}”.\n\n${idea.nextStep ? `Próxima ação sugerida: ${idea.nextStep}\n\n` : ''}${idea.body}`, url: '', imageUrl: '', tags: [...new Set([...idea.tags, 'rascunho', draftKind.toLowerCase()])], collection: idea.collection, audience: idea.audience || '', problem: idea.problem || '', promise: idea.promise || '', hook: idea.hook || '', channel: idea.channel || '', nextStep: '', status: 'exploring', relations: [relation], canvasIds: [], createdBy: userId, draftType: draftKind }); await ideasService.update(orgId, idea.id, { relations: [...idea.relations, { id, label: 'Continua' }] }); setSelectedId(id); await reload(); toast.success(`Rascunho de ${draftKind.toLowerCase()} criado e conectado.`); } catch { toast.error('Não foi possível criar o rascunho.'); } finally { setSaving(false); } }
  const [archiveId,setArchiveId]=useState('');
  const [reason,setReason]=useState('');
  async function setStatus(idea: IdeaRecord, status: IdeaStatus) { if (!orgId) return;
    if(status==='archived'){setReason('');setArchiveId(idea.id);return;}
    setArchiveId('');
    try { await ideasService.update(orgId, idea.id, { status }); setIdeas(prev => prev.map(i => i.id === idea.id ? { ...i, status } : i)); } catch { toast.error('Não foi possível atualizar o estado.'); } }
  async function setTrashed(idea:IdeaRecord,trashed:boolean){
    if(!orgId) return;
    if(!navigator.onLine){toast.warning('Reconecte para alterar a lixeira.');return;}
    try {
      await ideasService.setTrashed(orgId,idea.id,trashed);
      if(trashed){
        setIdeas(items=>items.filter(item=>item.id!==idea.id));
        setTrash(items=>[{...idea,trashedAt:new Date()},...items.filter(item=>item.id!==idea.id)]);
        setSelectedId('');
        toast.success('Ideia movida para a lixeira.',{action:{label:'Desfazer',onClick:()=>void setTrashed(idea,false)}});
      }else{
        await reload();
        setSelectedId(idea.id);
        toast.success('Ideia restaurada.');
      }
    }catch{toast.error('Não foi possível alterar a lixeira.');}
  }
  async function addRelation() { if (!orgId || !selected || !relationId || selected.id === relationId) return; const target = ideas.find(i => i.id === relationId); if (!target || selected.relations.some(r => r.id === target.id)) return; const inverse = { id: selected.id, label: relationLabel }; const relation: IdeaRelation = { id: target.id, label: relationLabel }; try { await Promise.all([ideasService.update(orgId, selected.id, { relations: [...selected.relations, relation] }), ideasService.update(orgId, target.id, { relations: [...target.relations, inverse] })]); setIdeas(prev => prev.map(i => i.id === selected.id ? { ...i, relations: [...i.relations, relation] } : i.id === target.id ? { ...i, relations: [...i.relations, inverse] } : i)); setRelationId(''); toast.success('Ideias conectadas.'); } catch { toast.error('Não foi possível criar a conexão.'); } }
  async function removeRelation(id: string) { if (!orgId || !selected) return; const target = ideas.find(i => i.id === id); try { await Promise.all([ideasService.update(orgId, selected.id, { relations: selected.relations.filter(r => r.id !== id) }), target ? ideasService.update(orgId, id, { relations: target.relations.filter(r => r.id !== selected.id) }) : Promise.resolve()]); setIdeas(prev => prev.map(i => i.id === selected.id ? { ...i, relations: i.relations.filter(r => r.id !== id) } : i.id === id ? { ...i, relations: i.relations.filter(r => r.id !== selected.id) } : i)); } catch { toast.error('Não foi possível remover a conexão.'); } }
  async function handleImage(file?: File) { if (!file) return; if (!file.type.startsWith('image/')) { toast.error('Escolha um arquivo de imagem.'); return; } setUploading(true); try { const url = await uploadToR2(file, 'brainstorm'); setForm(f => ({ ...f, imageUrl: url })); toast.success('Imagem anexada ao R2.'); } catch { toast.error('Falha ao enviar a imagem.'); } finally { setUploading(false); } }
  async function toggleGraphFullscreen() { const element = graphRef.current; if (!element) return; try { if (document.fullscreenElement) await document.exitFullscreen(); else await element.requestFullscreen(); } catch { toast.error('Não foi possível abrir o gráfico em tela cheia.'); } }
  const canvasPath = (id: string) => standalone ? `/ideas-studio/canvas/${id}` : `/canvas/${id}`;
  async function sendIdeaToCanvas() { if (!orgId || !selected || !canvasChoice) return; try { await ideasService.update(orgId, selected.id, { canvasIds: [...new Set([...selected.canvasIds, canvasChoice])] }); setIdeas(prev=>prev.map(i=>i.id===selected.id?{...i,canvasIds:[...new Set([...i.canvasIds,canvasChoice])]}:i)); navigate(`${canvasPath(canvasChoice)}?ideaId=${encodeURIComponent(selected.id)}&from=${standalone ? 'ideas-studio' : 'ideas'}`); } catch { toast.error('Não foi possível conectar a ideia ao Canvas.'); } }
  function handleFormKeys(event: ReactKeyboardEvent<HTMLFormElement>) {
    const key=event.key.toLowerCase();
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&!event.nativeEvent.isComposing&&(key==='z'||key==='y')){
      event.preventDefault();
      if(!saving&&!uploading) draft.step(key==='y'||event.shiftKey?'redo':'undo');
      return;
    }
    if (event.key === 'Escape' && !saving && !uploading) { event.preventDefault(); setShowForm(false); }
    if (event.key !== 'Tab') return;
    const controls = Array.from(formRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]') || []).filter(element => element.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  const setIdeaTags = (tag: string) => setSearch(tag);

  const actions = (
    <div className="studio-actions flex items-center gap-2">
      {!standalone && (
        <a
          href={`${window.location.origin}/ideas-studio`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-sm text-slate-200 hover:bg-white/[.08]"
        >
          <ExternalLink size={15} /> Abrir Estúdio de Ideias
        </a>
      )}
      <div
        ref={toolsRef}
        className="relative"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setToolsOpen(false);
        }}
      >
        <button
          aria-expanded={toolsOpen}
          aria-label="Ferramentas"
          aria-controls="idea-tools-menu"
          onClick={() => setToolsOpen((open) => !open)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-3 text-sm text-slate-200 hover:bg-white/[.08]"
        >
          <Wrench size={15} />
          <span>Ferramentas</span>
        </button>
        {toolsOpen && (
          <div
            id="idea-tools-menu"
            className="absolute right-0 top-full z-30 mt-2 max-h-[65dvh] overflow-y-auto overscroll-contain w-64 rounded-2xl border border-white/10 bg-[#101a28] p-2 shadow-2xl"
          >
            {standalone && (
              <p className="border-b border-white/10 px-3 py-2 text-xs text-slate-300">
                {ideas.length} ideias · {ideas.filter((i) => i.status === 'inbox').length} na entrada ·{' '}
                {collections.length} coleções · {ideas.reduce((n, i) => n + i.relations.length, 0) / 2} conexões
              </p>
            )}
            <IdeaRecovery trash={trash} org={orgId||""} uid={userId} restore={idea=>setTrashed(idea,false)} reload={reload}/>
            {getIdeaTools().map((tool) => (
              <button
                key={tool.id}
                onClick={() => {
                  void tool.run({ ideas });
                  setToolsOpen(false);
                }}
                className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-white/[.06]"
              >
                <span className="block text-sm text-slate-100">{tool.label}</span>
                <span className="mt-1 block text-[10px] leading-4 text-slate-500">{tool.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        aria-label="Guardar ideia"
        onClick={openCreate}
        className="inline-flex items-center gap-2 rounded-xl bg-teal-300 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/15 transition hover:bg-teal-200"
      >
        <Plus size={17} />
        <span>Guardar ideia</span>{' '}
        <kbd className="ml-1 hidden rounded bg-black/10 px-1.5 py-0.5 text-[10px] sm:inline">⌘ ⇧ I</kbd>
      </button>
    </div>
  );
  const filters = (
    <>
      <HubSelect
        aria-label="Filtrar por coleção"
        value={collectionFilter}
        onChange={(e) => setCollectionFilter(e.target.value)}
        className="rounded-xl border border-white/10 bg-[#0d1420] px-3 py-2.5 text-sm text-slate-300"
      >
        <option value="">Todas as coleções</option>
        {collections.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </HubSelect>
      <HubSelect
        aria-label="Filtrar por estado"
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as IdeaStatus | 'all')}
        className="rounded-xl border border-white/10 bg-[#0d1420] px-3 py-2.5 text-sm text-slate-300"
      >
        <option value="all">Todos os estados</option>
        {statuses.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </HubSelect>
      <HubSelect
        aria-label="Filtrar por etiqueta"
        value={tagFilter}
        onChange={(e) => setTagFilter(e.target.value)}
        className="rounded-xl border border-white/10 bg-[#0d1420] px-3 py-2.5 text-sm text-slate-300"
      >
        <option value="">Todas as etiquetas</option>
        {[...new Set(ideas.flatMap((i) => i.tags))].sort().map((tag) => (
          <option key={tag}>{tag}</option>
        ))}
      </HubSelect>
      <HubSelect
        aria-label="Filtrar por tipo"
        value={kindFilter}
        onChange={(e) => setKindFilter(e.target.value)}
        className="rounded-xl border border-white/10 bg-[#0d1420] px-3 py-2.5 text-sm text-slate-300"
      >
        <option value="">Todos os tipos</option>
        {[...new Set(graphNodes.map((n) => n.nodeKind))].map((kind) => (
          <option key={kind} value={kind}>
            {studioKindLabel[kind]}
          </option>
        ))}
      </HubSelect>
      {mode==='graph'&&<HubSelect aria-label="Camadas do mapa" value={layer} onChange={e=>{setLayer(e.target.value);setKindFilter('');setCollectionFilter('');setTagFilter('');setReminderFilter(false);setStatusFilter('all')}}>
      <option value="ideas">Ideias e Hub</option><option value="all">Incluir memórias aprovadas</option><option value="memories">Só memórias</option><option value="isolated">Memórias isoladas</option>
      </HubSelect>}
      <button
        type="button"
        aria-pressed={reminderFilter}
        onClick={() => setReminderFilter((v) => !v)}
        className={`rounded-xl border px-3 py-2.5 text-xs ${reminderFilter ? 'border-amber-300/40 bg-amber-300/10 text-amber-200' : 'border-white/10 text-slate-400 hover:text-white'}`}
      >
        Retomar hoje
      </button>
    </>
  );
  return <main className={`idea-bank-page min-h-full bg-[#080d16] text-slate-100 ${standalone ? 'ideas-studio-idea-page' : ''}`}><div className={`mx-auto flex min-h-full max-w-[1700px] flex-col gap-5 p-5 md:p-8 ${standalone ? 'ideas-studio-layout' : ''}`}>
    {!standalone && <>
    <header className={`flex flex-wrap items-end justify-between gap-4 ${standalone ? 'ideas-studio-page-header' : ''}`}><div><h1 className="text-3xl font-semibold tracking-tight">{standalone ? 'Estúdio de Ideias' : 'Banco de Ideias'}</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">{standalone ? 'Seu banco de ideias, referências e conexões.' : 'Guarde referências agora. Conecte os pontos quando a ideia começar a tomar forma.'}</p></div>{actions}</header>
    <section className={`hub-metric-grid grid gap-3 md:grid-cols-3 ${standalone ? 'ideas-studio-stats' : ''}`}><Stat icon={<Inbox size={16}/>} label="Na entrada" value={ideas.filter(i=>i.status==='inbox').length}/><Stat icon={<GitBranch size={16}/>} label="Conexões" value={ideas.reduce((n,i)=>n+i.relations.length,0)/2}/><Stat icon={<Layers3 size={16}/>} label="Coleções" value={collections.length}/></section>
    </>}
    <section className={`flex flex-wrap items-center gap-2 rounded-2xl border border-white/8 bg-white/[.025] p-3 ${standalone ? 'ideas-studio-filters' : ''}`}><div className="relative min-w-[190px] flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16}/><input aria-label="Buscar ideias e itens do Hub" value={search} onChange={e=>setSearch(e.target.value)} placeholder={researchMode?"Pesquisar temas, conceitos e decisões…":"Buscar ideia, link, etiqueta ou próximo passo…"} className="w-full rounded-xl border border-white/10 bg-[#0d1420] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-300/50"/></div>{standalone ? <div ref={filtersRef} className="studio-filter-anchor">
        <button type="button" aria-expanded={filtersOpen} aria-controls="studio-filter-options" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 text-sm aria-expanded:text-teal-200" onClick={()=>setFiltersOpen(v=>!v)}>
          <SlidersHorizontal size={15}/>Filtros{filterCount>0 && <span className="text-teal-300">{filterCount}</span>}
        </button>
        {filtersOpen && <div id="studio-filter-options" className="hub-panel" data-hub-popup="true">
          {filters}
          <button type="button" onClick={()=>{setCollectionFilter('');setStatusFilter('all');setTagFilter('');setKindFilter('');setReminderFilter(false);}}>Limpar filtros</button>
        </div>}
      </div> : filters}<div className="studio-modes flex rounded-xl border border-white/10 bg-[#0d1420] p-1">{([['graph', GitBranch, 'Mapa'], ['document',BookOpenText,'Documento'], ['mural', Grid2X2, 'Mural'], ['list', List, 'Lista'], ['memory', Brain, 'Memória'], ['radar', Radar, 'Radar']] as const).map(([id, Icon, label])=><button key={id} aria-label={label} aria-pressed={mode===id} onClick={()=>{setDetailsExpanded(false);setMode(id)}} title={label} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs ${mode===id?'bg-teal-300 text-slate-950':'text-slate-400 hover:text-white'}`}><Icon size={14}/><span className="hidden sm:inline">{label}</span></button>)}{!researchMode&&inspector.toggle}</div>{standalone && actions}</section>
    {researchMode&&orgId?<StudioKnowledge
      key={orgId+mode} orgId={orgId} userId={userId} owner={isOwner&&user?.emailVerified===true}
      radar={mode==='radar'} index={knowledgeIndex} filtered={filtered} selectedId={selectedId} ideas={ideas}
      select={setSelectedId} search={setSearch} reload={reload} create={openCreate}
      open={id=>{setSelectedId(id);setMode('graph');setSearch('');setTagFilter('');setKindFilter('');setReminderFilter(false);setStatusFilter('all');setCollectionFilter('');}}
      patch={(id,patch)=>setIdeas(items=>items.map(i=>i.id===id?{...i,...patch}:i))}
    />:<section style={{"--inspector-width":inspector.width+"px"} as CSSProperties} data-collapsed={inspector.collapsed} data-expanded={detailsExpanded&&!inspector.collapsed} className={`studio19-grid grid min-h-[590px] flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_350px] ${standalone ? 'ideas-studio-workspace' : ''}`}>
      <div ref={mode === 'graph' ? graphRef : null} className={`idea-graph-panel ideas-studio-graph-panel relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b1320] shadow-2xl ${mode === 'graph' ? 'h-[590px] min-h-[590px]' : 'min-h-[590px]'}`}>
        {loading ? <div className="flex h-full min-h-[590px] items-center justify-center text-teal-300"><LoaderCircle className="animate-spin"/></div> : filtered.length === 0 ? <Empty onCreate={openCreate} hasAny={ideas.length>0}/> : mode==='graph' ? <><IdeaConstellation scope={scope} ideas={filtered} selectedId={selectedId} onSelect={setSelectedId} backdrop={backdrop} clustered={clustered}/><div className="idea-graph-toolbar"><p className="idea-graph-summary"><span className="text-teal-200">{filtered.length} itens</span><span className="idea-graph-help"> · ideias e criações do Hub · arraste para explorar</span></p><div className="idea-graph-controls"><button aria-pressed={clustered} onClick={()=>setClustered(value=>!value)} className={`rounded-md px-2 py-1.5 text-xs ${clustered?'bg-teal-300 text-slate-950':'text-slate-300 hover:bg-white/10'}`}>Agrupar tipos</button><div className="idea-graph-backgrounds" role="group" aria-label="Fundo do gráfico">{([['deep','Azul'],['black','Preto'],['paper','Papel']] as const).map(([id,label])=><button key={id} aria-pressed={backdrop===id} onClick={()=>setBackdrop(id)} className={`rounded-md px-2 py-1.5 text-xs ${backdrop===id?'bg-teal-300 text-slate-950':'text-slate-300 hover:bg-white/10'}`}>{label}</button>)}</div><button onClick={()=>void toggleGraphFullscreen()} aria-label={graphFullscreen?'Sair da tela cheia':'Expandir gráfico'} title={graphFullscreen?'Sair da tela cheia':'Expandir gráfico'} className="rounded-lg p-2 text-slate-200 hover:bg-white/10">{graphFullscreen?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button></div></div><button onClick={()=>{setSelectedId('');}} className="absolute bottom-4 left-4 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-slate-300 backdrop-blur hover:text-white">Visão geral</button></> : mode==='document'?<DocumentView nodes={filtered} selected={selectedId} select={setSelectedId} edit={id=>{const idea=byIdeaId.get(id);if(idea)openForm(idea,true)}}/>: mode==='mural' ? <div ref={scrollRef} className="idea-mural grid auto-rows-max grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(i=><IdeaCard key={i.id} idea={i} active={i.id===selectedId} onClick={()=>setSelectedId(i.id)} onTag={setIdeaTags}/>)}</div> : <div ref={scrollRef} className="idea-list divide-y divide-white/5 overflow-y-auto">{filtered.map(i=><button key={i.id} onClick={()=>setSelectedId(i.id)} className={`flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-white/[.04] ${i.id===selectedId?'bg-teal-300/[.06]':''}`}><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-300/10 text-teal-200">{i.imageUrl?<img src={i.imageUrl} alt="" className="h-full w-full rounded-xl object-cover"/>:<Bookmark size={17}/>}</div><div className="min-w-0 flex-1"><div className="truncate font-medium">{i.title}</div><p className="mt-1 truncate text-xs text-slate-500">{i.body||i.url||'Sem anotação adicional'}</p></div><span className="hidden text-xs text-slate-500 sm:inline">{i.relations.length} conexões</span></button>)}</div>}
      </div>
      {inspector.handle}<aside id="studio-inspector" tabIndex={0} aria-label="Detalhes da seleção" key={selectedId} className={`ideas-studio-detail-panel flex flex-col rounded-3xl border border-white/10 bg-[#0d1420] p-5 ${mode === 'graph' ? 'min-h-0' : 'min-h-[590px]'}`}>
        {standalone && <button type="button" className="studio-expand-details" aria-expanded={detailsExpanded} onClick={()=>setDetailsExpanded(v=>!v)}>{detailsExpanded?'Voltar à visualização':'Ampliar detalhes'}</button>}
        {selected ? <><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold leading-snug">{selected.title}</h2>{selected.draftType&&<span className="mt-2 inline-flex rounded-full bg-indigo-300/10 px-2.5 py-1 text-[10px] text-indigo-200">Rascunho de {selected.draftType}</span>}</div><button onClick={()=>openEdit(selected)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">Editar</button></div>{selected.imageUrl&&<img src={selected.imageUrl} alt="Referência visual da ideia" className="mb-4 max-h-52 w-full rounded-2xl object-cover"/>}{selected.body&&<p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{selected.body}</p>}{(selected.audience||selected.problem||selected.promise||selected.hook||selected.channel||selected.nextStep||selected.revisitAt)&&<div className="mt-4 grid gap-2 rounded-xl border border-white/8 bg-white/[.025] p-3">{selected.audience&&<p className="text-xs text-slate-400"><span className="text-slate-500">Público/nicho · </span>{selected.audience}</p>}{selected.channel&&<p className="text-xs text-slate-400"><span className="text-slate-500">Canal · </span>{selected.channel}</p>}{selected.problem&&<p className="text-xs leading-5 text-slate-400"><span className="text-slate-500">Problema · </span>{selected.problem}</p>}{selected.promise&&<p className="text-xs leading-5 text-slate-400"><span className="text-slate-500">Promessa · </span>{selected.promise}</p>}{selected.hook&&<p className="text-xs leading-5 text-slate-400"><span className="text-slate-500">Gancho · </span>{selected.hook}</p>}{selected.nextStep&&<p className="text-xs leading-5 text-teal-100"><span className="text-teal-300/70">Próxima ação · </span>{selected.nextStep}</p>}{selected.revisitAt&&<p className="text-xs text-amber-200"><span className="text-amber-300/70">Retomar em · </span>{selected.revisitAt.toLocaleDateString('pt-BR')}</p>}</div>}{selected.url&&<a href={selected.url} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2 truncate rounded-xl border border-white/8 bg-white/[.03] p-3 text-sm text-teal-200 hover:bg-white/[.06]"><ExternalLink size={15}/><span className="truncate">{selected.url}</span></a>}<div className="mt-4 flex flex-wrap gap-1.5">{selected.tags.map(t=><button onClick={()=>setTagFilter(t)} key={t} className="rounded-full border border-teal-300/15 bg-teal-300/[.07] px-2.5 py-1 text-[11px] text-teal-100">#{t}</button>)}</div>{selected.collection&&<p className="mt-3 text-xs text-slate-500">Coleção <span className="text-slate-300">{selected.collection}</span></p>}
        <IdeaPortfolio key={'portfolio-'+selected.id} ideas={ideas} select={id=>{setSearch('');setTagFilter('');setKindFilter('');setReminderFilter(false);setStatusFilter('all');setCollectionFilter('');setSelectedId(id)}}/>
        {orgId&&<IdeaJourney key={selected.id} idea={selected} nodes={graphNodes} onMark={async note=>{
          const patch=await ideasService.research(orgId,selected.id,{source:'Decisão',at:Date.now(),by:userId,url:'',note})
          setIdeas(rows=>rows.map(row=>row.id===selected.id?{...row,...patch}:row))
        }} onLink={async id=>{
          try{await ideasService.connect(orgId,selected.id,id,true,'Produto');await reload();setSelectedId(selected.id)}
          catch{toast.error('Não foi possível vincular o produto.')}
        }}/>}
        <div className="mt-4 rounded-xl border border-white/8 bg-white/[.025] p-3"><p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Pranchetas conectadas</p>{selected.canvasIds.map(id=>{const board=canvases.find(c=>c.id===id);return board?<Link key={id} to={canvasPath(id)} className="mb-2 flex items-center gap-2 truncate text-xs text-indigo-200 hover:text-indigo-100"><Layers3 size={13}/>{board.title}</Link>:null;})}<div className="mt-2 flex gap-2"><HubSelect aria-label="Conectar a uma prancheta" value={canvasChoice} onChange={e=>setCanvasChoice(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#080d16] px-2 py-2 text-xs text-slate-300"><option value="">Escolha uma prancheta…</option>{canvases.filter(c=>!selected.canvasIds.includes(c.id)).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</HubSelect><button onClick={()=>void sendIdeaToCanvas()} disabled={!canvasChoice} className="rounded-lg bg-indigo-300 px-3 text-slate-950 disabled:opacity-40" title="Adicionar esta ideia ao Canvas"><ExternalLink size={14}/></button></div><button onClick={()=>navigate(standalone?'/ideas-studio/canvas':'/canvas')} className="mt-2 text-[10px] text-indigo-300 hover:text-indigo-200">Abrir todas as pranchetas →</button></div>
        <div className="mt-4 rounded-xl border border-indigo-300/15 bg-indigo-300/[.04] p-3"><p className="text-xs font-semibold text-indigo-100">Levar adiante</p><p className="mt-1 text-[11px] leading-4 text-slate-500">Crie um rascunho conectado para desenvolver esta ideia antes de cadastrar o item no módulo definitivo.</p><div className="mt-2 flex gap-2"><HubSelect aria-label="Tipo de rascunho" value={draftKind} onChange={e=>setDraftKind(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#080d16] px-2 py-2 text-xs text-slate-300">{draftTypes.map(type=><option key={type}>{type}</option>)}</HubSelect><button type="button" disabled={saving} onClick={()=>void createLinkedDraft(selected)} className="rounded-lg bg-indigo-300 px-3 text-xs font-semibold text-slate-950 disabled:opacity-50">Criar rascunho</button></div></div>
        <div className="mt-6 border-t border-white/8 pt-4"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Conexões</h3><span className="text-xs text-slate-500">{selectedGraphNode?.relations.length || 0}</span></div>{!selectedGraphNode?.relations.length?<p className="mb-3 text-xs leading-5 text-slate-500">Ligue esta ideia a outras para construir seu mapa de pensamento.</p>:<div className="mb-3 space-y-1.5">{(selectedGraphNode?.relations || []).map(r=>{const other=graphNodes.find(i=>i.id===r.id);return other?<div key={r.id} className="group flex items-center gap-2 rounded-xl bg-white/[.035] p-2"><button onClick={()=>setSelectedId(other.id)} className="min-w-0 flex-1 text-left"><span className="block truncate text-sm text-slate-200">{other.title}</span><span className="text-[10px] text-slate-500">{r.label} · {studioKindLabel[other.nodeKind]}</span></button>{selected.relations.some(link=>link.id===other.id)&&<button onClick={()=>void removeRelation(other.id)} title="Desconectar" aria-label={`Desconectar ${other.title}`} className="idea-disconnect text-slate-400 hover:text-rose-300"><X size={14}/></button>}</div>:null;})}</div>}<div className="grid gap-2"><HubSelect aria-label="Ideia para conectar" value={relationId} onChange={e=>setRelationId(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-xs text-slate-300"><option value="">Escolha uma ideia…</option>{ideas.filter(i=>i.id!==selected.id&&!selected.relations.some(r=>r.id===i.id)).map(i=><option value={i.id} key={i.id}>{i.title}</option>)}</HubSelect><div className="flex gap-2"><HubSelect aria-label="Tipo de conexão" value={relationLabel} onChange={e=>setRelationLabel(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d16] px-2 py-2 text-xs text-slate-300">{relationTypes.map(t=><option key={t}>{t}</option>)}</HubSelect><button aria-label="Conectar ideias" onClick={()=>void addRelation()} disabled={!relationId} className="rounded-xl bg-teal-300 px-3 text-slate-950 disabled:opacity-40"><Link2 size={15}/></button></div></div></div>
        <div className="mt-auto space-y-3 border-t border-white/8 pt-4">{archiveId===selected.id&&orgId&&<div className="space-y-2 text-xs"><label>Motivo do arquivamento<textarea className="mt-1 w-full rounded-lg border border-white/15 bg-transparent p-2" maxLength={650} value={reason} onChange={e=>setReason(e.target.value)}/></label>
        <button type="button" disabled={!reason.trim()||saving} className="mr-3 text-primary-400 disabled:opacity-50" onClick={async()=>{
         setSaving(true);
         try{const patch=await ideasService.research(orgId,selected.id,{source:'Decisão',note:'Arquivamento · '+reason.trim(),at:Date.now(),by:userId,url:''},undefined,true);
         setIdeas(old=>old.map(i=>i.id===selected.id?{...i,...patch}:i));setArchiveId('');}
         catch{toast.error('Não foi possível registrar o arquivamento. Verifique a conexão e o limite de 100 registros.');}finally{setSaving(false)}
        }}>Confirmar arquivamento</button><button type="button" onClick={()=>setArchiveId('')}>Cancelar</button></div>}<label htmlFor="idea-status" className="block text-xs font-medium text-slate-400">Estado da ideia</label><HubSelect id="idea-status" value={selected.status} onChange={e=>void setStatus(selected,e.target.value as IdeaStatus)} className="w-full rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-slate-200">{statuses.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</HubSelect><div className="flex gap-2"><button onClick={()=>void setTrashed(selected,true)} className="flex items-center gap-2 rounded-xl border border-rose-400/20 px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10"><Trash2 size={14}/> Mover para a lixeira</button><span className="ml-auto self-center text-[10px] text-slate-600">Salva na organização</span></div></div></> : selectedGraphNode?.system ? <div className="flex flex-col"><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold leading-snug">{selectedGraphNode.title}</h2><p className="mt-2 text-xs text-teal-200">{studioKindLabel[selectedGraphNode.nodeKind]}</p></div></div>{selectedGraphNode.subtitle&&<p className="text-xs text-slate-500">{selectedGraphNode.subtitle}</p>}{selectedGraphNode.body&&<p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-300">{selectedGraphNode.body}</p>}<h3 className="mb-2 mt-6 text-sm font-semibold">Conexões <span className="text-slate-500">{selectedGraphNode.relations.length}</span></h3><div className="space-y-1.5">{selectedGraphNode.relations.map(relation=>{const other=graphNodes.find(node=>node.id===relation.id);return other?<button key={relation.id} onClick={()=>setSelectedId(other.id)} className="flex w-full items-center gap-2 rounded-xl bg-white/[.035] p-3 text-left hover:bg-white/[.07]"><span className="min-w-0 flex-1 truncate text-sm">{other.title}</span><span className="text-[10px] text-slate-500">{studioKindLabel[other.nodeKind]}</span></button>:null;})}</div> {selectedGraphNode.nodeKind==='memory'&&<div className="my-4 grid gap-2">
       <HubSelect aria-label="Vincular memória ao mapa" value="" onChange={event=>{
        const id=event.target.value;if(!id||!library.records)return;
        try{library.write(library.records.map(m=>m.id===selectedGraphNode.sourceId?{...m,links:[...new Set([...m.links,id])]}:m));toast.success('Vínculo local criado.')}catch{toast.error('Não foi possível salvar o vínculo.')}
       }}><option value="">Conectar a um item…</option>{graphNodes.filter(n=>n.id!==selectedGraphNode.id&&!selectedGraphNode.relations.some(r=>r.id===n.id)).map(n=><option key={n.id} value={n.id}>{studioKindLabel[n.nodeKind]} · {n.title}</option>)}</HubSelect>
       <button className="rounded-lg p-2 border border-current" onClick={()=>{if(!draft.begin())return;setEditing(null);setForm(prev=>prev.title||prev.body?prev:{...prev,title:selectedGraphNode.title,body:selectedGraphNode.body});setShowForm(true)}}>Criar rascunho de ideia</button>
       <small>Ao salvar a ideia, o texto será compartilhado com a organização.</small></div>}
       {selectedGraphNode.targetPath&&<Link to={selectedGraphNode.targetPath} className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-200">Abrir no Hub <ExternalLink size={15}/></Link>}<p className="mt-3 text-[10px] leading-4 text-slate-600">{selectedGraphNode.nodeKind==='memory'?'Memória deste navegador. Altere o conteúdo em Wiki e Memória.':'Este item é sincronizado automaticamente a partir do Hub. Edite-o no módulo de origem.'}</p></div> : <div className="flex flex-1 flex-col items-center justify-center text-center"><GitBranch className="mb-3 text-teal-300"/><h3 className="font-medium">Seu espaço de conexões</h3><p className="mt-2 text-xs leading-5 text-slate-500">Selecione um nó no mapa ou um cartão para ver detalhes e criar relações.</p></div>}</aside>
    </section>}<p className={`text-center text-[11px] text-slate-600 ${standalone ? 'ideas-studio-footnote' : ''}`}>As ideias são privadas da sua organização · imagens armazenadas no R2 · <span className="text-slate-500">Ctrl/⌘ + Shift + I para capturar</span></p>
  </div>
  {showForm && <div onMouseDown={event => { if (!saving && !uploading && event.target === event.currentTarget) setShowForm(false); }} className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
    <form ref={formRef} data-writing={writing} onInvalidCapture={()=>write(false)} role="dialog" aria-modal="true" aria-labelledby="idea-form-title" onKeyDown={handleFormKeys} onSubmit={saveIdea} className="idea-editor flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#101a28] shadow-2xl">
      <div className="flex shrink-0 items-start justify-between border-b border-white/8 px-6 py-4">
        <div><h2 id="idea-form-title" className="text-xl font-semibold">{editing ? 'Editar ideia' : 'Guardar uma ideia'}</h2><p className="mt-1 text-xs text-slate-500">Título e texto são obrigatórios. Link e imagem são opcionais.</p></div>
        <button type="button" className="ml-auto flex items-center gap-2 rounded-lg px-2 text-sm text-primary-400" title="Modo escrita" aria-label="Modo escrita" aria-pressed={writing} onClick={()=>{write(v=>!v);formRef.current?.querySelector('textarea')?.focus()}}><PenLine size={17}/><span className="hidden sm:inline">{writing?'Ver campos':'Escrever'}</span></button>
        <button type="button" aria-label="Fechar editor de ideia"  disabled={saving || uploading} onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18}/></button>
      </div>
      <fieldset disabled={saving} className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto px-6 py-4 overscroll-contain">
        {!writing&&<IdeaHistory draft={draft} busy={saving||uploading}/>}
        <label className="grid gap-1.5 text-xs text-slate-400">Título <span className="text-teal-300">Obrigatório</span><input autoFocus required value={form.title} onChange={e => setForm(f => ({...f, title:e.target.value}))} placeholder="Dê um nome para esta ideia" className="w-full rounded-xl border border-white/10 bg-[#080d16] px-4 py-3 text-base text-white outline-none focus:border-teal-300/50"/></label>
        <label className="grid gap-1.5 text-xs text-slate-400">Sua ideia <span className="text-teal-300">Obrigatório</span><textarea required value={form.body} onChange={e => setForm(f => ({...f, body:e.target.value}))} placeholder="Descreva a ideia, o contexto ou por que quer guardar…" rows={5} className="w-full resize-y rounded-xl border border-white/10 bg-[#080d16] px-4 py-3 text-sm leading-6 text-white outline-none focus:border-teal-300/50"/></label>
        {writing&&<p className="text-xs text-text-muted">{form.body.match(/\S+/g)?.length??0} palavras · {form.body.length} caracteres</p>}
        <div data-secondary className="space-y-4"><div className="grid gap-3 md:grid-cols-2"><label className="grid gap-1.5 text-xs text-slate-400">Link de referência <span className="text-slate-600">Opcional</span><input type="url" value={form.url} onChange={e => setForm(f => ({...f, url:e.target.value}))} placeholder="https://…" className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Coleção <span className="text-slate-600">Opcional</span><input value={form.collection} onChange={e => setForm(f => ({...f, collection:e.target.value}))} placeholder="Ex.: Ganchos para Reels" className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label></div>
        <label className="grid gap-1.5 text-xs text-slate-400">Etiquetas <span className="text-slate-600">Opcional, separadas por vírgula</span><input value={form.tags} onChange={e => setForm(f => ({...f, tags:e.target.value}))} placeholder="saúde, vídeo, produto próprio" className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label>
        <details className="rounded-2xl border border-white/10 bg-white/[.02] p-4" open={Boolean(form.audience || form.problem || form.promise || form.hook || form.channel || form.nextStep || form.revisitAt)}><summary className="cursor-pointer text-sm font-medium text-teal-100">Desenvolver esta ideia <span className="ml-1 text-xs font-normal text-slate-500">nicho, público, promessa e próxima ação (opcional)</span></summary><div className="mt-4 grid gap-3 md:grid-cols-2"><label className="grid gap-1.5 text-xs text-slate-400">Público ou nicho<input value={form.audience} onChange={e=>setForm(f=>({...f,audience:e.target.value}))} placeholder="Para quem é?" className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Canal de aquisição<input value={form.channel} onChange={e=>setForm(f=>({...f,channel:e.target.value}))} placeholder="YouTube, blog, Instagram…" className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Problema percebido<textarea rows={2} value={form.problem} onChange={e=>setForm(f=>({...f,problem:e.target.value}))} placeholder="Qual necessidade ou desejo aparece?" className="resize-y rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Promessa ou resultado<textarea rows={2} value={form.promise} onChange={e=>setForm(f=>({...f,promise:e.target.value}))} placeholder="Que transformação pode oferecer?" className="resize-y rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Gancho inicial<textarea rows={2} value={form.hook} onChange={e=>setForm(f=>({...f,hook:e.target.value}))} placeholder="Uma frase, pergunta ou ângulo" className="resize-y rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400">Próxima ação<textarea rows={2} value={form.nextStep} onChange={e=>setForm(f=>({...f,nextStep:e.target.value}))} placeholder="Ex.: validar o nicho, pesquisar referências…" className="resize-y rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label><label className="grid gap-1.5 text-xs text-slate-400 md:col-span-2">Lembrar de retomar em<input type="date" value={form.revisitAt} onChange={e=>setForm(f=>({...f,revisitAt:e.target.value}))} className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-teal-300/50"/></label></div></details>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-white/15 p-3">{form.imageUrl ? <><img src={form.imageUrl} alt="Imagem anexada à ideia" className="h-16 w-20 rounded-lg object-cover"/><button type="button" onClick={() => setForm(f => ({...f, imageUrl:''}))} className="text-xs text-rose-300">Remover imagem</button></> : <label className="idea-image-picker flex cursor-pointer items-center gap-2 text-xs text-slate-400"><Upload size={15}/>{uploading ? 'Enviando para o R2…' : 'Anexar imagem (opcional)'}<input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={e => void handleImage(e.target.files?.[0])}/></label>}<span className="ml-auto text-[10px] text-slate-600">Referências visuais ficam junto da ideia</span></div>
        </div>{archiving&&<label className="grid gap-1.5 text-xs text-slate-400">Motivo do arquivamento<textarea required maxLength={650} className="rounded-xl border border-white/10 bg-transparent p-2 text-white" value={archiveNote} onChange={e=>setArchiveNote(e.target.value)}/></label>}
        <label data-secondary className="grid gap-1.5 text-xs text-slate-400">Estado<HubSelect value={form.status} onChange={e => setForm(f => ({...f, status:e.target.value as IdeaStatus}))} className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white">{statuses.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}</HubSelect></label>
      </fieldset>
      <div className="sticky bottom-0 flex shrink-0 justify-end gap-2 border-t border-white/8 bg-[#101a28] px-6 py-4"><button type="button" disabled={saving || uploading} onClick={() => setShowForm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300">Fechar</button><button disabled={saving || uploading || !draft.online || !form.title.trim() || !form.body.trim()} className="rounded-xl bg-teal-300 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Salvando…' : 'Salvar ideia'}</button></div>
    </form>
  </div>}
  </main>;
}
function Stat({icon,label,value}:{icon:ReactNode;label:string;value:number}) { return <div className="hub-metric-tile flex items-center gap-3"><span data-hub-metric-icon="true" className="text-teal-200">{icon}</span><div><p data-hub-metric-value="true">{value}</p><p data-hub-metric-label="true">{label}</p></div></div>; }
function IdeaCard({idea,active,onClick,onTag}:{idea:IdeaRecord;active:boolean;onClick:()=>void;onTag:(tag:string)=>void}) { return <article tabIndex={0} role="button" aria-label={`Abrir ${idea.title}`} aria-pressed={active} onKeyDown={event=>{if(event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onClick();}}} onClick={onClick} className={`group cursor-pointer overflow-hidden rounded-2xl border bg-[#101a28] transition hover:-translate-y-0.5 hover:border-teal-300/30 hover:shadow-xl ${active?'border-teal-300/50 shadow-lg shadow-teal-900/20':'border-white/8'}`}>{idea.imageUrl&&<img src={idea.imageUrl} alt="Referência visual da ideia" className="h-36 w-full object-cover transition duration-500 group-hover:scale-[1.02]"/>}<div className="p-4"><div className="mb-2 flex items-center justify-between gap-2"><span className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">{statuses.find(s=>s.id===idea.status)?.name}</span>{idea.relations.length>0&&<span className="flex items-center gap-1 text-[10px] text-slate-500"><GitBranch size={11}/>{idea.relations.length}</span>}</div><h3 className="line-clamp-2 font-semibold leading-snug">{idea.title}</h3>{idea.body&&<p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-slate-400">{idea.body}</p>}{idea.url&&<p className="mt-3 truncate text-[10px] text-sky-300">↗ {idea.url}</p>}<div className="mt-3 flex flex-wrap gap-1">{idea.tags.slice(0,4).map(t=><button key={t} onClick={e=>{e.stopPropagation();onTag(t)}} className="rounded-full bg-white/[.05] px-2 py-1 text-[10px] text-slate-400 hover:text-teal-200">#{t}</button>)}</div></div></article>; }
function Empty({onCreate,hasAny}:{onCreate:()=>void;hasAny:boolean}) { return <div className="idea-empty flex h-full min-h-0 flex-col items-center justify-center p-8 text-center"><span className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-teal-300/10 text-teal-200"><Sparkles/></span><h2 className="text-lg font-semibold">{hasAny?'Nada por aqui com esses filtros':'Comece sua constelação de ideias'}</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">{hasAny?'Tente mudar a busca, coleção ou estado selecionado.':'Guarde um pensamento, uma imagem ou um link. Depois, conecte os pontos e descubra novas relações.'}</p>{!hasAny&&<button onClick={onCreate} className="mt-5 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-bold text-slate-950"><Plus size={15} className="mr-1 inline"/>Guardar primeira ideia</button>}</div>; }

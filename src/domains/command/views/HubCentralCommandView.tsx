import {brDay} from '@/shared/intelligence';
import {useUI} from '@/contexts/UIContext';
import {Ambient17} from '../living17/Ambient17';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, GripVertical, History, Maximize2, Minimize2, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { titles, useOrbitLayout, type Panel, type Widget } from '../hooks/useOrbitLayout';
import { ExecutivePulse, readNumber } from '../components/ExecutivePulse';
import { useExecutiveCash } from '../hooks/useExecutiveCash';
import { AgentPanel, CashPanel, QuickLinks, widgetIcons } from '../components/ExecutivePanels';
import type { GlobeQuality } from '../components/InteractiveSalesGlobe';
import './Executive.css';

const PriorityDrawer=lazy(()=>import('../intelligence26/PriorityDrawer'));
const Globe = lazy(() => import('../components/InteractiveSalesGlobe').then(module => ({ default: module.InteractiveSalesGlobe })));

export default function HubCentralCommandView() {
  const { orgId, uid, can, isOwner } = useOrgQueryScope();
  const {workspaceKey,profile}=useUI();
  const storage = `hub-executive:v2:${uid}:${orgId}`+(profile&&profile!=='general'?':'+workspaceKey:'');
  return <Dashboard key={storage} storage={storage} org={orgId} uid={uid} finance={can('MANAGE_FINANCE')} owner={isOwner} />;
}

const FiscalBridge188 = lazy(() => import('@/shared/components/FiscalBridge188'));

function Dashboard({ storage, org, uid, finance, owner }: {
  storage: string; org?: string; uid?: string; finance: boolean; owner: boolean;
}) {
  const [priority,setPriority]=useState(false);
  const {density,setDensity}=useUI();
  const [editing, setEditing] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [ambient, setAmbient] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const orbitRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => setAmbient(document.fullscreenElement === orbitRef.current);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  useEffect(() => {
    if (!ambient) return;
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [ambient]);
  async function toggleAmbient() {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement === orbitRef.current) await document.exitFullscreen();
      else {
        setClock(new Date());
        await orbitRef.current?.requestFullscreen();
      }
    } catch { setFullscreenError(true); }
  }
  const [quality, setQuality] = useState<GlobeQuality>(() => {
    const saved = localStorage.getItem('hub-globe-quality');
    return saved === 'economy' || saved === 'high' ? saved : 'auto';
  });
  const popover = useRef<HTMLDivElement>(null);
  const drag = useRef<Widget | null>(null);
  useOutsideDismiss(editing, () => setEditing(false), popover);
  const { panels, focus, flipFocus, profiles, active, activate, move, toggle, left, setLeft, reset, saveError } = useOrbitLayout(storage);
  const [awake, setAwake] = useState(!document.hidden);
  useEffect(() => {
    const update = () => setAwake(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  const masked = useHubPrivacy();
  const replay = replayOpen && finance && !masked && !ambient;
  useEffect(() => {
    if (masked || ambient || !finance) setReplayOpen(false);
  }, [masked, ambient, finance]);
  const visible = focus || ambient || replay ? [] : panels.filter(item => item.visible);
  const dailyKey=storage+':brief30';
  useEffect(()=>{
    if(!owner||!org||!uid||!awake||masked||ambient||focus||replay||editing||priority)return;
    try {
      const day=brDay(Date.now());
      if(localStorage.getItem(dailyKey)==='yes'&&localStorage.getItem(dailyKey+':seen')!==day&&!document.querySelector('dialog[open],[role="dialog"]')){
        localStorage.setItem(dailyKey+':seen',day);
        setPriority(true);
      }
    } catch { /* Optional, manual access remains available. */ }
  },[owner,org,uid,awake,masked,ambient,focus,replay,editing,priority,dailyKey]);
  const [pulse, setPulse] = useState(false);
  const [since] = useState(() => readNumber(storage + ':visit'));
  const [arrival] = useState(Date.now);
  const live = awake && finance && !masked && !ambient && !replay && (pulse || visible.some(item => item.expanded && (item.id === 'cash' || item.id === 'revenue')));
  const cash = useExecutiveCash(org, uid, live, since);
  useEffect(() => {
    if (!cash?.totals || !org || !uid || !finance || masked) return;
    try {
      if (readNumber(storage + ':visit') < arrival) localStorage.setItem(storage + ':visit', String(arrival));
    } catch { /* Armazenamento opcional. */ }
  }, [arrival, cash?.totals, finance, masked, org, storage, uid]);
  useEffect(() => {
    if (replay || ambient || masked || !finance) setPulse(false);
  }, [replay, ambient, masked, finance]);
  const split = left ? Math.min(left, Math.max(1, visible.length - 1)) : Math.ceil(visible.length / 2);
  const widget = ({ id, expanded, large }: Panel) => {
    const Icon = widgetIcons[id];
    return <section key={id} className="hub-panel orbit-widget" data-large={large && expanded}>
      <div className="orbit-row">
        <button type="button" className="orbit-heading" aria-expanded={expanded} onClick={() => toggle(id, 'expanded')}>
          <Icon size={17} />{titles[id]}<ChevronDown size={15} />
        </button>
        {expanded && <button type="button" aria-label={`${large ? 'Reduzir' : 'Ampliar'} ${titles[id]}`} onClick={() => toggle(id, 'large')}>
          {large ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>}
      </div>
      {expanded && awake && (id === 'links' ? <QuickLinks large={large} /> : id === 'agent' ?
        <AgentPanel org={org} large={large} masked={masked} /> :
        <CashPanel revenue={id === 'revenue'} large={large} totals={cash?.totals}
          message={!finance ? 'Acesso restrito' : masked ? 'R$ ****' : cash?.message} />)}
      {expanded && awake && id === 'cash' && owner && !masked && !replay && !ambient && (
        <Suspense fallback={null}><FiscalBridge188 /></Suspense>
      )}
    </section>;
  };
  return <div ref={orbitRef} className="orbit" data-focus={!visible.length} data-ambient={ambient} data-replay={replay}>
    {ambient && <div className="orbit-ambient-clock" aria-label="Hora atual"><Ambient17 masked={masked}/>{masked ? '****' : clock.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}<button type="button" onClick={() => void toggleAmbient()}>Sair do modo ambiente</button></div>}
    {owner && !masked && !ambient && !replay && priority && <Suspense fallback={<span role="status">Abrindo pendências…</span>}><PriorityDrawer dailyKey={dailyKey} onClose={()=>setPriority(false)}/></Suspense>}
    <div className="orbit-tools">
      {owner && !masked && !ambient && !replay && <button type="button" onClick={()=>setPriority(true)}>Pendências</button>}
      {finance && !masked && !ambient && !replay && org && uid && <ExecutivePulse storage={storage} since={since}
        open={pulse} toggle={setPulse} totals={cash?.totals} message={cash?.message}/>}
      {owner && <Link to="/business">Negócios</Link>}
      {finance && !masked && <button type="button" aria-pressed={replay} onClick={() => setReplayOpen(!replay)}>
        <History size={15}/>{replay ? 'Fechar replay' : 'Hub Replay'}
      </button>}
      {!replay && <>
      <button type="button" onClick={() => void toggleAmbient()}>Modo ambiente</button>
      <div ref={popover} className="relative">
        <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}><SlidersHorizontal size={15}/> Layout</button>
        {editing && <div className="hub-panel orbit-editor" data-hub-popup>
          <strong>Layout neste dispositivo</strong>
          <div className="orbit-row">{profiles.map((label, index) =>
            <button key={label} type="button" aria-pressed={active === index} onClick={() => activate(index)}>{label}</button>)}</div>
          <p>Arraste ou use as setas para ordenar os painéis.</p>
          {panels.map(({ id, visible: shown }, i) => <div key={id} className="orbit-row" draggable
            onDragStart={event => { drag.current = id; event.dataTransfer.setData('text/plain', id); }}
            onDragOver={event => event.preventDefault()} onDragEnd={() => { drag.current = null; }}
            onDrop={event => { event.preventDefault(); if (drag.current) move(drag.current, i); drag.current = null; }}>
            <GripVertical size={14}/><span>{titles[id]}</span>
            <button type="button" aria-label={`Subir ${titles[id]}`} disabled={!i} onClick={() => move(id, i - 1)}><ArrowUp size={15}/></button>
            <button type="button" aria-label={`Descer ${titles[id]}`} disabled={i === panels.length - 1} onClick={() => move(id, i + 1)}><ArrowDown size={15}/></button>
            <button type="button" aria-label={`${shown ? 'Ocultar' : 'Mostrar'} ${titles[id]}`} onClick={() => { if (focus) flipFocus(); toggle(id, 'visible'); }}>
              {shown ? <Eye size={15}/> : <EyeOff size={15}/>}
            </button>
          </div>)}
          {panels.filter(panel => panel.visible).length > 2 && <>
            <p>Quantidade de painéis à esquerda</p>
            <div className="orbit-row" role="group" aria-label="Painéis à esquerda">
              {[0,1,2,3].filter(n => n < panels.filter(panel => panel.visible).length).map(n =>
                <button key={n} type="button" aria-pressed={n === left} onClick={() => setLeft(n)}>{n || 'Automática'}</button>)}
            </div>
          </>}
          <p>Densidade do Hub</p>
          <div className="orbit-row flex-wrap" role="group" aria-label="Densidade do Hub">
            {(['compact','comfortable','spacious'] as const).map(value=>
              <button key={value} type="button" aria-pressed={density===value} onClick={()=>setDensity(value)}>
                {{compact:'Compacta',comfortable:'Equilibrada',spacious:'Confortável'}[value]}
              </button>)}
          </div>
          <p>Qualidade do globo</p>
          <div className="orbit-row" role="group" aria-label="Qualidade do globo">
            {(['auto', 'economy', 'high'] as const).map(value =>
              <button key={value} type="button" aria-pressed={quality === value} onClick={() => {
                setQuality(value);
                localStorage.setItem('hub-globe-quality', value);
              }}>
                {{ auto: 'Automática', economy: 'Econômica', high: 'Alta' }[value]}
              </button>)}
          </div>
          <div className="orbit-row"><button type="button" onClick={() => { reset(); if (focus) flipFocus(); }}><RotateCcw size={14}/> Restaurar</button>
            <button type="button" onClick={() => setEditing(false)}>Concluir</button></div>
        </div>}
      </div>
      <button type="button" onClick={() => { if (!panels.some(p => p.visible)) reset(); if (focus || visible.length) flipFocus(); }} aria-expanded={!!visible.length}>
        {visible.length ? <EyeOff size={15}/> : <Eye size={15}/>}
        {visible.length ? 'Recolher painéis' : 'Mostrar painéis'}
      </button>
      </>}
    </div>
    {fullscreenError && <p role="status">O navegador bloqueou a tela cheia. Use o botão de recolher painéis para ampliar o globo.</p>}
    {saveError && <p role="status">Layout disponível apenas nesta sessão.</p>}
    <div className="orbit-grid">
      <div className="orbit-side">{visible.slice(0, split).map(widget)}</div>
      <div className="orbit-planet">
        <Suspense fallback={<span role="status">Carregando mapa de vendas…</span>}>
          <Globe focus={!visible.length && !replay} quality={quality} replay={replay} ambient={ambient} reportOrg={owner ? org : undefined}/>
        </Suspense>
      </div>
      <div className="orbit-side">{visible.slice(split).map(widget)}</div>
    </div>
  </div>;
}

import { useOfficeLife } from './useOfficeLife';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Minimize2, Move, PartyPopper, Sparkles, Trash2, Users } from 'lucide-react';
import { agentPose, HabblaudCharacter } from '../officeArt/HabblaudCharacter';
import { currency, furniture, getFloorAgents, officeActivityLabel, propCatalog, roomKinds, statusColor, statusLabel } from './officeModel';
import type { OfficeAccessibility, OfficeAgent, OfficeArea, OfficeCelebration, OfficeFloor, OfficeFloorStyle, OfficeMeeting, OfficeMetrics, OfficeProp, OfficePropKind } from './officeModel';

function CustomFurnitureArt({ kind }: { kind: OfficePropKind }) {
  if (kind === 'stairs') return <span className="office-stairs-art" aria-label="Escada">↗<small>ACESSO AOS ANDARES</small></span>;
  if (kind === 'elevator') return <span className="office-elevator-art" aria-label="Elevador acessível"><i/><b/><small>ELEVADOR</small></span>;
  if (kind === 'pool-table') return <span className="pixel-pool-table" aria-label="Mesa de sinuca"><i/><i/><i/><i/><b/></span>;
  if (kind === 'pouf') return <span className="pixel-pouf" aria-label="Pufe"><i/><b/></span>;
  if (kind === 'kitchen-counter') return <span className="pixel-kitchen-counter" aria-label="Bancada de cozinha"><i/><b/><em/><small/></span>;
  if (kind === 'fridge') return <span className="pixel-fridge" aria-label="Geladeira"><i/><b/></span>;
  return null;
}

const accessibilityLabels = {
  wheelchair: 'usa cadeira de rodas',
  cane: 'usa bengala',
  prosthesis: 'usa prótese na perna',
  'hearing-aid': 'usa aparelho auditivo',
} as const;

function AccessibilityAid({ type }: { type: OfficeAccessibility }) {
  if (type === 'wheelchair') return <span className="office-accessibility-aid aid-wheelchair" aria-hidden="true"><svg viewBox="0 0 54 40" shapeRendering="crispEdges"><circle className="wheel-tire" cx="15" cy="25" r="11"/><circle className="wheel-rim" cx="15" cy="25" r="7"/><g className="wheel-spokes"><path d="M15 18v14M8 25h14M10 20l10 10M20 20L10 30"/></g><path className="chair-frame" d="M15 13v12h19l6 8M15 18h-5M28 14h9v6H23M39 33h7"/><path className="chair-seat" d="M21 18h16"/></svg></span>;
  if (type === 'cane') return <span className="office-accessibility-aid aid-cane" aria-hidden="true"><svg viewBox="0 0 12 42" shapeRendering="crispEdges"><path d="M8 4V2H4v4h4v28l-2 4"/><path d="M4 2h4" className="cane-grip"/><path d="M4 38l2 2 2-2" className="cane-tip"/></svg></span>;
  if (type === 'prosthesis') return <span className="office-accessibility-aid aid-prosthesis" aria-hidden="true"><svg viewBox="0 0 12 24" shapeRendering="crispEdges"><path d="M2 1h8v5H2zM3 6h6l1 7-2 2v5H4v-5l-2-2z"/><path d="M3 13h6M4 20h4v2H2v-1z" className="prosthesis-joint"/></svg></span>;
  if (type === 'hearing-aid') return <span className="office-accessibility-aid aid-hearing-aid" aria-hidden="true"><svg viewBox="0 0 10 12" shapeRendering="crispEdges"><path d="M7 2C5 0 2 1 2 4v3h2V4c0-1 1-2 2-1s1 2 0 3l-1 2v2h2V8l1-1c2-2 1-4-1-5z"/><circle cx="5" cy="10" r="1" className="hearing-aid-tip"/></svg></span>;
  return null;
}

export function Sprite({ agent, working, poseOverride }: { agent: OfficeAgent; working: boolean; poseOverride?: 'walk' | 'sit' }) {
  const visualStatus = agent.status === 'break' || agent.status === 'offline' ? 'idle' : agent.status === 'blocked' ? 'review' : agent.status;
  const pose = agent.accessibility === 'wheelchair'
    ? (working ? 'type' : 'sit')
    : poseOverride ?? (working ? 'type' : agentPose(visualStatus));
  return <HabblaudCharacter seed={agent.look} outfit={agent.color} pose={pose} className={working ? 'office-sprite-working' : ''} />;
}

export function OfficeRoom({ agents, stationAgents, areas, props = [], floorId, floorStyle, floorColor, meeting, selectedId, simulation, liveAgents = false, fullscreen, editingLayout, onMoveProps, onDeleteProp, onSelect, onAgentAction, onExitFullscreen, reviewIds, celebration, season, metrics }: {
  onAgentAction?: (agent: OfficeAgent, action: 'chat' | 'follow' | 'edit' | 'station') => void;
  agents: OfficeAgent[]; stationAgents: OfficeAgent[]; areas: OfficeArea[]; props?: OfficeProp[]; floorId: string; floorStyle: OfficeFloorStyle; floorColor: string; meeting?: OfficeMeeting | null; selectedId: string; simulation: boolean; liveAgents?: boolean; fullscreen: boolean; editingLayout: boolean; onMoveProps: (positions: Array<{ id: string; x: number; y: number }>) => void; onDeleteProp: (id: string) => void; onSelect: (agent: OfficeAgent) => void; onExitFullscreen: () => void; reviewIds: Set<string>; celebration?: OfficeCelebration; season?: string; metrics: OfficeMetrics;
}) {
  const prefersReducedMotion = useReducedMotion();
  const roomRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ id: string; ids: string[]; pointer: { x: number; y: number }; origin: Record<string, { x: number; y: number }> } | null>(null);
  const [agentMenu, setAgentMenu] = useState<OfficeAgent | null>(null);
  const [dragPositions, setDragPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedProps, setSelectedProps] = useState<Set<string>>(new Set());
  const [localHour, setLocalHour] = useState(() => new Date().getHours());
  useEffect(() => { setSelectedProps(new Set()); setDragPositions({}); dragging.current = null; }, [floorId]);
  useEffect(() => {
    const timer = window.setInterval(() => setLocalHour(new Date().getHours()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const timeOfDay = localHour < 6 || localHour >= 20 ? 'night' : localHour < 10 ? 'morning' : localHour < 17 ? 'day' : 'evening';
  const seasonalClass = season?.toLowerCase().includes('natal') || season?.toLowerCase().includes('christmas') ? 'theme-christmas' : season?.toLowerCase().includes('junina') || season?.toLowerCase().includes('são joão') ? 'theme-junina' : '';
  const getDragPosition = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = roomRef.current?.getBoundingClientRect();
    if (!bounds) return null;
    return { x: Math.max(4, Math.min(96, Math.round((event.clientX - bounds.left) / bounds.width * 50) * 2)), y: Math.max(18, Math.min(92, Math.round((event.clientY - bounds.top) / bounds.height * 50) * 2)) };
  };
  const updateDragPosition = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = dragging.current;
    const pointer = getDragPosition(event);
    if (!active || !pointer) return;
    const dx = pointer.x - active.pointer.x;
    const dy = pointer.y - active.pointer.y;
    setDragPositions(Object.fromEntries(active.ids.map(id => {
      const origin = active.origin[id];
      return [id, { x: Math.max(4, Math.min(96, Math.round((origin.x + dx) / 2) * 2)), y: Math.max(18, Math.min(92, Math.round((origin.y + dy) / 2) * 2)) }];
    })));
  };
  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = dragging.current;
    if (!active) return;
    updateDragPosition(event);
    const pointer = getDragPosition(event) ?? active.pointer;
    const dx = pointer.x - active.pointer.x;
    const dy = pointer.y - active.pointer.y;
    onMoveProps(active.ids.map(id => { const origin = active.origin[id]; return { id, x: Math.max(4, Math.min(96, Math.round((origin.x + dx) / 2) * 2)), y: Math.max(18, Math.min(92, Math.round((origin.y + dy) / 2) * 2)) }; }));
    dragging.current = null;
    setDragPositions({});
  };
  const lifePoses = useOfficeLife(agents, areas, props, !editingLayout && (simulation || liveAgents));
  const meetingSeat = (agent: OfficeAgent) => {
    if (!meeting) return { x: 50, y: 50, angle: 0 };
    const area = areas.find(item => item.id === meeting.areaId);
    const seatIndex = meeting.participants.indexOf(agent.id);
    if (!area || seatIndex < 0) return { x: area?.x ?? 50, y: area?.y ?? 50, angle: 0 };
    const angle = (Math.PI * 2 * seatIndex / Math.max(1, meeting.participants.length)) - Math.PI / 2;
    const radiusX = meeting.participants.length <= 3 ? 8 : 13;
    const radiusY = meeting.participants.length <= 3 ? 7 : 11;
    return { x: Math.max(14, Math.min(86, area.x + Math.cos(angle) * radiusX)), y: Math.max(24, Math.min(80, area.y + Math.sin(angle) * radiusY)), angle: angle * 180 / Math.PI + 90 };
  };
  const meetingArea = meeting?.floorId === floorId ? areas.find(area => area.id === meeting.areaId) : undefined;
  const runtimeOnlyStations = agents.filter(agent => agent.floorId === floorId && !stationAgents.some(configured => configured.id === agent.id));
  const workstationProps: OfficeProp[] = [
    ...props.filter(prop => prop.kind === 'workstation' && !prop.agentId),
    ...[...stationAgents.filter(agent => agent.floorId === floorId), ...runtimeOnlyStations].filter(agent => !props.some(prop => prop.kind === 'workstation' && prop.agentId === agent.id && prop.hidden)).map(agent => {
      const saved = props.find(prop => prop.kind === 'workstation' && prop.agentId === agent.id);
      const area = areas.find(item => item.id === agent.areaId) ?? areas[0] ?? { x: 50, y: 55 };
      return saved ? { ...saved, name: `Estação de ${agent.name}`, workstationModel: agent.workstationModel ?? saved.workstationModel ?? 'desktop' } : {
        id: `workstation:${agent.id}`, kind: 'workstation' as const, name: `Estação de ${agent.name}`,
        agentId: agent.id, x: area.x, y: area.y, size: 74, workstationModel: agent.workstationModel ?? 'desktop',
      };
    }),
  ];
  const allProps = [...props.filter(prop => prop.kind !== 'workstation' && !prop.hidden), ...workstationProps];
  const configuredTable = allProps.find(prop => prop.kind === 'meeting-table');
  const sceneProps = meetingArea ? [
    ...allProps.filter(prop => prop !== configuredTable && prop.kind !== 'sofa' && prop.kind !== 'coffee-table'),
    {
      id: configuredTable?.id ?? `meeting-preview-${floorId}`,
      kind: 'meeting-table' as const,
      name: configuredTable?.name ?? 'Mesa de reunião',
      x: meetingArea.x,
      y: Math.min(88, meetingArea.y + 3),
      size: configuredTable?.size ?? 140,
    },
  ] : allProps;
  return <div ref={roomRef} className={`office-room floor-${floorStyle} camera-overhead time-${timeOfDay} ${editingLayout ? 'is-layout-editing' : ''} ${meeting?.floorId === floorId ? 'is-office-meeting' : ''} ${celebration ? `has-celebration celebration-${celebration.theme ?? 'spark'}` : ''} ${season ? 'has-season-theme' : ''} ${seasonalClass}`} style={{ '--floor-tint': floorColor } as CSSProperties} aria-label="Mapa 2D do escritório" onPointerMove={updateDragPosition} onPointerUp={finishDrag} onPointerCancel={finishDrag}>
    {(celebration || season) && <div className={`office-event-banner ${celebration ? 'is-milestone' : 'is-season'}`}><PartyPopper size={15}/><span><strong>{celebration?.title ?? season}</strong><small>{celebration ? `Comemoração até ${new Date(celebration.until).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Tema especial do escritório'}</small></span></div>}
    {editingLayout && <div className="office-layout-hint"><Move size={14}/> Arraste os móveis para reposicioná-los. Solte para salvar.</div>}
    {meeting?.floorId === floorId && <div className="office-meeting-banner"><Users size={14}/><span>Reunião demonstrativa · {meeting.participants.length} agentes<small>{meeting.agenda}</small></span></div>}
    <div className="office-back-wall"><div className="office-window"><span /><span /><span /></div><div className="office-wall-art"><img src={`${furniture}/LARGE_PAINTING/LARGE_PAINTING.png`} alt="" /></div><div className="office-tv-monitor" aria-label="Resumo diário da operação com dados financeiros reais"><div className="office-tv-top"><span>HUB · {new Date().toLocaleDateString('pt-BR')}</span><i/></div><div className="office-tv-metrics"><span><small>VENDAS PAGAS</small><strong>{metrics.sales}</strong></span><span><small>FATURAMENTO PAGO</small><strong>{currency(metrics.income)}</strong></span><span><small>DESPESAS PAGAS</small><strong>{currency(metrics.expenses)}</strong></span><span><small>RESULTADO</small><strong className={metrics.result < 0 ? 'is-negative' : ''}>{currency(metrics.result)}</strong></span><span><small>PENDENTES</small><strong>{metrics.pendingSales}</strong></span><span><small>ANÚNCIOS</small><strong>{currency(metrics.adSpend)}</strong></span><span><small>{liveAgents ? 'TAREFAS' : 'ETAPAS*'}</small><strong>{liveAgents ? agents.filter(agent => agent.status === 'working').length : metrics.completed}</strong></span><span><small>{liveAgents ? 'REVISÕES' : 'REVISÕES*'}</small><strong>{liveAgents ? agents.filter(agent => agent.status === 'review').length : metrics.reviews}</strong></span></div><div className="office-tv-foot">Financeiro real · {liveAgents ? 'atividade real dos agentes' : '*demonstração de agentes'}</div></div><div className="office-clock">HUB&nbsp; · &nbsp;OFFICE</div><div className="office-window office-window-small"><span /><span /></div><span className="office-wall-lamp office-wall-lamp-left"/><span className="office-wall-lamp office-wall-lamp-right"/></div>
    {seasonalClass === 'theme-christmas' && <div className="office-christmas-garland" aria-hidden="true">{Array.from({ length: 13 }, (_, index) => <i key={index} style={{ left: `${index * 8.1}%`, top: `${index % 2 ? 10 : 0}px`, animationDelay: `${index * -.19}s` }}/>)}</div>}
    {seasonalClass === 'theme-junina' && <div className="office-junina-bunting" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} style={{ left: `${index * 11}%` }}/>)}</div>}
    <div className="office-floor" />
    <div className="office-sunbeam office-sunbeam-left"/><div className="office-sunbeam office-sunbeam-right"/>
    <div className="office-rug office-rug-center" />
    <div className="office-rug office-rug-right" />
    {sceneProps.map(prop => { const item = propCatalog.find(entry => entry.kind === prop.kind); const position = dragPositions[prop.id] ?? prop; const working = agents.some(active => active.id === prop.agentId && active.status === 'working'); return <div key={prop.id} className={`office-custom-prop prop-${prop.kind} ${selectedProps.has(prop.id) ? 'is-selected' : ''}`} style={{ left: `${position.x}%`, top: `${position.y}%`, width: `clamp(${Math.max(22, prop.size * .55)}px, ${prop.size * .1}vw, ${prop.size}px)` } as CSSProperties} title={editingLayout ? `Arraste ${prop.name}; use Shift para vários móveis` : prop.name} onPointerDown={event => { if (!editingLayout || (event.target as HTMLElement).closest('button')) return; event.preventDefault(); event.stopPropagation(); const selection = event.shiftKey ? (selectedProps.has(prop.id) ? selectedProps : new Set([...selectedProps, prop.id])) : new Set([prop.id]); setSelectedProps(selection); const pointer = getDragPosition(event); if (!pointer) return; const ids = selection.has(prop.id) ? [...selection].filter(id => allProps.some(item => item.id === id)) : [prop.id]; dragging.current = { id: prop.id, ids, pointer, origin: Object.fromEntries(allProps.filter(item => ids.includes(item.id)).map(item => [item.id, { x: item.x, y: item.y }])) }; event.currentTarget.setPointerCapture(event.pointerId); updateDragPosition(event); }}>{prop.kind === 'workstation' ? <div className={`office-workstation-kit model-${prop.workstationModel ?? 'desktop'} ${working ? 'is-working' : ''}`}><img className="office-workstation-desk" src={`${furniture}/DESK/DESK_FRONT.png`} alt="" draggable="false"/>{prop.workstationModel === 'laptop' ? <span className="office-pixel-laptop"><i/><b/></span> : prop.workstationModel === 'dual-monitor' ? <span className="office-dual-monitors"><i/><b/></span> : <img className="office-workstation-computer" src={`${furniture}/PC/${working ? 'PC_FRONT_ON_1.png' : 'PC_FRONT_OFF.png'}`} alt="" draggable="false"/>}</div> : item?.src ? <img src={item.src} alt={prop.name} draggable="false"/> : <CustomFurnitureArt kind={prop.kind}/>} {editingLayout && <button type="button" className="office-prop-delete" aria-label={`Excluir ${prop.name}`} title={`Excluir ${prop.name}`} onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); onDeleteProp(prop.id); setSelectedProps(current => { const next = new Set(current); next.delete(prop.id); return next; }); }}><Trash2 size={12}/></button>}</div>; })}
    {areas.filter(area => area.kind && area.kind !== 'bay').map(area => <div key={`boundary-${area.id}`} className={`office-room-boundary room-${area.kind}`} style={{ left: `${area.x}%`, top: `${area.y}%`, '--area-accent': area.color } as CSSProperties}><span /></div>)}
    {areas.map((area, index) => <div key={area.id} className={`office-zone room-${area.kind ?? 'bay'}`} style={{ left: `${Math.max(3, area.x - 10)}%`, top: `${Math.max(16, area.y - 16)}%`, '--area-accent': area.color } as CSSProperties}><span>{String(index + 1).padStart(2, '0')}</span>{area.name}<small>{roomKinds.find(kind => kind.id === area.kind)?.label ?? 'Baia'}</small></div>)}
    <div className="office-divider office-divider-horizontal" /><div className="office-divider office-divider-vertical" />
    {meeting?.floorId === floorId && agents.filter(agent => meeting.participants.includes(agent.id)).map(agent => { const seat = meetingSeat(agent); return <div key={`meeting-seat-${agent.id}`} className="office-meeting-seat" style={{ left: `${seat.x}%`, top: `${seat.y + 5}%`, '--seat-angle': `${seat.angle}deg` } as CSSProperties}><img src={`${furniture}/WOODEN_CHAIR/WOODEN_CHAIR_FRONT.png`} alt=""/></div>; })}
    {agents.map((agent, index) => {
      const atMeeting = !!meeting && meeting.participants.includes(agent.id) && meeting.floorId === floorId;
      const homeArea = agent.floorId === floorId ? areas.find(area => area.id === agent.areaId) : undefined;
      const life = !atMeeting ? lifePoses.get(agent.id) : undefined;
      const base = life ?? homeArea ?? { x: 91, y: 83, color: agent.color };
      const destination = atMeeting ? areas.find(area => area.id === meeting?.areaId) : undefined;
      const seat = atMeeting ? meetingSeat(agent) : undefined;
      const target = seat ?? destination ?? base;
      const inAreaIndex = agents.filter(item => item.areaId === agent.areaId).findIndex(item => item.id === agent.id);
      const spots = [
        { x: 0, y: 0 }, { x: 7, y: 3 }, { x: -7, y: 6 }, { x: 7, y: 9 }, { x: -7, y: 11 },
      ][Math.max(0, inAreaIndex) % 5];
      const walkingToMeeting = atMeeting && !meeting?.arrived;
      const ambientIdle = Boolean(life?.moving);
      const moving = agent.walking === true || walkingToMeeting || ambientIdle;
      const wander = [
        { x: [0, 18, 42, 52, 24, -7, 0], y: [0, -4, 5, 15, 21, 8, 0] },
        { x: [0, -16, -38, -52, -27, 4, 0], y: [0, 5, 13, 2, -12, -8, 0] },
        { x: [0, 14, 34, 48, 19, -12, 0], y: [0, 9, 18, 11, -8, -14, 0] },
        { x: [0, -18, -41, -53, -22, 9, 0], y: [0, -8, -14, -4, 14, 9, 0] },
      ][index % 4];
      return <motion.button key={agent.id} type="button" className={`office-agent ${agent.id === selectedId ? 'is-selected' : ''}`} style={{ left: `calc(${base.x}% + ${spots.x}px)`, top: `calc(${base.y}% + ${spots.y}px)`, '--agent-accent': agent.color } as CSSProperties} animate={atMeeting ? { left: `${target.x}%`, top: `${target.y}%` } : { left: `calc(${base.x}% + ${spots.x}px)`, top: `calc(${base.y}% + ${spots.y}px)` }} transition={{ duration: prefersReducedMotion ? 0 : atMeeting ? 2.2 : agent.walking || life ? 6.5 : .5, ease: 'easeInOut' }}
        onContextMenu={event => { event.preventDefault(); onSelect(agent); setAgentMenu(agent); }} onClick={() => { setAgentMenu(null); onSelect(agent); }} aria-label={`${agent.name}, ${agent.role}, ${statusLabel[agent.status]}${agent.accessibility && agent.accessibility !== 'none' ? `, ${accessibilityLabels[agent.accessibility]}` : ''}`}>
        <motion.span className={`office-walker ${moving && !prefersReducedMotion || walkingToMeeting ? 'is-moving' : ''} ${agent.accessibility === 'wheelchair' ? 'has-wheelchair' : ''}`} animate={life ? { x: 0, y: 0 } : moving && !prefersReducedMotion && !walkingToMeeting ? wander : { x: 0, y: 0 }} transition={moving && !prefersReducedMotion && !walkingToMeeting ? { duration: 8 + index, repeat: Infinity, ease: 'easeInOut' } : { duration: .6 }}>{agent.accessibility && agent.accessibility !== 'none' && <AccessibilityAid type={agent.accessibility}/>}<Sprite agent={agent} working={agent.status === 'working' && !atMeeting && (!life || life.seated) && !moving} poseOverride={walkingToMeeting || agent.walking || ambientIdle ? 'walk' : atMeeting && meeting?.arrived || life?.seated && agent.status !== 'working' || agent.status === 'break' && !agent.walking && !life ? 'sit' : undefined} /></motion.span>
        <span className="office-agent-tag" title={`${agent.task} · ${agent.update}`}><i style={{ background: statusColor[agent.status] }} />{agent.name}<small>{agent.role}</small>{agent.status !== 'idle' && <em>{agent.status === 'working' ? 'Em tarefa' : agent.status === 'review' ? 'Revisão' : officeActivityLabel[agent.activity ?? 'rest']}</em>}</span>
        {life && !life.moving && <span className={`office-life-bubble ${life.social ? 'is-social' : ''}`}>{life.social ? '•••' : life.label}<span className="sr-only">{life.label}</span></span>}
        {reviewIds.has(agent.id) && <span className="office-review-dot">Revisar</span>}
      </motion.button>;
    })}
    {agentMenu && onAgentAction && <div className="office-agent-context" role="dialog" aria-label={`Ações de ${agentMenu.name}`}><strong>{agentMenu.name}</strong>{([['chat','Conversar no Hub'],['follow','Acompanhar'],['station','Localizar estação'],['edit','Editar personagem']] as const).map(([action,label]) => <button key={action} type="button" onClick={() => { onAgentAction(agentMenu, action); setAgentMenu(null); }}>{label}</button>)}<button type="button" onClick={() => setAgentMenu(null)}>Fechar</button></div>}
    <div className="office-pixel-note"><Sparkles size={13} /> um espaço de trabalho para o que vem a seguir</div>
    {fullscreen && <button type="button" className="office-exit-fullscreen" onClick={onExitFullscreen} aria-label="Sair da tela cheia"><Minimize2 size={18}/></button>}
  </div>;
}

export function FullscreenFloorBoard({ floors, agents, stationAgents, activeFloorId, simulation, liveAgents = false, meeting, selectedId, reviewIds, celebration, season, metrics, onSelectFloor, onSelectAgent }: {
  floors: OfficeFloor[]; agents: OfficeAgent[]; stationAgents: OfficeAgent[]; activeFloorId: string; simulation: boolean; liveAgents?: boolean; meeting?: OfficeMeeting | null; selectedId: string; reviewIds: Set<string>; celebration?: OfficeCelebration; season?: string; metrics: OfficeMetrics; onSelectFloor: (id: string) => void; onSelectAgent: (agent: OfficeAgent) => void;
}) {
  return <section className="office-floor-board" aria-label="Todos os andares desta operação">
    <header><div><span className="office-kicker">VISÃO DA OPERAÇÃO</span><h2>Todos os andares</h2></div><span>{floors.length} {floors.length === 1 ? 'andar' : 'andares'} · {agents.length} personagens</span></header>
    <div className="office-floor-board-grid">{floors.map((floor, index) => {
      const floorAgents = getFloorAgents(agents, floor.id, meeting);
      return <article key={floor.id} className={`office-floor-tile ${activeFloorId === floor.id ? 'is-active' : ''}`}>
        <button type="button" className="office-floor-tile-heading" onClick={() => onSelectFloor(floor.id)}><span><i>{String(index + 1).padStart(2, '0')}</i><strong>{floor.name}<small>{floor.purpose ?? 'Operação geral'}</small></strong></span><small>{floorAgents.filter(agent => agent.status === 'working').length} trabalhando · {floorAgents.filter(agent => agent.status === 'review').length} revisões</small></button>
        <div className="office-floor-preview"><OfficeRoom agents={floorAgents} stationAgents={stationAgents} areas={floor.areas} props={floor.props ?? []} floorId={floor.id} floorStyle={floor.floorStyle} floorColor={floor.floorColor} meeting={meeting} selectedId={selectedId} simulation={simulation} liveAgents={liveAgents} fullscreen={false} editingLayout={false} onMoveProps={() => undefined} onDeleteProp={() => undefined} onSelect={onSelectAgent} onExitFullscreen={() => undefined} reviewIds={reviewIds} celebration={celebration} season={season} metrics={metrics}/></div>
      </article>;
    })}</div>
  </section>;
}

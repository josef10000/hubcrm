import {useChronicle} from '../office/ChroniclePanel';
import { AgentWork } from '../office/AgentWork';
import {LocationDirectory} from '../office/LocationDirectory';
import {useMediaScene} from '../office/world12/media16';
import {useHeritage17} from '../office/heritage17';
import {placeKeys17} from '../office/world12/places17';
import {campus14Keys} from "../office/world12/campus14";
import {Tv} from "lucide-react";
import "../office/world12/link.css";
import {RenderQuality, useRenderQuality} from '../office/renderQuality';
import {Crew60,CityLedger60} from '../office/CityLedger60';
import {extensions60} from '../office/progression60';
import {useProgression60} from '../office/useProgression60';
import {MapPinned,Map as CityIcon} from 'lucide-react';
import {TourAudio,useTourAudio} from '../office/tourSound';
import {openSpaces,newPlaces} from '../office/outside45';
import {CityPanorama} from '../office/CityPanorama';
import {districts,itinerary,type Route} from '../office/city';
import {installClubs} from '../office/floorKit';
import {OfficeSignal,paidSales} from '../office/officeSales';
import { nextRoomPosition } from '../office/phaser/officePlan';
import { installCampus } from '../office/installCampus';
import { isMuseum, museumWalls } from '../office/museumFloor';
import { Landmark } from 'lucide-react';
import { lazy, Suspense } from 'react';
const HubCity=lazy(()=>import('../office/panorama90/HubCity'));
import { useLifeRoutine, LifeStats } from '../office/lifeRoutine';
import { installLifeFloors, venueOf } from '../office/lifeFloors';
import { OfficeSale, useSaleReaction } from "../office/officeSales";
import { OfficeWeather, WeatherSettings, useOfficeWeather } from "../office/officeWeather";
import { fitFurniture } from "../office/furnitureLayout";

import { openAgentConversation } from '@/domains/chat';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CalendarDays, Check, Layers, Maximize2, SlidersHorizontal, Users, X, Video, MessageCircle, Pause, Pencil, Play, Plus, Sparkles, Move, Redo2, Undo2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@auth';
import { useCRMStore } from '@/store/useCRMStore';
import { useTransactions } from '@/hooks/queries/useFinance';
import { AgentEditor, EventSettingsEditor, SpaceEditor } from '../office/OfficeEditors';
import { OfficeRoom, Sprite } from '../office/OfficeMap';
import {
  createOperationFloor, createRoomFurniture, createTemplateFloor,
  floorTemplates, getFloorAgents, MAIN_FLOOR_ID, MAIN_OPERATION_ID, makeRoomAgent, operationKinds, propCatalog,
  statusColor, statusLabel,
} from '../office/officeModel';
import type {
  OfficeAgent, OfficeArea, OfficeFloor,
  OfficeFloorStyle, OfficeFloorTemplate,
  OfficeOperation, OfficeOperationKind, OfficeProp, OfficePropKind, OfficeRoomKind,
} from '../office/officeModel';
import { OfficeFullscreenControls } from '../office/OfficeFullscreenControls';
import { useOfficeConfiguration } from '../office/useOfficeConfiguration';
import { useOfficeEvents } from '../office/useOfficeEvents';
import { FloorArrival } from '../office/FloorArrival';
import { useOfficeFullscreen } from '../office/useOfficeFullscreen';
import { useOfficeSimulation } from '../office/useOfficeSimulation';
import { useOfficeRuntime } from '../office/useOfficeRuntime';
import './AgentOfficeView.css';
import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { HubSelect } from '@/shared/components/HubSelect';

const MuseumGallery=lazy(()=>import('../office/MuseumGallery').then(m=>({default:m.MuseumGallery})));

export default function AgentOfficeView() {
  useMediaScene();
  const navigate = useNavigate();
  const { user } = useAuth();
  const climate=useOfficeWeather();
  const orgId = useCRMStore(state => state.effectiveOrgId);
  const { data: transactions } = useTransactions(true, new Date().setHours(0, 0, 0, 0));
  const runtimeState = useOfficeRuntime(orgId);
  const runtime = runtimeState.snapshot;
  const {
    operations, setOperations, floors, setFloors, agents, setAgents,
    activeOperationId, setActiveOperationId, activeFloorId, setActiveFloorId,
    eventSettings, setEventSettings, eventLog, setEventLog, loaded, officeSyncStatus,
  } = useOfficeConfiguration(orgId, user?.uid);
  const [followingId, setFollowingId] = useState('');
  const [activityCamera, setActivityCamera] = useState(true);
  const [panorama,setPanorama]=useState(false);
  const [panel, setPanel] = useState<'settings' | 'agents' | null>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const agentsRef = useRef<HTMLElement>(null);
  const rosterRef = useRef<HTMLButtonElement>(null);
  useOutsideDismiss(panel === 'settings', () => setPanel(null), settingsRef);
  useOutsideDismiss(panel === 'agents', () => setPanel(null), agentsRef, { additionalRefs: [rosterRef] });

  const [gallery,setGallery]=useState<number|null>(null);
  const [selectedId, setSelectedId] = useState('ops');
  const [editingAgent, setEditingAgent] = useState<OfficeAgent | null | undefined>(undefined);
  const [directory,setDirectory] = useState(false);
  const [editingSpaces, setEditingSpaces] = useState(false);
  const [editingEvents, setEditingEvents] = useState(false);
  const [editingLayout, setEditingLayout] = useState(false);

  const propUndo = useRef<Array<{ floorId: string; props: OfficeProp[] }>>([]);
  const propRedo = useRef<Array<{ floorId: string; props: OfficeProp[] }>>([]);
  const [propHistory, setPropHistory] = useState({ undo: 0, redo: 0 });
  const scope = orgId && user?.uid ? JSON.stringify([orgId,user.uid]) : '';
  const { displayAgents:baseAgents, simulation, toggleSimulation, reviewIds } =
    useOfficeSimulation(agents, floors, setEventLog, runtime);
  const meeting = null;
  const {agents:displayAgents,lives}=useLifeRoutine(scope,baseAgents,floors,!!runtime,loaded && (!!runtime || simulation),!!climate.conditions?.storm);
  useEffect(() => {
    if (!followingId) return;
    const agent = displayAgents.find(item => item.id === followingId);
    const floor = floors.find(item => item.id === agent?.floorId);
    if (!agent || !floor) return;
    setActiveOperationId(floor.operationId); setActiveFloorId(floor.id); setSelectedId(agent.id);
  }, [followingId, displayAgents, floors, setActiveOperationId, setActiveFloorId]);
  const activeOperation = operations.find(operation => operation.id === activeOperationId) ?? operations[0];
  useEffect(() => {
    if (!loaded || !activeOperation || (activeOperation.lifeAdded && activeOperation.campusAdded && activeOperation.clubsAdded && activeOperation.cityAdded && activeOperation.outsideAdded && activeOperation.expanded14 && activeOperation.expanded17 && activeOperation.mediaStudiosAdded)) return;
    const id = activeOperation.id;
    setFloors(current => {
      const rooms=activeOperation.lifeAdded?current:installLifeFloors(current,id);
      const campus=activeOperation.campusAdded?rooms:installCampus(rooms,id);
      const keys=activeOperation.clubsAdded?[...(activeOperation.mediaStudiosAdded?[]:["playStudio","musicStudio"]),...(activeOperation.cityAdded?[]:Object.keys(districts)),...(activeOperation.outsideAdded?[]:newPlaces),...(activeOperation.expanded14?[]:campus14Keys),...(activeOperation.expanded17?[]:placeKeys17)]:undefined;
      return openSpaces(installClubs(campus,id,keys),id);
    });
    setOperations(current => current.map(op => op.id === id ? {...op, lifeAdded:true,campusAdded:true,clubsAdded:true,cityAdded:true,outsideAdded:true,expanded14:true,expanded17:true,mediaStudiosAdded:true} : op));
  }, [loaded, activeOperation, setFloors, setOperations]);
  const operationFloors = useMemo(() => floors.filter(floor => floor.operationId === activeOperation?.id), [floors, activeOperation?.id]);
  const {
    todayKey, metrics, activeCelebration: milestoneCelebration, seasonalActive, updateEventSettings, previewCelebration, previewSeason,
  } = useOfficeEvents(transactions, eventSettings, setEventSettings, setEventLog, reviewIds.size, loaded);
  const birthdays=agents.filter(a=>a.birthday===todayKey.slice(5) && operationFloors.some(f=>f.id===a.floorId)).map(a=>a.name).join(' e ');
  const [birthdayUntil,setBirthdayUntil]=useState(0);
  useEffect(()=>{
    if(!loaded || !birthdays) return;
    const key='office.birthday:'+scope+':'+activeOperationId;
    let until=Date.now()+20000;
    try {
      const saved=JSON.parse(sessionStorage.getItem(key)||'null');
      if(saved?.day===todayKey && Number.isFinite(saved.until)) until=saved.until;
      else sessionStorage.setItem(key,JSON.stringify({day:todayKey,until}));
    } catch { /* Local timer only */ }
    setBirthdayUntil(until);
    const timer=window.setTimeout(()=>setBirthdayUntil(0),Math.max(0,until-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[loaded,birthdays,scope,activeOperationId,todayKey]);
  const activeCelebration=milestoneCelebration ?? (birthdays && birthdayUntil>Date.now()?{
    title:'Feliz aniversário, '+birthdays+'!', theme:'confetti' as const,
    until:birthdayUntil,
  }:undefined);
  const saleUntil = useSaleReaction(transactions, orgId + "/" + todayKey);

  const [shopOpen,holdCity]=useState(false);
  const [preferredRoute, setRoute] = useState<Route>(() => {
    try {return localStorage.getItem('office.tour.route')==='city'?'city':'inside';} catch {return 'inside';}
  });
  const progress=useProgression60(orgId,todayKey,saleUntil,Object.values(eventSettings.triggeredMilestones??{}).filter(date=>date===todayKey).length,loaded);
  const heritage=useHeritage17(progress.enabled?scope:"",progress.data);
  const teamSize=2+progress.visual.level;
  const leaders=useMemo(()=>{
    const configured=new Map(agents.map(a=>[a.id,a]));
    return (runtime?baseAgents:agents).map(a=>{
      const home=configured.get(a.id);
      return home?{...a,floorId:home.floorId,areaId:home.areaId}:a;
    }).filter(a=>operationFloors.some(f=>f.id===a.floorId));
  },[agents,runtime,baseAgents,operationFloors]);
  const chronicle=useChronicle(progress.enabled?scope:'',progress.history,new Date(Date.now()-10800000).toISOString().slice(0,10),operations.filter(o=>o.kind==='niche').length,runtime?.agents.length??0);
  const exterior=itinerary(operationFloors,'city');
  const city=[...exterior,...extensions60(exterior,progress.visual.level)];
  const inside=itinerary(operationFloors,'inside');
  const route:Route=city.length && (preferredRoute==='city'||!inside.length)?'city':'inside';
  const deck=route==='city'?city:inside;
  const activeFloor = operationFloors.find(floor => floor.id === activeFloorId) ?? operationFloors[0];
  const {
    pageRef, fullscreen, mode: fullscreenMode, changeMode: setFullscreenMode,
    toggleFullscreen, rotationSeconds, rotationOrder,
    focusedFloorId, setFocusedFloorId, paused, setPaused, tourAgentId,
  } = useOfficeFullscreen(deck, activeFloor?.id, {
    agents:displayAgents, signals:progress.visual.events,rain:climate.conditions?.rain,
    events:[...(runtime?.events??[]),...progress.stream.log.events.slice(-20).filter(e=>e.agentId).map(e=>({agentId:e.agentId,occurredAt:e.at-progress.stream.offset}))],
    saleUntil, live:!!runtime&&!runtimeState.error||progress.stream.online, blocked:progress.inspecting!==null || shopOpen || gallery!==null,
  });
  const fixed=fullscreen&&panorama;
  const presenting = !fixed && fullscreen && fullscreenMode === 'rotate-floors';
  const audio=useTourAudio();
  const rendering=useRenderQuality();
  const focusedFloor = deck.find(floor => floor.id === focusedFloorId) ?? deck[0];
  function changeRoute(next:Route){
    setRoute(next);
    try {localStorage.setItem('office.tour.route',next);} catch { /* session only */ }
    const first=(next==='city'?city:inside)[0];
    if(first)setFocusedFloorId(first.id);
    setPaused(false);
  }
  const followedAgent = displayAgents.find(agent => agent.id === followingId);
  const followedFloor = floors.find(floor => floor.id === followedAgent?.floorId);
  const recentActivity = runtime?.events
    .filter(event => event.agentId && Date.now() - event.occurredAt >= 0 && Date.now() - event.occurredAt < 5 * 60_000)
    .sort((a, b) => b.occurredAt - a.occurredAt)[0];
  const activityAgent = activityCamera && runtime && !editingLayout && (!fullscreen || fullscreenMode === 'floor')
    ? displayAgents.find(agent => agent.status === 'working')
      ?? displayAgents.find(agent => agent.id === recentActivity?.agentId)
    : undefined;
  const activityFloor = operationFloors.find(floor => floor.id === activityAgent?.floorId);
  const viewFloor = presenting ? focusedFloor : followedFloor ?? activityFloor ?? activeFloor;
  function changeView(mode: typeof fullscreenMode) {
    if (mode === 'floor' && presenting && focusedFloor) return focusFloor(focusedFloor.id);
    if (mode !== 'floor') setFollowingId('');
    setFullscreenMode(mode);
  }
  const visibleAgents = getFloorAgents(displayAgents, viewFloor?.id, meeting);
  const tourTarget = presenting && ['smart','executive','documentary','life','operation','cinematic'].includes(rotationOrder)
    ? visibleAgents.find(a=>a.id===tourAgentId && a.status!=='offline') ?? visibleAgents.find(a=>a.status!=='offline') : undefined;
  const selected = useMemo(() => visibleAgents.find(agent => agent.id === selectedId) ?? visibleAgents[0], [visibleAgents, selectedId]);
  const reviewAgents = visibleAgents.filter(agent => reviewIds.has(agent.id));
  const workingCount = visibleAgents.filter(agent => agent.status === 'working').length;
  function focusFloor(floorId: string) {
    setFollowingId('');
    setActivityCamera(false);
    const floor = floors.find(item => item.id === floorId);
    if (floor) setActiveOperationId(floor.operationId);
    setFocusedFloorId(floorId);
    setActiveFloorId(floorId);
    setSelectedId(displayAgents.find(agent => agent.floorId === floorId)?.id ?? '');
    setFullscreenMode('floor');
  }

  function saveAgent(agent: OfficeAgent) {
    const floor = floors.find(item => item.id === agent.floorId);
    setAgents(current => current.some(item => item.id === agent.id) ? current.map(item => item.id === agent.id ? agent : item) : [...current, agent]);
    if (floor) setActiveOperationId(floor.operationId);
    setActiveFloorId(agent.floorId);
    setSelectedId(agent.id);
    toast.success('Agente salvo neste navegador.');
  }

  function addFloor(template: OfficeFloorTemplate = 'operations') {
    const index = operationFloors.length + 1;
    const floorStyles: OfficeFloorStyle[] = ['oak', 'walnut', 'stone', 'carpet', 'sage'];
    const floorStyle = floorStyles[operationFloors.length % floorStyles.length];
    const floor = createTemplateFloor(activeOperation?.id ?? MAIN_OPERATION_ID, index, template, floorStyle);
    setFloors(current => [...current, floor]);
    if (!venueOf(floor.areas[0]) && !floor.areas.some(area=>area.openPlan)) setAgents(current => [...current, makeRoomAgent(floor.areas[0], floor.id, 'Equipe da operação', activeOperation?.name ?? 'Operação principal')]);
    setActiveOperationId(floor.operationId);
    setActiveFloorId(floor.id);
    setSelectedId('');
    toast.success(`${floor.name} criado pelo modelo ${floorTemplates.find(item => item.id === template)?.name ?? 'Operações'}.`);
  }

  function renameFloor(floorId: string, name: string) {
    setFloors(current => current.map(floor => floor.id === floorId ? { ...floor, name } : floor));
  }

  function deleteFloor(floorId: string) {
    const floorsInOperation = floors.filter(floor => floor.operationId === activeOperationId);
    if (floorsInOperation.length <= 1) return;
    const nextFloor = floorsInOperation.find(floor => floor.id !== floorId);
    if (!nextFloor) return;
    const destinationAreaId = nextFloor.areas[0]?.id;
    setFloors(current => current.filter(floor => floor.id !== floorId));
    setAgents(current => current.map(agent => agent.floorId === floorId ? { ...agent, floorId: nextFloor.id, areaId: destinationAreaId ?? '' } : agent));
    setActiveFloorId(nextFloor.id);
    setFocusedFloorId(nextFloor.id);
    setSelectedId('');
    toast.success('Andar excluído; os agentes foram movidos para o primeiro andar.');
  }

  function addArea(floorId: string, name: string, kind: OfficeRoomKind = 'bay') {
    const floor = floors.find(item => item.id === floorId);
    if (!floor) return;
    const position=nextRoomPosition(floor.areas);
    if(!position){toast.info('Sem espaço livre para outra sala. Crie um novo andar.');return;}
    const area: OfficeArea = { id: crypto.randomUUID(), name, ...position, color: ['#65c1bd', '#f0a96f', '#a695dc', '#df8eaa'][floor.areas.length % 4], kind };
    setFloors(current => current.map(item => item.id === floorId ? { ...item, areas: [...item.areas, area], props: fitFurniture([...item.areas,area], [...(item.props ?? []), ...createRoomFurniture(floorId, area)]) } : item));
    toast.success(`Área “${name}” criada.`);
  }

  function selectOperation(operationId: string) {
    setFollowingId('');
    setActivityCamera(false);
    const firstFloor = floors.find(floor => floor.operationId === operationId);
    setActiveOperationId(operationId);
    if (firstFloor) setActiveFloorId(firstFloor.id);
    setSelectedId(agents.find(agent => agent.floorId === firstFloor?.id)?.id ?? '');
    setFocusedFloorId(firstFloor?.id ?? '');
  }

  function addOperation(name: string, kind: OfficeOperationKind) {
    const operation: OfficeOperation = { id: `operation-${kind}-${crypto.randomUUID()}`, name: name.slice(0, 36), kind };
    const floor = createOperationFloor(operation.id, operation.name, 'Andar térreo', kind === 'product' ? 'stone' : kind === 'niche' ? 'sage' : 'oak');
    setOperations(current => [...current, operation]);
    setFloors(current => [...current, floor]);
    setAgents(current => [...current, makeRoomAgent(floor.areas[0], floor.id, operationKinds.find(item => item.id === kind)?.label ?? 'Equipe da operação', operation.name)]);
    setActiveOperationId(operation.id); setActiveFloorId(floor.id); setFocusedFloorId(floor.id); setSelectedId('');
    toast.success(`Operação “${operation.name}” criada com seu primeiro andar.`);
  }

  function renameOperation(operationId: string, name: string) {
    setOperations(current => current.map(operation => operation.id === operationId ? { ...operation, name: name.slice(0, 36) } : operation));
    setAgents(current => current.map(agent => floors.find(floor => floor.id === agent.floorId)?.operationId === operationId ? { ...agent, task: `Acompanhar a operação de ${name}` } : agent));
  }

  function deleteOperation(operationId: string) {
    if (operations.length <= 1) return;
    const destinationOperation = operations.find(operation => operation.id !== operationId);
    const destinationFloor = floors.find(floor => floor.operationId === destinationOperation?.id);
    if (!destinationOperation || !destinationFloor) return;
    const destinationArea = destinationFloor.areas[0]?.id ?? '';
    const deletedFloorIds = new Set(floors.filter(floor => floor.operationId === operationId).map(floor => floor.id));
    setOperations(current => current.filter(operation => operation.id !== operationId));
    setFloors(current => current.filter(floor => floor.operationId !== operationId));
    setAgents(current => current.map(agent => deletedFloorIds.has(agent.floorId) ? { ...agent, floorId: destinationFloor.id, areaId: destinationArea } : agent));
    setActiveOperationId(destinationOperation.id); setActiveFloorId(destinationFloor.id); setFocusedFloorId(destinationFloor.id); setSelectedId('');
    toast.success('Operação excluída; os personagens foram movidos para outra operação.');
  }

  function updateFloor(floorId: string, values: Partial<OfficeFloor>) {
    setFloors(current => current.map(floor => floor.id === floorId ? { ...floor, ...values } : floor));
  }

  function updateArea(floorId: string, areaId: string, values: Partial<OfficeArea>) {
    setFloors(current => current.map(floor => {
      if (floor.id !== floorId) return floor;
      const areas = floor.areas.map(area => {
        if(area.id!==areaId)return area;
        if(values.x===undefined && values.y===undefined)return {...area,...values};
        if(area.openPlan)return area;
        const position=nextRoomPosition(floor.areas.filter(a=>a.id!==areaId),{...area,...values});
        return position?{...area,...position}:area;
      });
      return { ...floor, areas, props:fitFurniture(areas,floor.props ?? []) };
    }));
  }

  function deleteArea(floorId: string, areaId: string) {
    const floor = floors.find(item => item.id === floorId);
    const destinationArea = floor?.areas.find(area => area.id !== areaId);
    if (!floor || !destinationArea || floor.areas.length <= 1) return;
    const areas = floor.areas.filter(area => area.id !== areaId);
    setFloors(current => current.map(item => item.id === floorId ? { ...item, areas, props:fitFurniture(areas,item.props ?? []) } : item));
    setAgents(current => current.map(agent => agent.floorId === floorId && agent.areaId === areaId ? { ...agent, areaId: destinationArea.id, walking: false } : agent));
    toast.success(`Agentes movidos para “${destinationArea.name}”; área excluída.`);
  }

  function addProp(floorId: string, kind: OfficePropKind) {
    const item = propCatalog.find(prop => prop.kind === kind);
    if (!item) return;
    const floor = floors.find(candidate => candidate.id === floorId);
    const targetRoom: OfficeRoomKind | undefined = kind === 'pool-table' ? 'game' : kind === 'pouf' || kind === 'sofa' ? 'lounge' : kind === 'fridge' || kind === 'kitchen-counter' ? 'kitchen' : undefined;
    const room = targetRoom ? floor?.areas.find(area => area.kind === targetRoom) : undefined;
    const prop: OfficeProp = { id: crypto.randomUUID(), kind, name: item.name, x: room?.x ?? 50, y: room ? Math.min(88, room.y + 5) : 60, size: kind === 'meeting-table' ? 118 : kind === 'pool-table' ? 112 : kind === 'kitchen-counter' ? 92 : kind === 'fridge' ? 48 : kind === 'pouf' ? 48 : 76 };
    if (!updateFloorProps(floorId, current => [...current, prop])) return;
    toast.success(`${item.name} adicionado ao mapa.`);
  }

  function updateFloorProps(floorId: string, update: (props: OfficeProp[]) => OfficeProp[]) {
    const floor = floors.find(item => item.id === floorId);
    if (!floor) return;
    const proposed = update(floor.props ?? []);
    if(isMuseum(floor.areas) && proposed.some(p=>p.kind!=='stairs'&&p.kind!=='elevator'&&museumWalls.some(w=>
      Math.abs(w.x-p.x*10)<w.w/2+p.size*.4 && Math.abs(w.y-p.y*6.4)<w.h/2+p.size*.4))){
      toast.info('Mantenha os expositores e a circulação do museu livres.');return false;
    }
    const fitted = fitFurniture(floor.areas, proposed);
    if (fitted.length !== proposed.length) {
      toast.info('Sem espaço em uma sala compatível. Libere espaço ou escolha outro andar.');
      return false;
    }
    propUndo.current.push({ floorId, props: (floor.props ?? []).map(prop => ({ ...prop })) });
    if (propUndo.current.length > 40) propUndo.current.shift();
    propRedo.current = [];
    setPropHistory({ undo: propUndo.current.length, redo: 0 });
    setFloors(current => current.map(item => item.id === floorId ? { ...item, props: fitted } : item));
    return true;
  }

  function updateProp(floorId: string, propId: string, values: Partial<OfficeProp>) {
    updateFloorProps(floorId, props => props.map(prop => prop.id === propId ? { ...prop, ...values } : prop));
  }

  function deleteProp(floorId: string, propId: string) {
    if (propId.startsWith('workstation:')) {
      const agentId = propId.slice('workstation:'.length);
      const agent = agents.find(item => item.id === agentId) ?? displayAgents.find(item => item.id === agentId);
      if (!agent) return;
      updateFloorProps(floorId, props => [
        ...props.filter(prop => prop.id !== propId && prop.agentId !== agentId),
        { id: propId, kind: 'workstation', name: `Estação de ${agent.name}`, agentId, x: 50, y: 55, size: 74, hidden: true },
      ]);
      return;
    }
    updateFloorProps(floorId, props => props.filter(prop => prop.id !== propId));
  }

  function duplicateProp(floorId: string, source: OfficeProp) {
    const { agentId: _agentId, ...independentSource } = source;
    const copy: OfficeProp = { ...independentSource, id: crypto.randomUUID(), name: `${source.name} · cópia`, x: Math.min(96, source.x + 6), y: Math.min(92, source.y + 6) };
    updateFloorProps(floorId, props => [...props, copy]);
  }

  function moveProps(positions: Array<{ id: string; x: number; y: number; rotation?: number }>) {
    if (!viewFloor || !positions.length) return;
    const next = new Map(positions.map(position => [position.id, position]));
    updateFloorProps(viewFloor.id, props => {
      const moved = props.map(prop => { const position = next.get(prop.id); return position ? { ...prop, ...position } : prop; });
      const existing = new Set(moved.map(prop => prop.id));
      const newStations = positions.flatMap(position => {
        if (!position.id.startsWith('workstation:') || existing.has(position.id)) return [];
        const agentId = position.id.slice('workstation:'.length);
        const agent = agents.find(item => item.id === agentId && item.floorId === viewFloor.id)
          ?? displayAgents.find(item => item.id === agentId && item.floorId === viewFloor.id);
        return agent ? [{
          id: position.id, kind: 'workstation' as const, name: `Estação de ${agent.name}`,
          agentId: agent.id, x: position.x, y: position.y, rotation: position.rotation ?? 0, size: 74,
          workstationModel: agent.workstationModel ?? 'desktop' as const,
        }] : [];
      });
      return [...moved, ...newStations];
    });
  }

  function undoPropChange(direction: 'undo' | 'redo') {
    const source = direction === 'undo' ? propUndo.current : propRedo.current;
    const target = direction === 'undo' ? propRedo.current : propUndo.current;
    const snapshot = source.pop();
    if (!snapshot) return;
    const current = floors.find(item => item.id === snapshot.floorId);
    if (current) target.push({ floorId: current.id, props: (current.props ?? []).map(prop => ({ ...prop })) });
    setFloors(items => items.map(item => item.id === snapshot.floorId ? { ...item, props: snapshot.props } : item));
    setPropHistory({ undo: propUndo.current.length, redo: propRedo.current.length });
  }

  function selectFloor(floorId: string) {
    setFollowingId('');
    setActivityCamera(false);
    const floor = floors.find(item => item.id === floorId);
    if (floor) setActiveOperationId(floor.operationId);
    setActiveFloorId(floorId);
    setFocusedFloorId(floorId);
    setSelectedId(agents.find(agent => agent.floorId === floorId)?.id ?? '');
  }

  async function openAgentChat(recipient = selected) {
    if (!recipient || !orgId || !user) return;
    try {
      const chatId = await openAgentConversation(orgId, user.uid, recipient);
      navigate(`/chat?agentId=${encodeURIComponent(recipient.id)}&chatId=${encodeURIComponent(chatId)}`);
    } catch { toast.error('Não foi possível abrir a conversa do agente.'); }
  }

  function inspectAgent(agent: OfficeAgent) {
    setSelectedId(agent.id);
    if (fullscreen || editingLayout) return;
    if (followingId && followingId !== agent.id) setFollowingId('');
    setPanel('agents');
    agentsRef.current?.scrollTo(0, 0);
  }
  async function agentAction(agent: OfficeAgent, action: 'chat' | 'follow' | 'edit' | 'station') {
    if (action === 'follow') { setFollowingId(agent.id); return; }
    if (fullscreen) await toggleFullscreen();
    setPanel(null);
    if (action === 'chat') { await openAgentChat(agent); return; }
    const configured = agents.find(item => item.id === agent.id) ?? runtime?.agents.find(item => item.id === agent.id) ?? agent;
    if (action === 'edit') { setEditingAgent(configured); return; }
    focusFloor(configured.floorId);
    setSelectedId(agent.id);
    setEditingLayout(true);
  }
  function openPanorama(){
    setPanel(null);
    setPanorama(true);
    setFullscreenMode('floor');
    if(!fullscreen)void toggleFullscreen();
  }
  function expand() {
    setPanorama(false);
    setPanel(null);
    changeView('rotate-floors');
    setFocusedFloorId(deck.find(f=>f.id===viewFloor?.id)?.id ?? deck[0]?.id);
    setPaused(false);
    void toggleFullscreen();
  }
  const liveLabel = runtime
    ? runtime.agents.some(agent => agent.status !== 'offline') ? 'Ao vivo' : 'Sem sinal recente'
    : runtimeState.error ? 'Prévia local' : simulation ? 'Demonstração' : 'Demonstração pausada';

  return <OfficeSignal.Provider value={{online:runtime ? !runtimeState.error && Date.now()-runtime.updatedAt<120000 : undefined,events:runtime?.events}}>
    <OfficeSale.Provider value={saleUntil}><OfficeWeather.Provider value={climate}><div ref={pageRef} className={`agent-office-page ${fullscreen ? 'agent-office-fullscreen' : ''} office-studio`}>

    {progress.inspecting!==null&&<CityLedger60 record={chronicle} progress={progress}/>}
    <Suspense fallback={<div role="status" className="hub-panel absolute z-50 p-3">Abrindo o Office…</div>}>
      {gallery!==null&&<MuseumGallery heritage={heritage} initialIndex={gallery} onClose={()=>setGallery(null)}/>}
    </Suspense>
    {directory && createPortal(<LocationDirectory key={scope} scope={scope} floors={operationFloors} agents={displayAgents} current={viewFloor?.id} onClose={()=>setDirectory(false)} onVisit={(floorId,agent)=>{
      setDirectory(false);
      selectFloor(floorId);
      if(agent)inspectAgent(agent);
    }}/>,document.body)}
    {!fullscreen && <header className="office-studio-bar">
      <div className="office-studio-title">
        <button type="button" className="office-icon-button" onClick={() => navigate('/workspace')} aria-label="Voltar ao espaço de trabalho"><ArrowLeft size={17}/></button>
        <h1>Escritório</h1>
        <span className="office-studio-status" data-live={liveLabel === 'Ao vivo'}><i/>{liveLabel}</span>
      </div>
      <div className="office-studio-floor">
        <button type="button" className="directory19-open" title="Explorar ambientes e agentes" aria-label="Explorar ambientes" onClick={()=>setDirectory(true)}><Layers size={16}/></button>
        <HubSelect value={viewFloor?.id ?? ''} onChange={event => selectFloor(event.target.value)} aria-label="Selecionar andar">
          {operationFloors.map(floor => <option key={floor.id} value={floor.id}>{floor.name}</option>)}
        </HubSelect>
      </div>
      <div className="office-studio-actions">
        <a href="/world/" target="_blank" rel="noopener noreferrer" className="office-world-link" title="Abrir Hub City em outra guia" aria-label="Abrir Hub City em outra guia"><Tv size={17}/><span>Hub City</span></a>
        <button type="button" aria-label="Hub City" title="Hub City · Panorama em tela cheia" onClick={openPanorama}><CityIcon size={17}/><span>Hub City</span></button>
        {progress.enabled&&<button type="button" aria-label="Evolução da cidade" onClick={()=>{setPanel(null);progress.inspect('');}}><MapPinned size={16}/><span>Evolução</span></button>}
        {viewFloor&&isMuseum(viewFloor.areas)&&<button type="button" aria-label="Abrir acervo do museu" onClick={()=>setGallery(0)}><Landmark size={16}/><span>Acervo</span></button>}
        {followingId && <button type="button" aria-label="Parar de acompanhar" onClick={() => setFollowingId('')}><Video size={16}/><span>{followedAgent?.name}</span><X size={13}/></button>}
        <button type="button" ref={rosterRef} aria-label="Agentes do escritório" aria-expanded={panel==='agents'} aria-controls="office-roster" onClick={() => setPanel(panel==='agents'?null:'agents')}>
          <Users size={16}/><span>Agentes</span><b>{visibleAgents.length}</b>
        </button>
        <div ref={settingsRef}>
          <button type="button" aria-label="Configurar escritório" aria-expanded={panel==='settings'} aria-controls="office-options" onClick={() => setPanel(panel==='settings'?null:'settings')}>
            <SlidersHorizontal size={16}/><span>Configurar</span>
          </button>
          {panel==='settings' && <div role="dialog" id="office-options" data-hub-popup aria-label="Configurar escritório" className="office-studio-settings">
            <div className="office-side-heading"><h2>Configurar escritório</h2>
              <button type="button" aria-label="Fechar configurações" onClick={()=>setPanel(null)}><X size={16}/></button>
            </div>
            <button type="button" onClick={()=>{setPanel(null);setDirectory(true)}}><Layers size={16}/>Explorar ambientes e agentes</button>
            <label>Operação<HubSelect value={activeOperation?.id ?? ''} onChange={event=>selectOperation(event.target.value)} aria-label="Selecionar operação">
              {operations.map(operation=><option key={operation.id} value={operation.id}>{operation.name}</option>)}
            </HubSelect></label>
            <label className="office-compact-floor">Andar<HubSelect value={viewFloor?.id ?? ''} onChange={event=>selectFloor(event.target.value)} aria-label="Andar do escritório">
              {operationFloors.map(floor=><option key={floor.id} value={floor.id}>{floor.name}</option>)}
            </HubSelect></label>
            <hr/><strong>Imagem e ambiente</strong>
            <label>Qualidade gráfica<HubSelect aria-label="Qualidade gráfica" value={rendering.mode} onChange={event=>rendering.select(event.target.value)}>
              <option value="economy">Econômica · 20 fps</option>
              <option value="balanced">Equilibrada · 30 fps</option>
              <option value="high">Alta · 60 fps</option>
            </HubSelect></label>
            <WeatherSettings/>
            <button type="button" aria-pressed={activityCamera} onClick={()=>{setFollowingId('');setActivityCamera(value=>!value)}}><Video size={16}/>Câmera de atividade {activityCamera && <Check size={15}/>}</button>
            <small>Modo Vida automático · Ajuste personalidade, horários e ritmo ao editar cada agente. Tarefas reais têm prioridade.</small>
            {!runtime && <button type="button" onClick={toggleSimulation}>{simulation?<Pause size={16}/>:<Play size={16}/>} {simulation?'Pausar demonstração':'Iniciar demonstração'}</button>}

            <hr/><strong>Equipe e espaços</strong>
            <button type="button" onClick={()=>{setPanel(null);setEditingAgent(null)}}><Plus size={16}/>Novo agente</button>
            <button type="button" onClick={()=>{setPanel(null);setEditingLayout(value=>!value)}}><Move size={16}/>{editingLayout?'Concluir edição':'Mover móveis'}</button>
            <button type="button" onClick={()=>{setPanel(null);setEditingSpaces(true)}}><Pencil size={16}/>Operações e andares</button>
            <button type="button" onClick={()=>{setPanel(null);setEditingEvents(true)}}><CalendarDays size={16}/>Metas e temas</button>
            <span className={`office-sync-indicator sync-${officeSyncStatus}`}><i/>{officeSyncStatus === 'synced' ? 'Escritório sincronizado' : officeSyncStatus === 'connecting' ? 'Sincronizando…' : officeSyncStatus === 'error' ? 'Falha ao sincronizar' : 'Salvo neste dispositivo'}</span>
            <small>Personagens Habblaud · Móveis Pixel Agents (MIT)</small>
          </div>}
        </div>
        <button type="button" aria-label="Tela cheia" title="Tela cheia" onClick={expand}><Maximize2 size={17}/></button>
      </div>
    </header>}
    {!fullscreen && editingLayout && <div className="office-studio-edit">
      <button type="button" disabled={!propHistory.undo} onClick={()=>undoPropChange('undo')} aria-label="Desfazer posição de móvel"><Undo2 size={15}/> Desfazer</button>
      <button type="button" disabled={!propHistory.redo} onClick={()=>undoPropChange('redo')} aria-label="Refazer posição de móvel"><Redo2 size={15}/> Refazer</button>
      <button type="button" aria-label="Concluir posição" onClick={()=>setEditingLayout(false)}><Check size={16}/> Concluir</button>
    </div>}
    {fullscreen && !fixed && <OfficeFullscreenControls floorName={activeFloor?.name} onPanorama={openPanorama} route={route} cityAvailable={!!city.length} insideAvailable={!!inside.length} onRoute={changeRoute}
      paused={paused} onPause={()=>setPaused(v=>!v)} sound={audio.sound} onSound={audio.toggle} onExit={toggleFullscreen}/>}
    <div className="agent-office-body" data-roster={panel==='agents'}>
      <RenderQuality.Provider value={rendering.preset}><TourAudio.Provider value={audio}>
      <section className="agent-office-map-column">
        {fixed?<Suspense fallback={<button type="button" onClick={toggleFullscreen}>Sair da Hub City</button>}>
          <HubCity landmarks={chronicle.visible} key={orgId??"offline"} season={seasonalActive?eventSettings.season.name:undefined} celebration={activeCelebration?.title} visual={progress.visual} working={workingCount} sales={progress.data?.sales??0}
            agents={leaders.length} products={progress.products.length}
            niches={operations.filter(op=>op.kind==='niche').length}
            commerce={progress.data}
            onExit={toggleFullscreen} onOffice={()=>{setPanorama(false);changeRoute('inside');changeView('rotate-floors');}}/>
        </Suspense>:presenting && route==='city'  && viewFloor ? <CityPanorama key={progress.visual.level} progress={progress}
          cinematic
          operations={operations} hasSale={Boolean(transactions&&paidSales(transactions,todayKey).length)}
          milestones={Object.keys(eventSettings.triggeredMilestones??{}).length} onMuseum={()=>setGallery(0)}
          saleUntil={saleUntil} celebration={activeCelebration?.title} season={seasonalActive?eventSettings.season.name:undefined} floors={operationFloors} agents={displayAgents} lives={lives} floor={viewFloor}
          animated={simulation||!!runtime} lighting="auto" subject={tourTarget?.id} paused={paused||progress.inspecting!==null} seconds={rotationSeconds}
          hold={holdCity} enter={()=>changeRoute('inside')} fallback={()=>void toggleFullscreen()}/> :
        <OfficeRoom unlocked={viewFloor&&isMuseum(viewFloor.areas)?heritage.unlocked:undefined} teamSize={teamSize} leaders={leaders} realWork={!!runtime&&!runtimeState.error&&Date.now()-runtime.updatedAt<120000} onExhibit={setGallery} floors={operationFloors} onRide={focusFloor} presenting={presenting} lighting="auto" activityCamera={activityCamera && (!fullscreen || fullscreenMode === 'floor')} cameraAgentId={presenting ? tourTarget?.id : followingId || activityAgent?.id} onAgentAction={fullscreen ? agentAction : undefined} agents={visibleAgents} stationAgents={agents} areas={viewFloor?.areas ?? []} props={viewFloor?.props ?? []} floorId={viewFloor?.id ?? MAIN_FLOOR_ID} floorStyle={viewFloor?.floorStyle ?? 'oak'} floorColor={viewFloor?.floorColor ?? '#d9ae72'} meeting={meeting} selectedId={panel==='agents' || followingId ? selected?.id ?? '' : ''} simulation={simulation} liveAgents={Boolean(runtime)} fullscreen={fullscreen} editingLayout={editingLayout && !fullscreen} onDuplicateProp={prop => duplicateProp(viewFloor?.id ?? MAIN_FLOOR_ID, prop)} onMoveProps={moveProps} onDeleteProp={propId => deleteProp(viewFloor?.id ?? MAIN_FLOOR_ID, propId)} onExitFullscreen={toggleFullscreen} reviewIds={reviewIds} celebration={activeCelebration} season={seasonalActive && !activeCelebration ? eventSettings.season.name : undefined} onSelect={inspectAgent}/>}
        {presenting && route!=='city' && viewFloor && <FloorArrival floor={viewFloor} relaxed={rotationOrder==='relax'}/>}
        {presenting && <span className="sr-only" role="status" data-tour-location={viewFloor?.id}>{viewFloor?.name}</span>}
        {!fixed&&<div className="agent-office-map-footer"><span><i className="office-dot office-dot-working"/> {workingCount} trabalhando</span><span><i className="office-dot office-dot-review"/> {reviewAgents.length} para revisar</span><span className="office-map-credit">{viewFloor?.name}</span></div>}
      </section>
      {!fullscreen && panel==='agents' && <aside data-hub-popup id="office-roster" ref={agentsRef} aria-label="Equipe e atividade" className="agent-office-sidebar">
        <section className="office-side-card office-selected-card">
          <div className="office-side-heading"><div><span className="office-kicker">ESTAÇÃO SELECIONADA</span><h2>Atividade</h2></div><button className="office-icon-button" type="button" aria-label="Fechar agentes" onClick={()=>{setPanel(null);rosterRef.current?.focus()}}><X size={16}/></button></div>
          {selected ? <><div className="office-selected-agent"><span className="office-mini-sprite" style={{ '--agent-accent': selected.color } as CSSProperties}><Sprite agent={selected} facing="down" working={selected.status === 'working'}/></span><div><h3>{selected.name}</h3><p>{selected.role}</p></div><span className="office-state" style={{ '--state-color': statusColor[selected.status] } as CSSProperties}><i/>{statusLabel[selected.status]}</span></div>
            <Crew60 leader={selected} size={teamSize} events={progress.stream.log.events}/>
            <div className="office-task-card"><span>ATIVIDADE ATUAL</span><strong>{selected.task}</strong><p>{selected.update}</p>{runtime && (selected.status==='idle'||selected.status==='break') && <small>Tempo livre · animação local em {viewFloor?.name}</small>}</div>
            {runtime && <AgentWork agent={selected} events={runtime.events} fresh={liveLabel==='Ao vivo'}/>}
            <button className="office-chat-button" type="button" onClick={()=>void agentAction(selected,'station')}>Localizar estação</button>
            {runtime && <details className="office-task-card"><summary>Missão e recursos</summary>
              {selected.stepId && <button type="button" className="office-chat-button" onClick={()=>navigate('/operations?tab=missions&stepId='+selected.stepId)}>Acompanhar missão</button>}
              <button type="button" className="office-chat-button" onClick={()=>navigate('/operations?tab=team&agentId='+encodeURIComponent(selected.id))}>Equipe e habilidades</button>
              <button type="button" className="office-chat-button" onClick={()=>navigate('/wiki?tab=memory')}>Memória dos agentes</button>
              <button type="button" className="office-chat-button" onClick={()=>navigate('/operations?tab=models')}>Consumo dos agentes</button>
            </details>}
            {lives[selected.id] && <LifeStats agent={selected} agents={displayAgents} life={lives[selected.id]}/>}
            {!runtime&&<details className="office-task-card"><summary>Histórico de {selected.name}</summary>{eventLog.filter(entry => entry.includes(selected.name)).slice(0, 8).map((entry,index) => <p key={index}>{entry}</p>)}</details>}
            <button type="button" className="office-chat-button" onClick={() => setFollowingId(current => current === selected.id ? '' : selected.id)}>{followingId === selected.id ? 'Parar de acompanhar' : `Acompanhar ${selected.name}`}</button><button type="button" className="office-chat-button" onClick={() => openAgentChat()}><MessageCircle size={16}/> Conversar diretamente com {selected.name}</button>
          </> : <p className="office-empty-note">Adicione seu primeiro agente para começar.</p>}
        </section>
        <section className="office-side-card office-team-card"><div className="office-side-heading"><div><span className="office-kicker">SEU ESPAÇO</span><h2>Estações</h2></div><button className="office-icon-button" type="button" aria-label="Adicionar agente" onClick={() => {setPanel(null);setEditingAgent(null)}}><Plus size={17}/></button></div>
          <div className="office-agent-list">{displayAgents.map(agent => <div key={agent.id} className={`office-agent-row ${selected?.id === agent.id ? 'is-selected' : ''}`}><button type="button" className="office-agent-row-main" aria-pressed={selected?.id === agent.id} onClick={() => { focusFloor(agent.floorId); inspectAgent(agent); }}><span className="office-row-avatar" style={{ '--agent-accent': agent.color } as CSSProperties}><Sprite agent={agent} working={false}/></span><span className="office-row-copy"><strong>{agent.name}</strong><small>{operations.find(operation => operation.id === floors.find(floor => floor.id === agent.floorId)?.operationId)?.name ?? 'Operação'} · {floors.find(floor => floor.id === agent.floorId)?.name ?? 'Andar'} · {agent.role}</small></span><i className="office-row-status" style={{ backgroundColor: statusColor[agent.status] }}/></button><button type="button" className="office-row-edit" aria-label={`Editar ${agent.name}`} onClick={() => void agentAction(agent,'edit')}><Pencil size={14}/></button></div>)}</div>
        </section>
        <section className="office-side-card office-activity-card"><div className="office-side-heading"><div><span className="office-kicker">ACOMPANHAMENTO</span><h2>Atividade recente</h2></div><span className="office-log-indicator"><i/></span></div><div className="office-activity-list">{runtime ? runtime.events.length ? runtime.events.map((entry, index) => <p key={`${entry.id}-${index}`} onClick={() => { if (entry.agentId) { setFollowingId(entry.agentId); setSelectedId(entry.agentId); } }} role={entry.agentId ? 'button' : undefined} tabIndex={entry.agentId ? 0 : undefined} onKeyDown={event => { if ((event.key === 'Enter' || event.key === ' ') && entry.agentId) setFollowingId(entry.agentId); }}><i/>{new Date(entry.occurredAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {entry.title}{entry.detail ? ` — ${entry.detail}` : ''}</p>) : <p className="office-empty-note">Nenhum evento recente chegou do runtime.</p> : eventLog.map((entry,index) => <p key={`${entry}-${index}`}><i/>{entry}</p>)}</div><div className="office-connection-note"><span className="office-connection-icon"><Sparkles size={15}/></span><span><strong>{runtime ? liveLabel === 'Ao vivo' ? 'Feed de agentes conectado' : 'Agentes sem sinal' : 'Prévia visual temporária'}</strong><small>{runtime ? `Última sincronização: ${new Date(runtime.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Tarefas vêm do servidor. O lazer é animado localmente.` : runtimeState.error ? 'Não foi possível ler o feed real agora; a demonstração permanece local.' : 'Quando os agentes e a VPS estiverem configurados, este painel receberá seus eventos reais.'}</small></span></div></section>
      </aside>}
      </TourAudio.Provider></RenderQuality.Provider>
    </div>

    {typeof document !== 'undefined' && createPortal(<AnimatePresence>{editingAgent !== undefined && <motion.div key="agent-editor" className="office-agent-editor-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><AgentEditor agent={editingAgent ?? undefined} agents={displayAgents} floors={floors} defaultFloorId={activeFloor?.id ?? MAIN_FLOOR_ID} onSave={saveAgent} onClose={() => setEditingAgent(undefined)}/></motion.div>}</AnimatePresence>, document.body)}
    <AnimatePresence>{editingSpaces && <motion.div key="space-editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><SpaceEditor operations={operations} activeOperationId={activeOperation?.id ?? MAIN_OPERATION_ID} floors={floors} selectedFloorId={activeFloor?.id ?? MAIN_FLOOR_ID} onSelectOperation={selectOperation} onAddOperation={addOperation} onRenameOperation={renameOperation} onDeleteOperation={deleteOperation} onSelectFloor={selectFloor} onAddFloor={addFloor} onRenameFloor={renameFloor} onDeleteFloor={deleteFloor} onUpdateFloor={updateFloor} onAddArea={addArea} onUpdateArea={updateArea} onDeleteArea={deleteArea} onAddProp={addProp} onUpdateProp={updateProp} onDeleteProp={deleteProp} onDuplicateProp={duplicateProp} onClose={() => setEditingSpaces(false)}/></motion.div>}</AnimatePresence>
    <AnimatePresence>{editingEvents && <motion.div key="event-editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><EventSettingsEditor settings={eventSettings} metrics={metrics} onUpdate={updateEventSettings} onPreview={previewCelebration} onPreviewSeason={previewSeason} onClose={() => setEditingEvents(false)}/></motion.div>}</AnimatePresence>
  </div></OfficeWeather.Provider></OfficeSale.Provider></OfficeSignal.Provider>;
}

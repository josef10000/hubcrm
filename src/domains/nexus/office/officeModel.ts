import { kits,kitKeys,kitFloor } from './floorKit';
import { campusKeys, campusFloor, campusNames, type CampusKey } from './campus';
import { museumFloor } from './museumFloor';
import {lifeFloor,venueTemplates,venueIds,type Venue} from './lifeFloors';
import type {OfficeAppearance} from '../officeArt/wardrobe';
import { amenityCatalog, gymAreas, gymFloor, isGym, commonsAreas, commonsFloor, isCommonsFloor, type AmenityKind } from "./commonsFloor";
import { gamesFloor } from "./gamesFloor";
import { fitFurniture } from "./furnitureLayout";
import headquarters from './headquarters.tmj.json';
import { Armchair, Coffee, DoorOpen, Gamepad2, Presentation, Users } from 'lucide-react';

export type AgentStatus = 'idle' | 'working' | 'review' | 'break' | 'blocked' | 'offline';
export type OfficeActivity = 'pool' | 'meal' | 'rest';
export type OfficeRoomKind = 'bay' | 'private-office' | 'team-office' | 'meeting' | 'presentation' | 'lounge' | 'game' | 'kitchen' | 'gym' | 'shop' | 'dining';
export type OfficeOperationKind = 'general' | 'product' | 'niche' | 'blog';
export type OfficeFloorStyle = 'oak' | 'walnut' | 'stone' | 'carpet' | 'sage';
export type OfficePropKind = 'desk' | 'workstation' | 'meeting-table' | 'sofa' | 'plant' | 'stairs' | 'elevator' | 'chair' | 'coffee-table' | 'bookshelf' | 'whiteboard' | 'pool-table' | 'pouf' | 'kitchen-counter' | 'fridge' | 'arcade' | 'foosball' | 'air-hockey' | AmenityKind;
export type OfficeWorkstationModel = 'desktop' | 'laptop' | 'dual-monitor';
export type OfficeAccessibility = 'none' | 'wheelchair' | 'cane' | 'prosthesis' | 'hearing-aid';

export const roomKinds: { id: OfficeRoomKind; label: string; icon: typeof DoorOpen }[] = [
  { id: 'bay', label: 'Baia de trabalho', icon: DoorOpen },
  { id: 'private-office', label: 'Escritório individual', icon: DoorOpen },
  { id: 'team-office', label: 'Sala da equipe', icon: Users },
  { id: 'meeting', label: 'Sala de reunião', icon: Users },
  { id: 'presentation', label: 'Sala de apresentação', icon: Presentation },
  { id: 'lounge', label: 'Sala de descanso', icon: Armchair },
  { id: 'game', label: 'Sala de jogos', icon: Gamepad2 },
  { id: 'kitchen', label: 'Copa e cozinha', icon: Coffee },
];

export const operationKinds: { id: OfficeOperationKind; label: string }[] = [
  { id: 'general', label: 'Operação geral' },
  { id: 'product', label: 'Produto' },
  { id: 'niche', label: 'Nicho' },
  { id: 'blog', label: 'Blog ou canal' },
];

export interface OfficeProp { id: string; kind: OfficePropKind; name: string; x: number; y: number; size: number; rotation?: number; agentId?: string; workstationModel?: OfficeWorkstationModel; hidden?: boolean }
export interface OfficeMilestone { id: string; name: string; metric: 'sales' | 'profit'; target: number; enabled: boolean }
interface OfficeSeason { name: string; start: string; end: string; enabled: boolean }
export type CelebrationTheme = 'spark' | 'gold' | 'confetti';
export type CelebrationDuration = 'midnight' | '2' | '6' | '12' | '24';
export interface OfficeCelebration { title: string; until: number; milestoneId?: string; theme?: CelebrationTheme }
export interface OfficeEventSettings { milestones: OfficeMilestone[]; season: OfficeSeason; celebration?: OfficeCelebration; seasonPreviewUntil?: number; celebrationTheme?: CelebrationTheme; celebrationDuration?: CelebrationDuration; triggeredMilestones?: Record<string, string>; simulatedCompleted?: number; completedDate?: string }
export interface OfficeMeeting { floorId: string; areaId: string; participants: string[]; arrived: boolean; agenda?: string; result?: string }

export interface OfficeArea {
  openPlan?: boolean;
  decor?: string;
  id: string;
  name: string;
  x: number;
  y: number;
  color: string;
  kind?: OfficeRoomKind;
}

export interface OfficeOperation { mediaStudiosAdded?:boolean; expanded17?:boolean; expanded14?:boolean; outsideAdded?:boolean; cityAdded?:boolean; clubsAdded?:boolean; campusAdded?: boolean; lifeAdded?: boolean; gamesAdded?: boolean; commonsAdded?: boolean; id: string; name: string; kind: OfficeOperationKind; sourceId?: string }

export interface OfficeFloor {
  id: string;
  name: string;
  purpose?: string;
  operationId: string;
  floorStyle: OfficeFloorStyle;
  floorColor: string;
  areas: OfficeArea[];
  props?: OfficeProp[];
}

export interface OfficeAgent {
  id: string;
  name: string;
  role: string;
  task: string;
  floorId: string;
  areaId: string;
  color: string;
  look: number;
  appearance?: OfficeAppearance;
  accessibility?: OfficeAccessibility;
  birthday?: string;
  workStart?: string;
  workEnd?: string;
  pace?: 'slow' | 'normal' | 'fast';
  personality?: 'balanced' | 'social' | 'calm' | 'active';
  workstationModel?: OfficeWorkstationModel;
  status: AgentStatus;
  update: string;
  walking?: boolean;
  activity?: OfficeActivity;
  lastSeenAt?: number;
  stepId?: string;
  taskPath?: string;
  artifactPath?: string;
}

export const STORAGE_VERSION = 7;
export const PREVIOUS_STORAGE_VERSION = 6;
export const OLDER_STORAGE_VERSION = 5;
export const OLDER_SUPPORTED_STORAGE_VERSION = 4;
export const LEGACY_STORAGE_VERSION = 1;
export const MAIN_FLOOR_ID = 'floor-main';
export const MAIN_OPERATION_ID = 'operation-main';
export const furniture = '/assets/agent-office/furniture';
const starterAreas:OfficeArea[]=headquarters.layers[0].objects.map(room=>({
  id:room.properties.find(p=>p.name==='key')!.value, name:room.name,
  x:room.x/10,y:room.y/6.4,kind:room.type as OfficeRoomKind,
  color:room.properties.find(p=>p.name==='accent')!.value,
}));
const oldCenters:Record<string,number[]>={ops:[22,31],finance:[75,31],content:[24,71],development:[74,71],'meeting-room':[50,50]};
const oldProps:Record<string,number[]>={stairs:[91,82],sofa:[47,53],'coffee-table':[51,37],bookshelf:[6,57],whiteboard:[94,57],'plant-left':[6,35],'plant-right':[94,35],'meeting-table':[50,53]};
function upgradeHeadquarters(floor:OfficeFloor){
  if(floor.id!==MAIN_FLOOR_ID||floor.areas.length!==5||new Set(floor.areas.map(a=>a.id)).size!==5||!floor.areas.every(a=>Array.isArray(oldCenters[a.id])&&oldCenters[a.id][0]===a.x&&oldCenters[a.id][1]===a.y))return floor;
  const areas=floor.areas.map(area=>{
    const position=starterAreas.find(a=>a.id===area.id)!;
    return {...area,x:position.x,y:position.y};
  });
  areas.push({...starterAreas[5]});
  const defaults=createDefaultFurnitureProps(floor.id,areas);
  const props=Array.isArray(floor.props) ? floor.props.map(prop=>{
    const old=oldProps[prop.id.slice(floor.id.length+1)];
    const next=defaults.find(item=>item.id===prop.id) ?? defaults.find(item=>item.kind===prop.kind);
    return next&&old&&old[0]===prop.x&&old[1]===prop.y ? {...prop,x:next.x,y:next.y}:prop;
  }) : undefined;
  return {...floor,areas,props};
}
function createDefaultFurnitureProps(floorId: string, areas: OfficeArea[]): OfficeProp[] {
  if(isGym(areas))return gymFloor(MAIN_OPERATION_ID,floorId).props!;
  if(isCommonsFloor(areas))return commonsFloor(MAIN_OPERATION_ID,floorId).props!;
  const standard: OfficeProp[] = [
    { id: `${floorId}-stairs`, kind: 'stairs', name: 'Escada para os andares', x: 96, y: 94, size: 54 },
    { id: `${floorId}-bookshelf`, kind: 'bookshelf', name: 'Estante', x: 4, y: 50, size: 44 },
    { id: `${floorId}-whiteboard`, kind: 'whiteboard', name: 'Quadro branco', x: 96, y: 50, size: 44 },
  ];
  const plants: OfficeProp[] = floorId === MAIN_FLOOR_ID ? [
    { id: `${floorId}-plant-left`, kind: 'plant', name: 'Planta de canto', x: 6, y: 35, size: 34 },
  ] : [];
  return fitFurniture(areas,[...plants,...areas.flatMap(area => createRoomFurniture(floorId, area)), ...standard]);
}

// Saved template floors have random IDs. Match the old layout and all generated
// furniture before retiring its extra lounge, leaving user-defined rooms alone.
export function upgradeOfficeAnnex(floor:OfficeFloor,agents:readonly OfficeAgent[]){
  const annex=floor.areas.at(-1);
  if(!annex||annex.kind!=='lounge'||annex.color!=='#c38fbd'||!floor.props||
    agents.some(agent=>agent.areaId===annex.id))return floor;
  const layout=floor.areas.map(area=>[area.x,area.y].join(',')).join('/');
  const plans:Record<string,[string,string,number,number]>={
    '25,32/70,31/35,71/78,69':['Operação geral','Pausa',50,71],
    '28,35/72,35/31,72/72,72':['Operação geral','Pausa',50,72],
    '22,33/68,29/40,72/78,70':['Conteúdo','Pausa',45,72],
    '50,29/73,68/24,72':['Reuniões','Descanso',58,68],
  };
  const plan=plans[layout];
  if(!plan||plan[0]!==floor.purpose||plan[1]!==annex.name||annex.openPlan||annex.decor)return floor;
  const defaults=createDefaultFurnitureProps(floor.id,floor.areas);
  if(defaults.length!==floor.props.length||floor.props.some((item,i)=>
    Object.keys({...item,...defaults[i]}).some(key=>Reflect.get(item,key)!==Reflect.get(defaults[i],key))))return floor;
  const areas=floor.areas.slice(0,-1);
  areas[areas.length-1]={...areas[areas.length-1],x:plan[2],y:plan[3]};
  return {...floor,areas,props:createDefaultFurnitureProps(floor.id,areas)};
}

export function createRoomFurniture(floorId: string, area: OfficeArea): OfficeProp[] {
  const y = Math.min(88, area.y + 5);
  switch (area.kind) {
    case 'meeting':
      return [{ id: floorId === MAIN_FLOOR_ID && area.id === 'meeting-room' ? `${floorId}-meeting-table` : `${floorId}-meeting-table-${area.id}`, kind:'meeting-table', name:'Mesa de reunião', x:area.x, y:area.y+1, size:140 }];
    case 'game':
      return [{ id: `${floorId}-pool-table-${area.id}`, kind: 'pool-table', name: 'Mesa de sinuca', x: area.x, y, size: 112 }];
    case 'kitchen':
      return [
        { id: `${floorId}-kitchen-counter-${area.id}`, kind: 'kitchen-counter', name: 'Bancada da cozinha', x: Math.max(16, area.x - 6), y, size: 92 },
        { id: `${floorId}-fridge-${area.id}`, kind: 'fridge', name: 'Geladeira', x: Math.min(88, area.x + 13), y: area.y + 1, size: 48 },
      ];
    case 'lounge':
      return [
        { id: floorId === MAIN_FLOOR_ID && area.id === 'coffee' ? `${floorId}-sofa` : `${floorId}-sofa-${area.id}`, kind:'sofa', name:'Sofá', x:area.x, y:area.y-2.5, size:112 },
        { id: floorId === MAIN_FLOOR_ID && area.id === 'coffee' ? `${floorId}-coffee-table` : `${floorId}-coffee-table-${area.id}`, kind:'coffee-table', name:'Mesa de centro', x:area.x, y:area.y+5, size:50 },
        { id: `${floorId}-pouf-a-${area.id}`, kind: 'pouf', name: 'Pufe', x: Math.max(12, area.x - 9), y: Math.min(88, area.y + 6), size: 48 },
        { id: `${floorId}-pouf-b-${area.id}`, kind: 'pouf', name: 'Pufe', x: Math.min(88, area.x + 9), y: Math.min(88, area.y + 6), size: 48 },
      ];
    default:
      return [];
  }
}

export const starterOperations: OfficeOperation[] = [{ id: MAIN_OPERATION_ID, name: 'Operação principal', kind: 'general' }];
export const starterFloors: OfficeFloor[] = [{ id: MAIN_FLOOR_ID, operationId: MAIN_OPERATION_ID, name: 'Andar principal', purpose: 'Operação geral', floorStyle: 'oak', floorColor: '#d9ae72', areas: starterAreas, props: createDefaultFurnitureProps(MAIN_FLOOR_ID, starterAreas) }];

export function createOperationFloor(operationId: string, operationName: string, floorName = 'Andar térreo', floorStyle: OfficeFloorStyle = 'sage'): OfficeFloor {
  const id = crypto.randomUUID();
  const areas: OfficeArea[] = [
    { id: crypto.randomUUID(), name: operationName.slice(0, 32), x: 28, y: 35, color: '#70c7bd', kind: 'bay' },
    { id: crypto.randomUUID(), name: 'Planejamento', x: 72, y: 35, color: '#82aee2', kind: 'presentation' },
    { id: crypto.randomUUID(), name: 'Reunião', x: 50, y: 72, color: '#d2a579', kind: 'meeting' },
  ];
  const colors: Record<OfficeFloorStyle, string> = { oak: '#d9ae72', walnut: '#76513e', stone: '#a6a6a0', carpet: '#8e8298', sage: '#95ad88' };
  return { id, operationId, name: floorName, purpose: 'Operação geral', floorStyle, floorColor: colors[floorStyle], areas, props: createDefaultFurnitureProps(id, areas) };
}

export type OfficeFloorTemplate = `club:${string}` | Venue | CampusKey | 'executive' | 'development' | 'finance' | 'creative' | 'operations' | 'content' | 'campaigns' | 'product' | 'meeting' | 'social' | 'arcade' | 'commons' | 'gym' | 'museum';
export const floorTemplates: { id: OfficeFloorTemplate; name: string; purpose: string; areas: Array<{ name: string; kind: OfficeRoomKind; color: string }> }[] = [
  { id: 'operations', name: 'Operações', purpose: 'Operação geral', areas: [{ name: 'Equipe', kind: 'bay', color: '#67c9c0' }, { name: 'Planejamento', kind: 'presentation', color: '#82aee2' }, { name: 'Reunião', kind: 'meeting', color: '#d2a579' }] },
  { id: 'content', name: 'Conteúdo', purpose: 'Conteúdo', areas: [{ name: 'Redação', kind: 'bay', color: '#d48dc1' }, { name: 'Revisão', kind: 'presentation', color: '#82aee2' }, { name: 'Brainstorm', kind: 'meeting', color: '#d2a579' }] },
  { id: 'campaigns', name: 'Campanhas', purpose: 'Campanhas', areas: [{ name: 'Planejamento', kind: 'presentation', color: '#82aee2' }, { name: 'Criativos', kind: 'bay', color: '#d48dc1' }, { name: 'Revisão', kind: 'meeting', color: '#d2a579' }] },
  { id: 'product', name: 'Produto', purpose: 'Produto', areas: [{ name: 'Desenvolvimento', kind: 'bay', color: '#67c9c0' }, { name: 'Testes', kind: 'presentation', color: '#82aee2' }, { name: 'Reunião', kind: 'meeting', color: '#d2a579' }] },
  { id: 'meeting', name: 'Reuniões', purpose: 'Reuniões', areas: [{ name: 'Sala principal', kind: 'meeting', color: '#d2a579' }, { name: 'Apresentação', kind: 'presentation', color: '#82aee2' }] },
  { id: 'arcade', name: 'Jogos · salão aberto', purpose: 'Diversão', areas: [{ name:'Salão de jogos', kind:'game', color:'#cc83d8' }] },
  { id:'gym',name:'Academia · cardio, musculação e boxe',purpose:'Treino',areas:[...gymAreas] },
  { id:'museum',name:'Museu do Hub',purpose:'Galeria de marcos, produtos e conquistas',areas:[{name:'Galeria de produtos',kind:'presentation',color:'#c9a76b'},{name:'Conquistas',kind:'lounge',color:'#8b725a'},{name:'Linha do tempo',kind:'private-office',color:'#798b91'}] },
  { id: 'commons', name: 'Refeitório · lojinha e cozinha', purpose: 'Lojinha, cozinha e mesas', areas: [...commonsAreas] },
  ...kitKeys.map(key=>({id:`club:${key}` as const,name:kits[key].name,purpose:kits[key].name,areas:[]})),
  ...campusKeys.map(id=>({id,name:campusNames[id],purpose:campusNames[id],areas:[]})),
  { id:'executive',name:'Diretoria',purpose:'Estratégia e reuniões',areas:[{name:'Gabinete do DaVinci',kind:'private-office',color:'#b48c59'},{name:'Conselho',kind:'meeting',color:'#8b6551'},{name:'Leitura',kind:'lounge',color:'#788b6a'}] },
  { id:'finance',name:'Financeiro',purpose:'Análise e gestão',areas:[{name:'Financeiro',kind:'bay',color:'#789c81'},{name:'Arquivo',kind:'private-office',color:'#b88954'},{name:'Controladoria',kind:'team-office',color:'#466f75'}] },
  { id:'development',name:'Desenvolvimento',purpose:'Tecnologia',areas:[{name:'Engenharia',kind:'bay',color:'#669fb1'},{name:'Infraestrutura',kind:'team-office',color:'#698298'},{name:'Laboratório',kind:'presentation',color:'#6994c6'}] },
  { id:'creative',name:'Criação',purpose:'Arte e produção',areas:[{name:'Design',kind:'bay',color:'#bd7395'},{name:'Estúdio',kind:'presentation',color:'#bb9266'},{name:'Café',kind:'lounge',color:'#bda974'}] },
  ...venueTemplates,
  { id: 'social', name: 'Copa e descanso', purpose: 'Descanso e convivência', areas: [{ name: 'Copa', kind: 'kitchen', color: '#e3b96f' }, { name: 'Sala de jogos', kind: 'game', color: '#a695dc' }, { name: 'Lounge', kind: 'lounge', color: '#c38fbd' }, { name: 'Área comum', kind: 'bay', color: '#67c9c0' }] },
];

export function createTemplateFloor(operationId: string, index: number, templateId: OfficeFloorTemplate, style: OfficeFloorStyle): OfficeFloor {
  if(templateId.startsWith('club:') && kitKeys.includes(templateId.slice(5)))return kitFloor(templateId.slice(5),operationId,crypto.randomUUID());
  if(templateId==='museum')return museumFloor(operationId,crypto.randomUUID());
  if(campusKeys.includes(templateId as CampusKey))return campusFloor(operationId,templateId as CampusKey,crypto.randomUUID());
  if(venueIds.includes(templateId as Venue))return lifeFloor(operationId,templateId as Venue,crypto.randomUUID());
  if(templateId==='gym')return gymFloor(operationId,crypto.randomUUID());
  if (templateId === 'commons') return commonsFloor(operationId,crypto.randomUUID());
  if (templateId === 'arcade') return gamesFloor(operationId,crypto.randomUUID());
  const template = floorTemplates.find(item => item.id === templateId) ?? floorTemplates[0];
  const colors: Record<OfficeFloorStyle, string> = { oak: '#d9ae72', walnut: '#76513e', stone: '#a6a6a0', carpet: '#8e8298', sage: '#95ad88' };
  const id = crypto.randomUUID();
  const plans: Record<string, Array<[number,number]>> = {
    operations:[[25,32],[70,31],[50,71]], content:[[22,33],[68,29],[45,72]],
    campaigns:[[30,31],[72,36],[38,72]], product:[[24,31],[72,33],[48,72]],
    meeting:[[50,29],[58,68]], social:[[25,31],[75,33],[35,71],[76,72]],
    executive:[[25,32],[70,30],[48,71]], development:[[70,32],[30,29],[62,72]],
    creative:[[35,31],[23,71],[72,69]], finance:[[49,31],[23,71],[75,70]],
  };
  const layout=plans[templateId]??plans.operations;
  const theme=({executive:'walnut',finance:'sage',development:'stone',creative:'oak'} as Record<string,OfficeFloorStyle>)[templateId];
  const areas: OfficeArea[] = template.areas.map((item, i) => ({
    id:crypto.randomUUID(),name:item.name,kind:item.kind,color:item.color,x:layout[i][0],y:layout[i][1],
    ...(theme && i===0 ? {decor:templateId==='creative'?'content':templateId}:{}),
  }));
  return {id,operationId,name:theme?template.name:`Andar ${index}`,purpose:template.purpose,floorStyle:theme??style,
    floorColor:colors[theme??style],areas,props:createDefaultFurnitureProps(id,areas)};
}
export const defaultEventSettings: OfficeEventSettings = {
  milestones: [
    { id: 'sales-50', name: '50 vendas no dia', metric: 'sales', target: 50, enabled: true },
    { id: 'profit-1000', name: 'R$ 1.000 de resultado financeiro hoje', metric: 'profit', target: 1000, enabled: true },
  ],
  season: { name: 'Natal', start: '12-20', end: '12-26', enabled: true },
  celebrationTheme: 'spark',
  celebrationDuration: 'midnight',
  triggeredMilestones: {},
};

export function normalizeOfficeEvents(settings?: OfficeEventSettings): OfficeEventSettings {
  if (!settings?.season || !Array.isArray(settings.milestones)) return defaultEventSettings;
  const activeMilestone = settings.celebration?.milestoneId
    ? settings.milestones.find(item => item.id === settings.celebration?.milestoneId)
    : settings.milestones.find(item => item.name === settings.celebration?.title);
  const celebration = settings.celebration && activeMilestone?.enabled ? settings.celebration : undefined;
  return { ...defaultEventSettings, ...settings, celebration: celebration ? { ...celebration, theme: celebration.theme ?? settings.celebrationTheme ?? 'spark' } : undefined, seasonPreviewUntil: settings.season.enabled ? settings.seasonPreviewUntil : undefined, triggeredMilestones: settings.triggeredMilestones ?? {} };
}

export const starterAgents: OfficeAgent[] = [
  { id: 'ops', name: 'Nina', role: 'Operações', task: 'Organizar as prioridades da semana', floorId: MAIN_FLOOR_ID, areaId: 'ops', color: '#45c5d8', look: 0, status: 'idle', update: 'Disponível para receber uma tarefa' },
  { id: 'finance', name: 'Caio', role: 'Financeiro', task: 'Preparar o fechamento semanal', floorId: MAIN_FLOOR_ID, areaId: 'finance', color: '#54bb82', look: 1, status: 'idle', update: 'Disponível para receber uma tarefa' },
  { id: 'content', name: 'Lia', role: 'Conteúdo', task: 'Revisar o calendário de conteúdo', floorId: MAIN_FLOOR_ID, areaId: 'content', color: '#cc83d8', look: 2, status: 'idle', update: 'Disponível para receber uma tarefa' },
  { id: 'development', name: 'Theo', role: 'Desenvolvimento', task: 'Revisar uma melhoria do Hub', floorId: MAIN_FLOOR_ID, areaId: 'development', color: '#d7a44c', look: 3, status: 'idle', update: 'Disponível para receber uma tarefa' },
  { id: 'meeting-host', name: 'Maya', role: 'Facilitadora', task: 'Preparar a próxima conversa do time', floorId: MAIN_FLOOR_ID, areaId: 'meeting-room', color: '#ec806e', look: 4, status: 'idle', update: 'Aguardando a equipe na sala de reunião' },
];

export type OfficeViewMode = 'floor' | 'all-floors' | 'rotate-floors';

export function makeRoomAgent(area: OfficeArea, floorId: string, role = 'Equipe da operação', operationName = area.name): OfficeAgent {
  const palette = ['#45c5d8', '#54bb82', '#cc83d8', '#d7a44c', '#ec806e', '#668ce0', '#e59db2', '#94b56c'];
  const kindLabel = roomKinds.find(item => item.id === area.kind)?.label ?? role;
  return { id: crypto.randomUUID(), name: ['Nina', 'Caio', 'Lia', 'Theo', 'Maya', 'Ravi', 'Bia', 'Noah'][Math.floor(Math.random() * 8)], role: kindLabel === 'Baia de trabalho' ? role : kindLabel, task: `Acompanhar a operação de ${operationName}`, floorId, areaId: area.id, color: palette[Math.floor(Math.random() * palette.length)], look: crypto.getRandomValues(new Uint32Array(1))[0], status: 'idle', update: 'Entrou na operação na simulação' };
}

export function ensureOperationAgents(operationList: OfficeOperation[], floors: OfficeFloor[], agents: OfficeAgent[]) {
  const occupiedFloors = new Set(agents.map(agent => agent.floorId));
  const extras = operationList.flatMap(operation => {
    const operationFloors = floors.filter(floor => floor.operationId === operation.id);
    const floor = operationFloors.find(item=>!item.areas.some(area=>area.openPlan));
    const area = floor?.areas[0];
    if (!area || operationFloors.some(item => occupiedFloors.has(item.id))) return [];
    return [makeRoomAgent(area, floor.id, 'Equipe da operação', operation.name)];
  });
  return [...agents, ...extras];
}

export function migrateLegacyOperations(rawFloors: OfficeFloor[], rawAgents: OfficeAgent[]) {
  const floors = rawFloors.map(floor => ({ ...floor, operationId: MAIN_OPERATION_ID, purpose: floor.purpose ?? 'Operação geral', floorStyle: floor.floorStyle ?? 'oak', floorColor: floor.floorColor ?? '#d9ae72', areas: [...floor.areas] }));
  const agents: OfficeAgent[] = rawAgents.map(agent => ({ ...agent, status: 'idle' as AgentStatus, walking: false, update: 'Disponível para receber uma tarefa' }));
  const operations = [...starterOperations];
  const generatedFloors: OfficeFloor[] = [];
  const linkedAreas = new Map<string, { kind: OfficeOperationKind; sourceId: string; area: OfficeArea; floorId: string }>();
  for (const floor of floors) for (const area of floor.areas) {
    const legacy = area as OfficeArea & { syncedKind?: 'product' | 'niche'; sourceId?: string };
    if (legacy.syncedKind && legacy.sourceId) linkedAreas.set(`${legacy.syncedKind}:${legacy.sourceId}`, { kind: legacy.syncedKind, sourceId: legacy.sourceId, area, floorId: floor.id });
  }
  for (const linked of linkedAreas.values()) {
    const operationId = `operation-${linked.kind}-${linked.sourceId}`;
    const operation: OfficeOperation = { id: operationId, name: linked.area.name, kind: linked.kind, sourceId: linked.sourceId };
    operations.push(operation);
    const floor = createOperationFloor(operationId, operation.name, 'Andar térreo', linked.kind === 'product' ? 'stone' : 'sage');
    floor.areas[0] = { ...floor.areas[0], id: linked.area.id, name: linked.area.name };
    floor.props = createDefaultFurnitureProps(floor.id, floor.areas);
    generatedFloors.push(floor);
    const existingAgents = agents.filter(agent => agent.floorId === linked.floorId && agent.areaId === linked.area.id);
    for (const agent of existingAgents) { agent.floorId = floor.id; agent.areaId = floor.areas[0].id; agent.task = `Acompanhar a operação de ${operation.name}`; agent.update = 'Transferido para sua operação'; }
    if (!existingAgents.length) agents.push(makeRoomAgent(floor.areas[0], floor.id, 'Equipe da operação', operation.name));
  }
  for (const floor of floors) {
    floor.areas = floor.areas.filter(area => !linkedAreas.has(`${(area as OfficeArea & { syncedKind?: string }).syncedKind}:${(area as OfficeArea & { sourceId?: string }).sourceId}`));
    if (!floor.areas.length) floor.areas = [{ ...starterAreas[0], id: crypto.randomUUID(), name: 'Área de trabalho' }];
  }
  const allFloors = [...floors, ...generatedFloors];
  return { operations, floors: allFloors, agents: ensureOperationAgents(operations, allFloors, agents) };
}

export const statusLabel: Record<AgentStatus, string> = { idle: 'Disponível', working: 'Trabalhando', review: 'Precisa da sua revisão', break: 'Em pausa', blocked: 'Bloqueado', offline: 'Desconectado' };
export const statusColor: Record<AgentStatus, string> = { idle: '#9ca3af', working: '#63c5da', review: '#f2bd64', break: '#b89de8', blocked: '#fa806c', offline: '#697586' };
export const officeActivityLabel: Record<OfficeActivity, string> = { pool: 'Sinuca', meal: 'Comendo', rest: 'Descansando' };
export interface OfficeMetrics { sales: number; income: number; generatedIncome: number; pendingSales: number; expenses: number; result: number; adSpend: number; completed: number; reviews: number }
export const currency = (value: number) => `R$ ${value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
export const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const activityStamp = (date = new Date()) => date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export function celebrationEnds(duration: CelebrationDuration | undefined, now = new Date()) {
  if (!duration || duration === 'midnight') return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return now.getTime() + Number(duration) * 60 * 60 * 1000;
}
export const propCatalog: { kind: OfficePropKind; name: string; src?: string }[] = [
  { kind: 'desk', name: 'Mesa de trabalho', src: `${furniture}/DESK/DESK_FRONT.png` },
  { kind: 'workstation', name: 'Estação de trabalho' },
  { kind: 'meeting-table', name: 'Mesa de reunião', src: `${furniture}/TABLE_FRONT/TABLE_FRONT.png` },
  { kind: 'sofa', name: 'Sofá', src: `${furniture}/SOFA/SOFA_FRONT.png` },
  { kind: 'plant', name: 'Planta', src: `${furniture}/LARGE_PLANT/LARGE_PLANT.png` },
  { kind: 'stairs', name: 'Escada' },
  { kind: 'elevator', name: 'Elevador acessível' },
  { kind: 'chair', name: 'Cadeira', src: `${furniture}/WOODEN_CHAIR/WOODEN_CHAIR_FRONT.png` },
  { kind: 'coffee-table', name: 'Mesa de centro', src: `${furniture}/COFFEE_TABLE/COFFEE_TABLE.png` },
  { kind: 'bookshelf', name: 'Estante', src: `${furniture}/BOOKSHELF/BOOKSHELF.png` },
  { kind: 'whiteboard', name: 'Quadro branco', src: `${furniture}/WHITEBOARD/WHITEBOARD.png` },
  ...amenityCatalog,
  { kind: 'arcade', name: 'Fliperama' },
  { kind: 'foosball', name: 'Pebolim' },
  { kind: 'air-hockey', name: 'Air hockey' },
  { kind: 'pool-table', name: 'Mesa de sinuca' },
  { kind: 'pouf', name: 'Pufe' },
  { kind: 'kitchen-counter', name: 'Bancada de cozinha' },
  { kind: 'fridge', name: 'Geladeira' },
];

export function migrateFloorFurniture(floor: OfficeFloor): OfficeFloor {
  const existing = Array.isArray(floor.props) ? [...floor.props] : [];
  const defaults = createDefaultFurnitureProps(floor.id, floor.areas);
  for (const prop of defaults) {
    if (existing.some(item => item.id === prop.id)) continue;
    const targetCount = defaults.filter(item => item.kind === prop.kind).length;
    const existingCount = existing.filter(item => item.kind === prop.kind).length;
    if (existingCount >= targetCount) continue;
    existing.push(prop);
  }
  return normalizeOfficeFloor({ ...floor, props: existing });
}

export function normalizeOfficeFloor(input: OfficeFloor): OfficeFloor {
  const floor=upgradeHeadquarters(input);
  return {
    ...floor,
    purpose: floor.purpose ?? 'Operação geral',
    operationId: floor.operationId ?? MAIN_OPERATION_ID,
    floorStyle: floor.floorStyle ?? 'oak',
    floorColor: floor.floorColor ?? '#d9ae72',
    // An explicit empty list means the operator removed the furniture.
    props: Array.isArray(floor.props) ? fitFurniture(floor.areas, floor.props) : createDefaultFurnitureProps(floor.id, floor.areas),
    areas: floor.areas.map(area => ({ ...area, kind: area.kind ?? 'bay' })),
  };
}

export function getFloorAgents(agents: OfficeAgent[], floorId?: string, meeting?: OfficeMeeting | null) {
  return agents.filter(agent =>
    (meeting?.participants.includes(agent.id) ? meeting.floorId : agent.floorId) === floorId,
  );
}

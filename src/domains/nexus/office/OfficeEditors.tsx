import {outdoorKey} from "./outside45";
import {isCommonsFloor,isAmenity,gymItem,isGym} from "./commonsFloor";
import {isAccess} from "./phaser/liftTraffic";
import { AppearanceEditor } from './AppearanceEditor';
import type {OfficeAppearance} from '../officeArt/wardrobe';
import {gameItems,isGamesFloor} from "./gamesFloor";
import { useState, type CSSProperties, type FormEvent } from 'react';
import { Copy, Layers, PartyPopper, Plus, Save, Trash2, Users, X } from 'lucide-react';
import { useOfficeDialog } from './useOfficeDialog';
import { currency, floorTemplates, operationKinds, propCatalog, roomKinds, starterAgents } from './officeModel';
import type { CelebrationDuration, CelebrationTheme, OfficeAgent, OfficeArea, OfficeEventSettings, OfficeFloor, OfficeFloorStyle, OfficeFloorTemplate, OfficeMetrics, OfficeMilestone, OfficeOperation, OfficeOperationKind, OfficeProp, OfficePropKind, OfficeRoomKind, OfficeWorkstationModel } from './officeModel';
import { HubSelect } from '@/shared/components/HubSelect';

export function MeetingEditor({ agents, onStart, onClose }: { agents: OfficeAgent[]; onStart: (agenda: string, participants: OfficeAgent[]) => void; onClose: () => void }) {
  const dialogRef = useOfficeDialog(onClose);
  const [selectedIds, setSelectedIds] = useState(() => new Set(agents.map(agent => agent.id)));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const agenda = String(form.get('agenda') ?? '').trim();
    const participants = agents.filter(agent => selectedIds.has(agent.id));
    if (agenda && participants.length) onStart(agenda, participants);
  }
  return <div ref={dialogRef} className="office-modal-backdrop" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="office-editor office-meeting-editor" role="dialog" aria-modal="true" aria-labelledby="office-meeting-title" onSubmit={submit}>
      <div className="office-editor-heading"><div><h2 id="office-meeting-title">Defina a pauta da reunião</h2></div><button type="button" onClick={onClose} aria-label="Fechar"><X size={19}/></button></div>
      <label>Pauta<textarea name="agenda" required maxLength={240} rows={3} placeholder="Ex.: revisar o calendário de conteúdo da semana"/></label>
      <div className="office-meeting-participants"><strong><Users size={15}/> Participantes</strong>{agents.map(agent => <label key={agent.id}><input type="checkbox" checked={selectedIds.has(agent.id)} onChange={event => setSelectedIds(current => { const next = new Set(current); if (event.target.checked) next.add(agent.id); else next.delete(agent.id); return next; })}/><span>{agent.name}<small>{agent.role}</small></span></label>)}</div>
      <p className="office-editor-note">A reunião é uma prévia enquanto os agentes reais não estiverem conectados. O resumo ficará marcado como demonstrativo.</p>
      <div className="office-editor-actions"><button type="button" className="office-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="office-primary" disabled={!selectedIds.size}><Users size={15}/> Iniciar reunião</button></div>
    </form>
  </div>;
}

export function AgentEditor({ agent, agents, floors, defaultFloorId, onSave, onClose }: { agent?: OfficeAgent; agents: OfficeAgent[]; floors: OfficeFloor[]; defaultFloorId: string; onSave: (agent: OfficeAgent) => void; onClose: () => void }) {
  const dialogRef = useOfficeDialog(onClose);
  const [randomLook] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0]);
  const outfitPalette = ['#45c5d8', '#54bb82', '#cc83d8', '#d7a44c', '#ec806e', '#668ce0', '#e59db2', '#94b56c'];
  const [randomColor] = useState(() => outfitPalette[Math.floor(Math.random() * outfitPalette.length)]);
  const [customizing,setCustomizing]=useState(false);
  const [name,setName]=useState(agent?.name ?? '');
  const [color,setColor]=useState(agent?.color ?? randomColor);
  const [appearance,setAppearance]=useState<OfficeAppearance>(agent?.appearance ?? {});
  const [floorId, setFloorId] = useState(agent?.floorId ?? defaultFloorId);
  const [areaId, setAreaId] = useState(agent?.areaId ?? floors.find(floor => floor.id === floorId)?.areas[0]?.id ?? '');
  const floor = floors.find(item => item.id === floorId) ?? floors[0];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({ ...(agent ?? starterAgents[0]), birthday: String(form.get('birthday') || '').slice(5), workStart: String(form.get('workStart')), workEnd: String(form.get('workEnd')), id: agent?.id ?? crypto.randomUUID(), name: String(form.get('name')).trim(), role: String(form.get('role')).trim(), task: String(form.get('task')).trim(), floorId, areaId: String(form.get('areaId')), color, appearance, look: agent?.look ?? randomLook, workstationModel: String(form.get('workstationModel') ?? 'desktop') as OfficeWorkstationModel, pace: String(form.get('pace') ?? 'normal') as OfficeAgent['pace'], personality: String(form.get('personality') ?? 'balanced') as OfficeAgent['personality'], status: agent?.status ?? 'idle', update: agent?.update ?? 'Disponível para receber uma tarefa' });
    onClose();
  }
  return <div ref={dialogRef} className="office-modal-backdrop office-agent-modal-backdrop" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="office-editor office-agent-modal" role="dialog" aria-modal="true" aria-labelledby="office-agent-title" onSubmit={submit}>
      <div className="office-editor-heading"><div><h2 id="office-agent-title">{agent ? 'Editar agente' : 'Adicionar agente'}</h2></div><button type="button" onClick={onClose} aria-label="Fechar"><X size={19}/></button></div>
      <div className="office-look-nav" role="group" aria-label="Dados do agente">
        <button type="button" aria-pressed={!customizing} onClick={()=>setCustomizing(false)}>Agente</button>
        <button type="button" aria-pressed={customizing} onClick={()=>setCustomizing(true)}>Aparência</button>
      </div>
      {customizing&&<AppearanceEditor seed={agent?.look??randomLook} name={name} color={color} changeColor={setColor} value={appearance} onChange={setAppearance} reset={()=>{setAppearance({});setColor(agent?.color??randomColor);}}/>}
      <div hidden={customizing} className="office-agent-profile" onInvalidCapture={()=>setCustomizing(false)}>
      <label>Nome<input name="name" value={name} onChange={event=>setName(event.target.value)} required maxLength={36} placeholder="Ex. Nina" /></label>
      <label>Especialidade<input name="role" defaultValue={agent?.role} required maxLength={48} placeholder="Ex. Pesquisa de mercado" /></label>
      <label>Tarefa de demonstração<input name="task" defaultValue={agent?.task} required maxLength={100} placeholder="O que este agente fará" /></label>
      <label>Andar<HubSelect value={floor?.id ?? ''} onChange={event => { const nextId = event.target.value; setFloorId(nextId); setAreaId(floors.find(item => item.id === nextId)?.areas[0]?.id ?? ''); }} required>{floors.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect></label>
      <div className="office-form-row"><label>Sala<HubSelect name="areaId" value={areaId} onChange={event => setAreaId(event.target.value)} required>{(floor?.areas ?? []).map(area => { const occupants = agents.filter(item => item.id !== agent?.id && item.floorId === floor.id && item.areaId === area.id).length; const fullPrivateRoom = area.kind === 'private-office' && occupants > 0; return <option key={area.id} value={area.id} disabled={fullPrivateRoom}>{area.name} · {roomKinds.find(kind => kind.id === area.kind)?.label ?? 'Baia'}{occupants ? ` · ${occupants} agente${occupants === 1 ? '' : 's'}` : ''}</option>; })}</HubSelect></label><label>Cor da roupa<input name="color" type="color" value={color} onChange={event=>setColor(event.target.value)} /></label></div>
      <div className="office-form-row"><label>Personalidade<HubSelect name="personality" defaultValue={agent?.personality ?? 'balanced'}><option value="balanced">Equilibrado</option><option value="social">Sociável</option><option value="calm">Tranquilo</option><option value="active">Ativo</option></HubSelect></label><label>Estação de trabalho<HubSelect name="workstationModel" defaultValue={agent?.workstationModel ?? 'desktop'}><option value="desktop">Computador de mesa</option><option value="laptop">Notebook</option><option value="dual-monitor">Dois monitores</option></HubSelect></label></div>
      <div className="office-form-row">
        <label>Início da rotina<input type="time" name="workStart" required defaultValue={agent?.workStart || '09:00'}/></label>
        <label>Fim da rotina<input type="time" name="workEnd" required defaultValue={agent?.workEnd || '18:00'}/></label>
      </div>
      <label>Aniversário do personagem (só o dia e o mês serão salvos)<input type="date" name="birthday" defaultValue={agent?.birthday?'2000-'+agent.birthday:''}/></label>
      <label>Ritmo das atividades<HubSelect name="pace" defaultValue={agent?.pace ?? 'normal'}>
        <option value="slow">Tranquilo · pausas mais longas</option>
        <option value="normal">Normal</option>
        <option value="fast">Dinâmico · mais variedade</option>
      </HubSelect></label>
      <p className="office-editor-note">Horário local do dispositivo · ajuste visual do Modo Vida. Tarefas reais sempre têm prioridade.</p>
      <p className="office-editor-note">Escritórios individuais aceitam um personagem; salas da equipe podem ser compartilhadas. Esta configuração fica salva e poderá acompanhar os agentes reais depois.</p>
      </div>
      <div className="office-editor-actions"><button type="button" className="office-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="office-primary"><Save size={16}/> Salvar agente</button></div>
    </form>
  </div>;
}

export function SpaceEditor({ operations, activeOperationId, floors, selectedFloorId, onSelectOperation, onAddOperation, onRenameOperation, onDeleteOperation, onSelectFloor, onAddFloor, onRenameFloor, onDeleteFloor, onUpdateFloor, onAddArea, onUpdateArea, onDeleteArea, onAddProp, onUpdateProp, onDeleteProp, onDuplicateProp, onClose }: {
  operations: OfficeOperation[];
  activeOperationId: string;
  floors: OfficeFloor[];
  selectedFloorId: string;
  onSelectOperation: (id: string) => void;
  onAddOperation: (name: string, kind: OfficeOperationKind) => void;
  onRenameOperation: (id: string, name: string) => void;
  onDeleteOperation: (id: string) => void;
  onSelectFloor: (id: string) => void;
  onAddFloor: (template: OfficeFloorTemplate) => void;
  onRenameFloor: (id: string, name: string) => void;
  onDeleteFloor: (id: string) => void;
  onUpdateFloor: (id: string, values: Partial<OfficeFloor>) => void;
  onAddArea: (floorId: string, name: string, kind: OfficeRoomKind) => void;
  onUpdateArea: (floorId: string, areaId: string, values: Partial<OfficeArea>) => void;
  onDeleteArea: (floorId: string, areaId: string) => void;
  onAddProp: (floorId: string, kind: OfficePropKind) => void;
  onUpdateProp: (floorId: string, propId: string, values: Partial<OfficeProp>) => void;
  onDeleteProp: (floorId: string, propId: string) => void;
  onDuplicateProp: (floorId: string, prop: OfficeProp) => void;
  onClose: () => void;
}) {
  const dialogRef = useOfficeDialog(onClose);
  const operation = operations.find(item => item.id === activeOperationId) ?? operations[0];
  const operationFloors = floors.filter(item => item.operationId === operation?.id);
  const floor = operationFloors.find(item => item.id === selectedFloorId) ?? operationFloors[0];
  const [areaName, setAreaName] = useState('');
  const [newRoomKind, setNewRoomKind] = useState<OfficeRoomKind>('bay');
  const [operationName, setOperationName] = useState('');
  const [operationKind, setOperationKind] = useState<OfficeOperationKind>('blog');
  const [floorTemplate, setFloorTemplate] = useState<OfficeFloorTemplate>('operations');
  function addArea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!floor || !areaName.trim()) return;
    onAddArea(floor.id, areaName.trim(), newRoomKind);
    setAreaName('');
  }
  return <div ref={dialogRef} className="office-modal-backdrop" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="office-space-editor" role="dialog" aria-modal="true" aria-labelledby="office-space-title">
      <div className="office-editor-heading"><div><h2 id="office-space-title">Operações e andares</h2></div><button type="button" onClick={onClose} aria-label="Fechar"><X size={19}/></button></div>
      <div className="office-operation-tabs">{operations.map(item => <button type="button" key={item.id} className={item.id === operation?.id ? 'is-active' : ''} onClick={() => onSelectOperation(item.id)}><Layers size={14}/>{item.name}<small>{operationKinds.find(kind => kind.id === item.kind)?.label}</small></button>)}</div>
      <form className="office-add-operation-form" onSubmit={event => { event.preventDefault(); if (!operationName.trim()) return; onAddOperation(operationName.trim(), operationKind); setOperationName(''); }}><input value={operationName} onChange={event => setOperationName(event.target.value)} maxLength={36} placeholder="Nome da nova operação" aria-label="Nome da nova operação" required/><HubSelect value={operationKind} onChange={event => setOperationKind(event.target.value as OfficeOperationKind)} aria-label="Tipo de operação">{operationKinds.map(kind => <option key={kind.id} value={kind.id}>{kind.label}</option>)}</HubSelect><button type="submit" className="office-secondary"><Plus size={14}/> Nova operação</button></form>
      <div className="office-floor-tabs">{operationFloors.map(item => <button type="button" key={item.id} className={item.id === floor?.id ? 'is-active' : ''} onClick={() => onSelectFloor(item.id)}><Layers size={14}/>{item.name}</button>)}<label className="office-template-select">Modelo<HubSelect value={floorTemplate} onChange={event => setFloorTemplate(event.target.value as OfficeFloorTemplate)}>{floorTemplates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</HubSelect></label><button type="button" className="office-add-floor" onClick={() => onAddFloor(floorTemplate)}><Plus size={15}/> Novo andar</button></div>
      {floor && <div className="office-space-content">
        <div className="office-operation-name-row"><label className="office-space-name">Nome da operação<input value={operation?.name ?? ''} onChange={event => operation && onRenameOperation(operation.id, event.target.value)} maxLength={36} /></label><button type="button" className="office-delete-space" disabled={operations.length <= 1} onClick={() => operation && onDeleteOperation(operation.id)}><Trash2 size={14}/> Excluir operação</button></div>
        <div className="office-floor-identity"><label className="office-space-name">Nome do andar<input value={floor.name} onChange={event => onRenameFloor(floor.id, event.target.value)} maxLength={40} /></label><label className="office-space-name">Função deste andar<input value={floor.purpose ?? ''} onChange={event => onUpdateFloor(floor.id, { purpose: event.target.value })} maxLength={40} placeholder="Ex.: Conteúdo, Campanhas, Suporte" /></label></div>
        {!outdoorKey(floor.areas)&&<div className="office-floor-style-row"><label>Textura do piso<HubSelect value={floor.floorStyle} onChange={event => onUpdateFloor(floor.id, { floorStyle: event.target.value as OfficeFloorStyle })}><option value="oak">Carvalho claro</option><option value="walnut">Madeira escura</option><option value="stone">Pedra</option><option value="carpet">Carpete</option><option value="sage">Madeira verde</option></HubSelect></label><label>Tom base<input type="color" value={floor.floorColor} onChange={event => onUpdateFloor(floor.id, { floorColor: event.target.value })}/></label></div>}
        <div className="office-space-list-heading"><div><h3>Áreas deste andar</h3><p>Esta operação pode ter vários andares; cada andar tem suas próprias áreas e móveis.</p></div><button type="button" className="office-delete-space" disabled={operationFloors.length <= 1} onClick={() => onDeleteFloor(floor.id)}><Trash2 size={14}/> Excluir andar</button></div>
        {outdoorKey(floor.areas)?<p>Área ao ar livre · use o portão ou Destinos para visitar outros locais.</p>:isCommonsFloor(floor.areas)?<p>{isGym(floor.areas)?"Academia · cardio, musculação e boxe.":"Refeitório · lojinha, cozinha e mesas compartilhadas."}</p>:isGamesFloor(floor.areas)?<p>Salão aberto · mova os jogos e os assentos livremente, sem divisórias.</p>:<>
        <div className="office-area-editor-list">{floor.areas.map((area, index) => <div className="office-area-editor-row" key={area.id}>
          <span className="office-area-number" style={{ '--area-accent': area.color } as CSSProperties}>{String(index + 1).padStart(2, '0')}</span>
          <label className="office-area-name">Nome<input value={area.name} onChange={event => onUpdateArea(floor.id, area.id, { name: event.target.value })} maxLength={32}/></label>
          <label className="office-room-kind">Tipo<HubSelect value={area.kind ?? 'bay'} onChange={event => onUpdateArea(floor.id, area.id, { kind: event.target.value as OfficeRoomKind })}>{roomKinds.map(kind => <option key={kind.id} value={kind.id}>{kind.label}</option>)}</HubSelect></label>
          <label className="office-area-coordinate">X<input type="number" min={12} max={88} value={area.x} onChange={event => onUpdateArea(floor.id, area.id, { x: Math.max(12, Math.min(88, Number(event.target.value))) })}/></label>
          <label className="office-area-coordinate">Y<input type="number" min={25} max={72.1} step="any" value={area.y} onChange={event => onUpdateArea(floor.id, area.id, { y: Math.max(25, Math.min(72.1, Number(event.target.value))) })}/></label>
          <label className="office-area-color" title="Cor da área"><input aria-label={`Cor da área ${area.name}`} type="color" value={area.color} onChange={event => onUpdateArea(floor.id, area.id, { color: event.target.value })}/></label>
          <button type="button" className="office-icon-button office-remove-area" disabled={floor.areas.length <= 1} onClick={() => onDeleteArea(floor.id, area.id)} aria-label={`Excluir área ${area.name}`}><Trash2 size={15}/></button>
        </div>)}</div>
        <form className="office-add-area-form" onSubmit={addArea}><input value={areaName} onChange={event => setAreaName(event.target.value)} maxLength={32} required aria-label="Nome da nova sala" placeholder="Nome da nova sala"/><HubSelect value={newRoomKind} onChange={event => setNewRoomKind(event.target.value as OfficeRoomKind)} aria-label="Tipo da nova sala">{roomKinds.map(kind => <option key={kind.id} value={kind.id}>{kind.label}</option>)}</HubSelect><button type="submit" className="office-primary"><Plus size={15}/> Criar sala</button></form>
        </>}
        <div className="office-space-list-heading"><div><h3>Móveis</h3><p>{outdoorKey(floor.areas)?"Mantenha o caminho do portão livre.":"O elevador fica reservado no corredor. Mova os móveis sem bloquear as passagens."}</p></div></div>
        <div className="office-prop-editor-list">{(floor.props ?? []).filter(prop => !prop.hidden && !isAccess(prop)).map(prop => <div key={prop.id} className="office-prop-editor-row"><strong>{prop.name}</strong><label>X<input type="number" min={4} max={96} value={prop.x} onChange={event => onUpdateProp(floor.id, prop.id, { x: Math.max(4, Math.min(96, Number(event.target.value))) })}/></label><label>Y<input type="number" min={18} max={92} value={prop.y} onChange={event => onUpdateProp(floor.id, prop.id, { y: Math.max(18, Math.min(92, Number(event.target.value))) })}/></label>{!isAmenity(prop.kind)&&<label>Tamanho<input type="number" min={36} max={180} value={prop.size} onChange={event => onUpdateProp(floor.id, prop.id, { size: Math.max(36, Math.min(180, Number(event.target.value))) })}/></label>}<button type="button" className="office-icon-button" onClick={() => onDuplicateProp(floor.id, prop)} aria-label={`Duplicar ${prop.name}`}><Copy size={14}/></button><button type="button" className="office-icon-button office-remove-area" onClick={() => onDeleteProp(floor.id, prop.id)} aria-label={`Excluir ${prop.name}`}><Trash2 size={15}/></button></div>)}</div>
        <div className="office-prop-add-list">{propCatalog.filter(item=>item.kind!=="stairs" && item.kind!=="elevator" && (isCommonsFloor(floor.areas)?isAmenity(item.kind) && gymItem(item.kind)===isGym(floor.areas):!isAmenity(item.kind) && (!isGamesFloor(floor.areas)||gameItems.includes(item.kind)))).map(item => <button type="button" key={item.kind} onClick={() => onAddProp(floor.id, item.kind)}><Plus size={13}/>{item.name}</button>)}</div>
        <p className="office-editor-note">As mudanças ficam salvas neste navegador. Agentes já vinculados a uma área são movidos automaticamente quando ela é removida.</p>
      </div>}
    </section>
  </div>;
}

export function EventSettingsEditor({ settings, metrics, onUpdate, onPreview, onPreviewSeason, onClose }: { settings: OfficeEventSettings; metrics: OfficeMetrics; onUpdate: (settings: OfficeEventSettings) => void; onPreview: (milestone: OfficeMilestone) => void; onPreviewSeason: () => void; onClose: () => void }) {
  const dialogRef = useOfficeDialog(onClose);
  const setMilestone = (id: string, values: Partial<OfficeMilestone>) => onUpdate({ ...settings, milestones: settings.milestones.map(item => item.id === id ? { ...item, ...values } : item) });
  const addMilestone = () => onUpdate({ ...settings, milestones: [...settings.milestones, { id: crypto.randomUUID(), name: 'Nova meta', metric: 'sales', target: 100, enabled: true }] });
  const removeMilestone = (id: string) => onUpdate({ ...settings, milestones: settings.milestones.filter(item => item.id !== id) });
  return <div ref={dialogRef} className="office-modal-backdrop" data-dock-suppress="true" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className="office-space-editor office-event-editor" role="dialog" aria-modal="true" aria-labelledby="office-event-title">
    <div className="office-editor-heading"><div><h2 id="office-event-title">Deixe o escritório comemorar</h2></div><button type="button" onClick={onClose} aria-label="Fechar"><X size={19}/></button></div>
    <p className="office-editor-note">Vendas, faturamento e pendências vêm das transações reais do checkout/ADMS. A movimentação e as tarefas atuais são uma prévia temporária; quando os agentes forem conectados, os eventos reais assumirão o lugar dela.</p>
    <div className="office-event-section"><div className="office-space-list-heading"><div><h3>Indicadores reais de hoje</h3><p>Os monitores dos andares acompanham o feed financeiro do checkout/ADMS em tempo real.</p></div></div><div className="office-daily-metrics"><span>Vendas pagas<strong>{metrics.sales}</strong></span><span>Faturamento pago<strong>{currency(metrics.income)}</strong></span><span>Despesas pagas<strong>{currency(metrics.expenses)}</strong></span><span>Resultado<strong>{currency(metrics.result)}</strong></span><span>Investimento em anúncios<strong>{currency(metrics.adSpend)}</strong></span><span>Cobranças pendentes<strong>{metrics.pendingSales}</strong></span><span>Receita gerada<strong>{currency(metrics.generatedIncome)}</strong></span></div></div>
    <div className="office-event-section"><div className="office-space-list-heading"><div><h3>Metas da operação</h3><p>Uma meta alcançada ativa a comemoração pela duração escolhida.</p></div></div>
      {settings.milestones.map(item => <div className="office-milestone-row" key={item.id}><input aria-label="Nome da meta" value={item.name} onChange={event => setMilestone(item.id, { name: event.target.value })}/><HubSelect aria-label="Indicador" value={item.metric} onChange={event => setMilestone(item.id, { metric: event.target.value as OfficeMilestone['metric'] })}><option value="sales">Vendas pagas hoje</option><option value="profit">Resultado financeiro</option></HubSelect><input aria-label="Meta" type="number" min="1" value={item.target} onChange={event => setMilestone(item.id, { target: Math.max(1, Number(event.target.value)) })}/><label className="office-switch"><input type="checkbox" checked={item.enabled} onChange={event => setMilestone(item.id, { enabled: event.target.checked })}/><span>Ativa</span></label><button type="button" className="office-secondary office-preview-celebration" onClick={() => onPreview(item)} disabled={!item.enabled}><PartyPopper size={14}/> Testar</button><button type="button" className="office-icon-button office-remove-area" onClick={() => removeMilestone(item.id)} aria-label={`Excluir meta ${item.name}`}><Trash2 size={14}/></button></div>)}
      <button type="button" className="office-add-milestone" onClick={addMilestone}><Plus size={14}/> Nova meta</button>
      <div className="office-celebration-options"><label>Visual<HubSelect value={settings.celebrationTheme ?? 'spark'} onChange={event => onUpdate({ ...settings, celebrationTheme: event.target.value as CelebrationTheme })}><option value="spark">Brilho festivo</option><option value="gold">Dourado</option><option value="confetti">Confetes</option></HubSelect></label><label>Duração<HubSelect value={settings.celebrationDuration ?? 'midnight'} onChange={event => onUpdate({ ...settings, celebrationDuration: event.target.value as CelebrationDuration })}><option value="midnight">Até meia-noite</option><option value="2">2 horas</option><option value="6">6 horas</option><option value="12">12 horas</option><option value="24">24 horas</option></HubSelect></label></div>
    </div>
    <div className="office-event-section"><div className="office-space-list-heading"><div><h3>Temas sazonais</h3><p>O tema da meta tem prioridade; depois o sazonal volta até a data final.</p></div></div>
      <div className="office-season-row"><label>Ocasião<input value={settings.season.name} maxLength={32} onChange={event => onUpdate({ ...settings, season: { ...settings.season, name: event.target.value } })} placeholder="Ex.: Festa Junina"/></label><label>Começa<input type="date" value={`2026-${settings.season.start}`} onChange={event => onUpdate({ ...settings, season: { ...settings.season, start: event.target.value.slice(5) } })}/></label><label>Termina<input type="date" value={`2026-${settings.season.end}`} onChange={event => onUpdate({ ...settings, season: { ...settings.season, end: event.target.value.slice(5) } })}/></label><label className="office-switch"><input type="checkbox" checked={settings.season.enabled} onChange={event => onUpdate({ ...settings, season: { ...settings.season, enabled: event.target.checked } })}/><span>Ativo</span></label></div>
      <div className="office-season-actions"><p className="office-editor-note">O calendário se repete anualmente. Você também pode ligar e testar a decoração agora; ao desativar, ela some imediatamente.</p><button type="button" className="office-secondary office-season-preview" onClick={onPreviewSeason}><PartyPopper size={14}/> Ver tema agora</button></div>
    </div><div className="office-editor-actions"><button type="button" className="office-primary" onClick={onClose}><Save size={15}/> Concluir</button></div>
  </section></div>;
}

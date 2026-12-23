import { allowsTool, pilotDetails, pilotFor, pilotLevels } from '@/shared/operations/pilot';
import { useState, type FormEvent } from 'react';
import { Bot, Import, MessageCircle, Plus, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { openAgentConversation } from '@chat';
import { Button } from '@shared/design-system';
import { agentInputSchema, toolNames, type Agent, type AgentInput, type Overview, type ToolName } from '@/shared/operations/contracts';
import { toolLabels } from '../operationsMeta';
import type { OperationsController } from '../useOperationsCenter';
import { Empty, Field } from './OperationsElements';
import AgentJournal, { joinContext, splitContext } from './AgentJournal';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { HubSelect } from '@/shared/components/HubSelect';

const emptyAgent = (): AgentInput => ({id:crypto.randomUUID(),name:'',role:'',instructions:'',enabled:false,provider:'opencode-go',model:'',tools:[],pilot:{...pilotFor({}),level:0},officeAgentId:'',floorId:'',areaId:''});
function publicAgent(agent:Agent):AgentInput {return {id:agent.id,name:agent.name,role:agent.role,instructions:agent.instructions,enabled:agent.enabled,provider:agent.provider,model:agent.model,tools:agent.tools,pilot:pilotFor(agent),officeAgentId:agent.officeAgentId || '',floorId:agent.floorId || '',areaId:agent.areaId || ''};}

export default function AgentsPanel({data,controller,orgId,uid,initialId}: {initialId?:string;data:Overview;controller:OperationsController;orgId:string;uid:string}) {
  const [selected,setSelected] = useState(data.agents.find(a=>a.id===initialId)?.id||data.agents[0]?.id || '');
  const [newAgent,setNewAgent] = useState(emptyAgent);
  const agent = data.agents.find(item => item.id === selected);
  const navigate = useNavigate();
  const [opening,setOpening] = useState(false);
  const [chatError,setChatError] = useState('');
  async function openChat(value:Agent) {
    if (opening) return;setOpening(true);setChatError('');
    try {const chatId=await openAgentConversation(orgId,uid,{id:value.id,name:value.name,role:value.role});navigate(`/chat?chatId=${encodeURIComponent(chatId)}&agentId=${encodeURIComponent(value.id)}`);}
    catch {setChatError('Não foi possível abrir a conversa. Tente novamente.');}
    finally {setOpening(false);}
  }
  return <>
    <div className="ops-section-heading"><div><h2>Agentes e responsabilidades</h2><p>Uma identidade para o chat, o Office e as execuções reais.</p></div>
      <div className="ops-actions"><Button type="button" variant="secondary" size="sm" className="gap-2" disabled={Boolean(controller.busy) || !data.officeAgents?.length} onClick={() => void controller.mutate('import-office-agents')}><Import size={16}/> Importar do Office</Button>
        <Button type="button" size="sm" className="gap-2" onClick={() => {setSelected('');setNewAgent(emptyAgent());}}><Plus size={16}/> Novo agente</Button></div>
    </div>
    {chatError && <p role="alert" className="ops-error">{chatError}</p>}
    <div className="ops-split">
      <div className="ops-record-list" aria-label="Agentes cadastrados">
        {data.agents.length ? data.agents.map(item => <button key={item.id} className="ops-record" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}><Bot size={20} aria-hidden="true"/><span><strong>{item.name}</strong><small>{item.role}</small><small>{item.enabled ? 'Habilitado' : 'Desativado'} · {item.provider === 'opencode-go' ? 'OpenCode Go' : 'Auxiliar'}</small></span></button>)
          : <Empty title="Seu primeiro agente">Importe os personagens do Office ou cadastre o DaVinci para definir como ele trabalhará.</Empty>}
      </div>
      <div className="ops-detail">
        <AgentEditor key={JSON.stringify([orgId,uid,agent?.id || newAgent.id])} initial={agent ? publicAgent(agent) : newAgent} data={data} controller={controller} onSaved={setSelected}/>
        {agent && <div className="ops-actions ops-divider"><Button type="button" variant="secondary" disabled={opening} onClick={() => void openChat(agent)} className="gap-2"><MessageCircle size={16}/> Conversar com {agent.name}</Button><p className="ops-note">Respostas automáticas dependem da conexão ao Hermes.</p></div>}
      </div>
    </div>
  </>;
}

function AgentEditor({initial,data,controller,onSaved}: {initial:AgentInput;data:Overview;controller:OperationsController;onSaved:(id:string)=>void}) {
  const [draft,setDraft] = useState(() => ({ ...initial, instructions: splitContext(initial.instructions).instructions }));
  const [memory,setMemory] = useState(() => splitContext(initial.instructions).memory);
  const masked = useHubPrivacy();
  const pilot = pilotFor(draft);
  const instructions = joinContext(draft.instructions, memory);
  const [validation,setValidation] = useState('');
  function change<K extends keyof AgentInput>(key:K,value:AgentInput[K]) {setDraft(current => ({...current,[key]:value}));}
  function toggleTool(value:ToolName,checked:boolean) {change('tools',checked ? [...draft.tools,value] : draft.tools.filter(item => item !== value));}
  async function submit(event:FormEvent) {
    event.preventDefault();setValidation('');
    if (masked) return;
    if (instructions.length > 12000) { setValidation('Instruções e memória devem caber em 12.000 caracteres.'); return; }
    const parsed=agentInputSchema.safeParse({...draft, instructions});
    if (!parsed.success) {setValidation(parsed.error.issues[0]?.message || 'Confira os dados do agente.');return;}
    if (await controller.mutate('save-agent',{agent:parsed.data})) onSaved(parsed.data.id);
  }
  return <form className="ops-form" onSubmit={submit}>
    <div className="ops-form-columns"><Field label="Nome do agente"><input aria-label="Nome do agente" required maxLength={80} value={draft.name} onChange={event => change('name',event.target.value)} placeholder="DaVinci"/></Field>
      <Field label="Função"><input aria-label="Função" required maxLength={120} value={draft.role} onChange={event => change('role',event.target.value)} placeholder="Coordenação da operação"/></Field></div>
    <Field label="Personagem do Office" hint="Associe ao personagem existente para manter a mesma representação visual."><HubSelect aria-label="Personagem do Office" value={draft.officeAgentId || ''} onChange={event => {
      const match=data.officeAgents?.find(item => item.id === event.target.value);change('officeAgentId',event.target.value);if(match){setDraft(current=>({...current,officeAgentId:match.id,floorId:match.floorId || '',areaId:match.areaId || ''}));}
    }}><option value="">Sem vínculo com um personagem</option>{data.officeAgents?.map(item => <option value={item.id} key={item.id}>{item.name} · {item.role}</option>)}</HubSelect></Field>
    {!masked && <Field label="Instruções do agente"><textarea aria-label="Instruções do agente" rows={5} maxLength={12000} value={draft.instructions} onChange={event => change('instructions',event.target.value)} placeholder="Responsabilidades, contexto da empresa e como você espera que o agente trabalhe."/></Field>}
    <AgentJournal data={data} agentId={initial.id} memory={memory} onChange={setMemory}/>
    {!masked && <p className="ops-note">Instruções e memória · {instructions.length.toLocaleString('pt-BR')} / 12.000 caracteres</p>}
    <div className="ops-form-columns"><Field label="Provedor de modelos"><HubSelect aria-label="Provedor de modelos" value={draft.provider} onChange={event => change('provider',event.target.value as AgentInput['provider'])}><option value="opencode-go">OpenCode Go · programação</option><option value="auxiliary">Provedor auxiliar · atividades gerais</option></HubSelect></Field>
      <Field label="Modelo do agente" hint="Defina o modelo para o agente iniciar tarefas."><input aria-label="Modelo do agente" maxLength={120} value={draft.model} onChange={event => change('model',event.target.value)}/></Field></div>
    <fieldset className="ops-tool-permissions">
      <legend>Piloto automático</legend>
      <Field label="Autonomia"><HubSelect aria-label="Autonomia" value={pilot.level}
        onChange={event=>change('pilot',{...pilot,level:Number(event.target.value)})}>
        {pilotLevels.map((label,index)=><option key={label} value={index}>{index} · {label}</option>)}
      </HubSelect></Field>
      <p className="ops-note">{pilotDetails[pilot.level]}</p>
      <div className="ops-form-columns ops-form-thirds">
        <Field label="Início"><input type="time" aria-label="Início do turno" required value={pilot.start} onChange={event=>change('pilot',{...pilot,start:event.target.value})}/></Field>
        <Field label="Fim"><input type="time" aria-label="Fim do turno" required value={pilot.end} onChange={event=>change('pilot',{...pilot,end:event.target.value})}/></Field>
        {!masked && <Field label="Reserva por tarefa (US$)"><input type="number" min="0" step="0.01" required aria-label="Reserva do agente (US$)" key={initial.id}
          defaultValue={pilot.taskLimitCents/100} onChange={event=>change('pilot',{...pilot,taskLimitCents:Math.round(event.target.valueAsNumber*100)})}/></Field>}
      </div>
      {!masked && <Field label="Limite mensal do agente (US$)" hint="Em branco, segue o orçamento da organização. Zero impede novas reservas.">
        <input type="number" min="0" step="0.01" aria-label="Limite mensal do agente (US$)" placeholder="Usar limite da organização"
          defaultValue={pilot.monthlyLimitCents === undefined ? '' : pilot.monthlyLimitCents / 100}
          onChange={event=>change('pilot',{...pilot,monthlyLimitCents:event.target.value === '' ? undefined : Math.round(event.target.valueAsNumber*100)})}/>
      </Field>}
      <p className="ops-note">Horário de Brasília. Horários iguais liberam o dia inteiro. Vale a menor reserva entre agente e organização. Zero bloqueia novas tarefas.</p>
    </fieldset>
    <fieldset className="ops-tool-permissions"><legend>Ferramentas permitidas</legend><p className="ops-note">Defina as ações que este agente poderá solicitar nos módulos.</p>
      <div>{toolNames.map(tool => <label key={tool} className="ops-check"><input type="checkbox" disabled={!allowsTool(pilot.level,tool)} checked={allowsTool(pilot.level,tool)&&draft.tools.includes(tool)} onChange={event => toggleTool(tool,event.target.checked)}/><span>{toolLabels[tool]}</span></label>)}</div>
    </fieldset>
    {pilot.level>=3 && draft.tools.length>0 && <fieldset className="ops-tool-permissions">
      <legend>Exigir autorização prévia</legend>
      <p className="ops-note">Se uma ferramenta marcada estiver liberada, cada pedido precisa da sua autorização antes de iniciar. A autorização vale para a tentativa inteira.</p>
      <div>{draft.tools.filter(tool=>allowsTool(pilot.level,tool)).map(tool=><label className="ops-check" key={tool}>
        <input type="checkbox" checked={pilot.reviewTools.includes(tool)} onChange={event=>change('pilot',{...pilot,reviewTools:event.target.checked?[...pilot.reviewTools,tool]:pilot.reviewTools.filter(t=>t!==tool)})}/>
        <span>{toolLabels[tool]}</span>
      </label>)}</div>
    </fieldset>}
    <label className="ops-check"><input type="checkbox" checked={draft.enabled} onChange={event => change('enabled',event.target.checked)}/><span>Habilitar este agente para receber tarefas</span></label>
    <p className="ops-note">Identificador: <code>{draft.id}</code></p>
    {validation && <p className="ops-error" role="alert">{validation}</p>}
    <Button type="submit" disabled={masked || Boolean(controller.busy)} className="gap-2"><Save size={16}/> Salvar agente</Button>
  </form>;
}

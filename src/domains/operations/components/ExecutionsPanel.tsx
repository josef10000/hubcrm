import {MediaProposal} from '../review16/MediaProposal';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { routes } from '../modelAccounting';
import { simulateRequest } from '../requestSimulation';
import { RequestSimulation } from './RequestSimulation';
import { pilotGate, allowsTool, pilotFor } from '@/shared/operations/pilot';
import { toolLabels } from '../operationsMeta';
import {useProductContext} from '@/shared/context26'
import { useEffect, useState, type FormEvent } from 'react';
import { Check, ChevronRight, Copy, ExternalLink, Plus, RotateCcw, Send, Square, X } from 'lucide-react';
import { Button } from '@shared/design-system';
import { useSearchParams } from 'react-router-dom';
import { executionInputSchema, type Execution, type ExecutionInput, type Overview } from '@/shared/operations/contracts';
import { formatDate, formatMoney } from '../operationsMeta';
import type { OperationsController } from '../useOperationsCenter';
import { Empty, Field, Status } from './OperationsElements';
import { HubSelect } from '@/shared/components/HubSelect';

export default function ExecutionsPanel({data,controller,requestSignal=0,selectedExecutionId}: {data:Overview;controller:OperationsController;requestSignal?:number;selectedExecutionId?:string}) {
  const [selected,setSelected] = useState(selectedExecutionId || data.executions[0]?.id || '');
  const [searchParams,setSearchParams]=useSearchParams();
  const [filter,setFilter] = useState('all');
  const [showForm,setShowForm] = useState(requestSignal > 0);
  useEffect(() => {if(requestSignal) setShowForm(true);},[requestSignal]);
  useEffect(()=>{if(selectedExecutionId)setSelected(selectedExecutionId);},[selectedExecutionId]);
  function selectExecution(id:string) {setSelected(id);const params=new URLSearchParams(searchParams);params.set('executionId',id);setSearchParams(params,{replace:true});}
  const execution = data.executions.find(item => item.id === selected);
  const gateFor = (item: Execution) => {
    const agent = data.agents.find(entry=>entry.id===item.agentId);
    return agent && ['queued','awaiting_connection'].includes(item.status) ? pilotGate(agent,item,Date.now()) : undefined;
  };
  const filtered = data.executions.filter(item => filter === 'all' || item.status === filter || (filter==='approval' && gateFor(item)==='approval'));
  return <>
    <div className="ops-section-heading"><div><h2>Execuções</h2><p>Acompanhe o caminho do pedido até a entrega nos módulos.</p></div>
      <Button type="button" className="gap-2" size="sm" onClick={() => setShowForm(value => !value)}><Plus size={16}/> Novo pedido</Button>
    </div>
    {showForm && <RequestForm data={data} controller={controller} onClose={() => setShowForm(false)} onSaved={id => {setShowForm(false);if(id)selectExecution(id);}}/>}
    <div className="ops-list-toolbar"><label>Mostrar<HubSelect aria-label="Filtrar execuções" value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Todas as execuções</option><option value="approval">Autorização prévia</option><option value="awaiting_connection">Aguardando conexão</option><option value="queued">Na fila</option><option value="running">Em execução</option><option value="awaiting_review">Aguardando revisão</option><option value="completed">Concluídas</option><option value="failed">Falhas</option><option value="cancelled">Canceladas</option></HubSelect></label><span>{filtered.length} registro{filtered.length === 1 ? '' : 's'}</span></div>
    {filtered.length ? <div className="ops-split ops-executions-split">
      <div className="ops-record-list" aria-label="Execuções registradas">{filtered.map(item => <button key={item.id} className="ops-record" aria-pressed={item.id === selected} onClick={() => selectExecution(item.id)}><span><strong>{item.title}</strong>{gateFor(item)==='approval'?<small>Aguardando sua autorização</small>:<Status value={item.status}/>}{item.parentExecutionId&&<small>Pedido delegado</small>}<small>{formatDate(item.createdAtMs)}</small></span><ChevronRight size={16} aria-hidden="true"/></button>)}</div>
      <div className="ops-detail">{execution ? <ExecutionDetails execution={execution} data={data} controller={controller} onSelect={selectExecution}/> : <Empty title={selected?'Execução não encontrada na listagem atual':'Escolha uma execução'}>Os detalhes, resultados e ações aparecem aqui. Atualize a central ou escolha outro registro.</Empty>}</div>
    </div> : <Empty title={filter === 'all' ? 'Seu próximo pedido começa aqui' : 'Nenhuma execução neste estado'} action={filter === 'all' ? <Button type="button" variant="secondary" onClick={() => setShowForm(true)}>Registrar primeiro pedido</Button> : undefined}>{filter === 'all' ? 'Você já pode organizar um pedido. A execução real começa quando o agente e o servidor estiverem conectados.' : 'Troque o filtro para consultar os outros registros.'}</Empty>}
  </>;
}

function RequestForm({data,controller,onClose,onSaved}: {data:Overview;controller:OperationsController;onClose:()=>void;onSaved:(id?:string)=>void}) {
  const {brandId,brands}=useProductContext()
  const [draft,setDraft] = useState<ExecutionInput>({requestKey:crypto.randomUUID(),title:'',instructions:'',agentId:data.agents.find(agent => agent.enabled)?.id || data.agents[0]?.id || '',kind:'coding',source:'hub'});
  const [validation,setValidation] = useState('');
  const agent = data.agents.find(item => item.id === draft.agentId);
  const options = routes(data,draft.kind,Date.now());
  async function submit(event:FormEvent) {
    event.preventDefault();setValidation('');
    const parsed = executionInputSchema.safeParse(brandId?{...draft,brandId}:draft);
    if (!parsed.success) {setValidation(parsed.error.issues[0]?.message || 'Confira os dados do pedido.');return;}
    const result=await controller.mutate<{execution?:Execution;id?:string}>('create-execution',{request:parsed.data});
    if (result) onSaved(result.execution?.id || result.id);
  }
  return <form className="ops-request-form ops-form" onSubmit={submit}>
    <div className="ops-section-heading"><h3>Novo pedido</h3><Button type="button" variant="ghost" size="sm" aria-label="Fechar novo pedido" onClick={onClose}><X size={16}/></Button></div>
    {brandId&&<p className="ops-note">Marca de trabalho · {brands.find(b=>b.id===brandId)?.name||'Verificando marca'} · Memória restrita à marca quando habilitada. Altere no seletor global.</p>}
    <Field label="Título do pedido"><input aria-label="Título do pedido" required maxLength={160} value={draft.title} onChange={event => setDraft(current=>({...current,title:event.target.value}))} placeholder="Criar página de vendas do novo produto"/></Field>
    <div className="ops-form-columns"><Field label="Agente do pedido"><HubSelect aria-label="Agente do pedido" required value={draft.agentId} onChange={event => {
      const next=data.agents.find(item=>item.id===event.target.value);setDraft(current=>({...current,agentId:event.target.value,kind:next?.provider==='opencode-go'?'coding':current.kind}));
    }}><option value="">Selecione o agente</option>{data.agents.map(item=><option key={item.id} value={item.id}>{item.name}{item.enabled?'':' · desativado'}</option>)}</HubSelect></Field>
      <Field label="Tipo de trabalho"><HubSelect aria-label="Tipo de trabalho" value={draft.kind} onChange={event=>setDraft(current=>({...current,kind:event.target.value as ExecutionInput['kind']}))}><option value="coding">Programação</option><option value="content" disabled={agent?.provider==='opencode-go'}>Conteúdo</option><option value="general" disabled={agent?.provider==='opencode-go'}>Atividade geral</option></HubSelect></Field></div>
    <Field label="Instruções do pedido"><textarea aria-label="Instruções do pedido" rows={5} required maxLength={20000} value={draft.instructions} onChange={event=>setDraft(current=>({...current,instructions:event.target.value}))} placeholder="Descreva o objetivo, os materiais e o resultado esperado."/></Field>
    <div className="ops-actions flex-wrap"><Button variant="secondary" size="sm" type="button" disabled={!options.length} onClick={()=>{
      const available=routes(data,draft.kind,Date.now());
      if(available.length)setDraft(current=>({...current,agentId:available[0].agent.id}));
    }}>Selecionar automaticamente</Button>
    <small>{options.length?'Sugestão por compatibilidade e reserva · '+options[0].agent.name+(options[1]?' · Alternativa '+options[1].agent.name:''):'Nenhum modelo disponível agora. Você pode preparar o pedido manualmente.'}</small></div>
    <p className="ops-note">Pedidos de conteúdo e atividades gerais usam o provedor auxiliar. OpenCode Go é destinado a tarefas de programação.</p>
    {agent && <RequestSimulation data={data} agent={agent} kind={draft.kind}/>}
    {agent && !agent.enabled && <p className="ops-note">Habilite o agente antes de enviar um pedido.</p>}
    {validation && <p role="alert" className="ops-error">{validation}</p>}
    <div className="ops-actions"><Button type="submit" disabled={Boolean(controller.busy) || !agent?.enabled} className="gap-2"><Send size={16}/> Registrar pedido</Button><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button></div>
  </form>;
}

function safeLink(value:string) {
  if(value.startsWith('/')&&!value.startsWith('//')&&!value.includes('\\'))return value;
  try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:undefined;}catch{return undefined;}
}

function ExecutionDetails({execution,data,controller,onSelect}: {execution:Execution;data:Overview;controller:OperationsController;onSelect:(id:string)=>void}) {
  const [copied,setCopied] = useState('');
  const masked = useHubPrivacy();
  const busy = Boolean(controller.busy);
  const action=(value:string)=>void controller.mutate('execution-action',{executionId:execution.id,action:value});
  const agent=data.agents.find(item=>item.id===execution.agentId);
  const gate=agent && ['queued','awaiting_connection'].includes(execution.status) ? pilotGate(agent,execution,Date.now()) : undefined;
  const preflight = agent && gate === 'open' ? simulateRequest(data, agent, execution.kind, Date.now()) : undefined;
  return <>
    <div className="ops-section-heading"><div><h3>{execution.title}</h3><p>{agent?.name || execution.agentId} · {execution.source === 'telegram' ? 'Telegram' : execution.source === 'whatsapp' ? 'WhatsApp' : execution.source === 'chat' ? 'Hub Chat' : 'Hub Central'}</p></div><Status value={execution.status}/></div>
    {execution.parentExecutionId&&<p className="ops-note">Pedido delegado · <button type="button" className="ops-text-button" onClick={()=>onSelect(execution.parentExecutionId!)}>Abrir pedido original <ChevronRight size={13}/></button></p>}
    <dl className="ops-facts"><div><dt>Criado</dt><dd>{formatDate(execution.createdAtMs)}</dd></div><div><dt>Última atualização</dt><dd>{formatDate(execution.updatedAtMs)}</dd></div><div><dt>Tentativa</dt><dd>{execution.attempt}</dd></div><div><dt>{execution.costEstimated ? 'Custo estimado' : 'Uso informado'}</dt><dd>{masked ? '****' : execution.actualCostCents === undefined ? 'Não informado' : formatMoney(execution.actualCostCents)}</dd></div></dl>
    {execution.contextProductId && <section className="ops-callout">
      <strong>Consulta privada · {masked?'****':execution.contextProductId}</strong>
      <p>Somente o texto, o identificador da oferta e o total de pedidos pagos de cada intervalo de 7 dias do checkout são enviados ao modelo. Sem delegação, ferramentas de escrita ou memória pessoal.</p>
      <p>A análise exige autorização e revisão. Confirme as evidências antes de aprovar. Cancelar não reverte consumo já ocorrido.</p>
    </section>}
    {gate==='approval' && agent && <section className="ops-callout">
      <p>Este pedido exige autorização antes de iniciar. Ferramentas disponíveis nesta tentativa</p>
      <p>{execution.contextProductId?'Leitura agregada autorizada pelo perfil. Ferramentas extras desativadas.':agent.tools.filter(tool=>allowsTool(pilotFor(agent).level,tool)).map(tool=>toolLabels[tool]).join(' · ') || 'Nenhuma'}</p>
      <Button type="button" disabled={busy||masked} onClick={()=>void controller.mutate('authorize-execution',{executionId:execution.id,agentVersion:agent.updatedAtMs ?? 0,attempt:execution.attempt})}>Autorizar esta tentativa</Button>
    </section>}
    {gate==='blocked' && <p className="ops-callout">Pedido bloqueado pelo perfil, desativação ou limite do agente.</p>}
    {gate==='hours' && <p className="ops-callout">Aguardando o horário permitido para o agente.</p>}
    {preflight && <div className="ops-callout">
      <p>{preflight.blockers.length ? 'Pendências para iniciar esta tentativa' : 'O pedido aguarda processamento na fila.'}</p>
      <ul className="list-disc pl-5">{preflight.blockers.map(blocker => <li key={blocker}>{blocker}</li>)}</ul>
    </div>}
    <section className="ops-divider"><h4>Instruções</h4><p className="ops-prewrap">{execution.instructions}</p></section>
    <MediaProposal execution={execution}/>
    {execution.resultText && <section className="ops-divider"><div className="ops-section-heading"><h4>Resultado</h4><Button type="button" variant="ghost" size="sm" aria-label="Copiar resultado" onClick={async()=>{try{await navigator.clipboard.writeText(execution.resultText || '');setCopied('Resultado copiado.');}catch{setCopied('Não foi possível copiar automaticamente. Selecione o texto para copiar.');}}}><Copy size={15}/></Button></div><div className="ops-prewrap ops-result">{execution.resultText}</div>{copied&&<p role="status" className="ops-note">{copied}</p>}</section>}
    {execution.errorCode && <p className="ops-error ops-divider" role="status">Motivo registrado: {execution.errorCode}</p>}
    {execution.artifactLinks.length > 0 && <section className="ops-divider"><h4>Entregas e vínculos</h4><ul className="ops-artifacts">{execution.artifactLinks.map((link,index)=>{const url=safeLink(link.url);return url?<li key={`${url}-${index}`}><a href={url} target={url.startsWith('/')?undefined:'_blank'} rel="noopener noreferrer">{link.label}<ExternalLink size={14}/></a></li>:null;})}</ul></section>}
    <div className="ops-actions ops-divider">
      {execution.status==='awaiting_review'&&<><Button type="button" disabled={busy} onClick={()=>action('approve')} className="gap-2"><Check size={16}/> {execution.source==='chat'?'Aprovar e enviar ao chat':'Aprovar resultado'}</Button><Button type="button" variant="secondary" disabled={busy} onClick={()=>action('reject')}>Solicitar revisão</Button></>}
      {['failed','cancelled'].includes(execution.status)&&<Button type="button" variant="secondary" disabled={busy} onClick={()=>action('retry')} className="gap-2"><RotateCcw size={16}/> Tentar novamente</Button>}
      {['awaiting_connection','queued','running','awaiting_review'].includes(execution.status)&&<Button type="button" variant="ghost" disabled={busy} onClick={()=>action('cancel')} className="gap-2"><Square size={14}/> Cancelar execução</Button>}
    </div>
  </>;
}

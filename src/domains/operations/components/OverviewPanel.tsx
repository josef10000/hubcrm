import { ArrowRight, Bot, Check, Circle, Code2, MessageCircle, Server } from 'lucide-react';
import { Button } from '@shared/design-system';
import type { Overview } from '@/shared/operations/contracts';
import { formatDate, providerMeta } from '../operationsMeta';
import { gatewayIsFresh } from '../operationsSync';
import { Empty, Status } from './OperationsElements';

export default function OverviewPanel({data,onTab}: {data:Overview;onTab:(tab:'connections'|'agents'|'executions'|'installation')=>void}) {
  const runtimeFresh=gatewayIsFresh(data.runtime);
  const running=data.executions.filter(item=>item.status==='running');
  const waiting=data.executions.filter(item=>['awaiting_connection','queued'].includes(item.status));
  const review=data.executions.filter(item=>item.status==='awaiting_review');
  const flow=[{id:'evolution',icon:MessageCircle,label:'Canais de entrada',detail:'WhatsApp e chat do Hub'},
    {id:'vps',icon:Server,label:'Gateway na VPS',detail:'Recebe e acompanha as tarefas'},
    {id:'hermes',icon:Bot,label:'Hermes e agentes',detail:'Executa com as ferramentas permitidas'},
    {id:'opencode-go',icon:Code2,label:'OpenCode Go',detail:'Modelos para programação'}];
  return <>
    <section className="ops-overview-intro"><div><h2>{runtimeFresh?'Sua operação está recebendo sinais reais':'Prepare sua operação para conectar'}</h2>
      <p>{runtimeFresh?`Último sinal do gateway em ${formatDate(data.runtime?.lastSeenAtMs)}. A atividade vem dos serviços conectados.`:'Cadastre as conexões e as responsabilidades dos agentes. O Hub mostrará atividade real após a configuração e o primeiro sinal da VPS.'}</p></div>
      <Button type="button" variant="secondary" className="gap-2" onClick={()=>onTab(runtimeFresh?'executions':'installation')}>{runtimeFresh?'Acompanhar execuções':'Ver preparação'}<ArrowRight size={16}/></Button>
    </section>
    <div className="ops-connection-flow" aria-label="Etapas da operação">{flow.map(({id,icon:Icon,label,detail})=>{
      const connection=data.connections.find(item=>item.id===id);
      return <div key={id}><Icon size={22} aria-hidden="true"/><strong>{label}</strong><span>{detail}</span><Status value={connection?.status || 'not_configured'}/></div>;
    })}</div>
    <section className="ops-divider"><div className="ops-section-heading"><div><h3>Agora na operação</h3><p>Contagem dos pedidos registrados nesta central.</p></div><button type="button" className="ops-text-button" onClick={()=>onTab('executions')}>Ver execuções <ArrowRight size={14}/></button></div>
      <dl className="ops-activity-summary"><div><dt>Em execução</dt><dd>{running.length}</dd></div><div><dt>Aguardando início</dt><dd>{waiting.length}</dd></div><div><dt>Para sua revisão</dt><dd>{review.length}</dd></div><div><dt>Agentes habilitados</dt><dd>{data.agents.filter(item=>item.enabled).length}</dd></div></dl>
      {data.executions.length?<ul className="ops-recent-list">{data.executions.slice(0,5).map(item=><li key={item.id}><div><strong>{item.title}</strong><small>{data.agents.find(agent=>agent.id===item.agentId)?.name || item.agentId} · {formatDate(item.updatedAtMs)}</small></div><Status value={item.status}/></li>)}</ul>:<Empty title="Ainda não há pedidos registrados">Depois de configurar um agente, registre um pedido para acompanhar as etapas e os resultados aqui.</Empty>}
    </section>
    <section className="ops-divider"><div className="ops-section-heading"><h3>Próximos passos</h3><button type="button" className="ops-text-button" onClick={()=>onTab('connections')}>Gerenciar conexões <ArrowRight size={14}/></button></div><ul className="ops-readiness-list">
      {[{ready:data.connections.some(item=>item.enabled),label:'Salvar e habilitar as conexões da operação',tab:'connections' as const},
        {ready:data.agents.length>0,label:'Definir os agentes e as ferramentas de cada um',tab:'agents' as const},
        {ready:runtimeFresh,label:'Instalar o gateway e validar a conexão real',tab:'installation' as const}].map(item=><li key={item.label}>{item.ready?<Check size={17} aria-hidden="true"/>:<Circle size={17} aria-hidden="true"/>}<button type="button" onClick={()=>onTab(item.tab)}>{item.label}<ArrowRight size={14}/></button></li>)}
    </ul></section>
    {data.runtime?.host&&<section className="ops-divider"><h3>Recursos informados pela VPS</h3><dl className="ops-facts"><div><dt>CPU</dt><dd>{data.runtime.host.cpuPercent===undefined?'Não informado':`${data.runtime.host.cpuPercent.toFixed(1)}%`}</dd></div><div><dt>Memória em uso</dt><dd>{data.runtime.host.memoryUsedMB===undefined?'Não informado':`${Math.round(data.runtime.host.memoryUsedMB)} MB`}</dd></div><div><dt>Disco em uso</dt><dd>{data.runtime.host.diskUsedMB===undefined?'Não informado':`${Math.round(data.runtime.host.diskUsedMB)} MB`}</dd></div></dl></section>}
    <p className="ops-note ops-divider">{data.policy.paused?'Novas execuções estão pausadas pelas políticas da operação.':'O Hub acompanha os serviços configurados. Conexões salvas ainda precisam de uma verificação real para aparecer como conectadas.'}</p>
  </>;
}

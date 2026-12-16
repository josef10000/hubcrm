import type {Execution, ExecutionInput, Overview} from '@/shared/operations/contracts';
import {simulateRequest} from './requestSimulation';

export function routes(data:Overview,kind:ExecutionInput['kind'],now:number){
  return data.agents.flatMap(agent=>{
    if (!agent.enabled || !agent.model || (agent.provider==='opencode-go' && kind!=='coding')) return [];
    const connection=data.connections.find(c=>c.id===agent.provider);
    if(!connection || connection.status==='error') return [];
    const preview=simulateRequest(data,agent,kind,now);
    if(preview.blockers.length) return [];
    return [{agent,preview}];
  }).sort((a,b)=>Number(b.agent.provider==='opencode-go')-Number(a.agent.provider==='opencode-go')
    || a.preview.reserve-b.preview.reserve || a.agent.id.localeCompare(b.agent.id));
}

export const dimensions = {agentId:'Agente',runModel:'Modelo',runProvider:'Provedor',source:'Canal',kind:'Tipo de tarefa',parentExecutionId:'Pedido principal'} as const;
export type Dimension=keyof typeof dimensions;
export function costGroups(executions:Execution[],dimension:Dimension){
  const groups=new Map<string,{confirmed:number;count:number; cost:number; estimated:number; pending:number; tokens:number; measured:number; latency:number; timed:number; failed:number}>();
  for(const task of executions){
    const key=task[dimension] || (dimension==='parentExecutionId'?task.id:'');
    const row=groups.get(key)??{confirmed:0,count:0,cost:0,estimated:0,pending:0,tokens:0,measured:0,latency:0,timed:0,failed:0};
    row.count++;
    if(task.actualCostCents===undefined)row.pending++;
    else if(task.costEstimated)row.estimated+=task.actualCostCents;
    else {row.cost+=task.actualCostCents;row.confirmed++;}
    if(task.inputTokens!==undefined && task.outputTokens!==undefined){
      row.tokens+=task.inputTokens+task.outputTokens;
      row.measured++;
    }
    if(task.startedAtMs!==undefined && task.finishedAtMs!==undefined && task.finishedAtMs>=task.startedAtMs){
      row.latency+=task.finishedAtMs-task.startedAtMs;
      row.timed++;
    }
    if(task.status==='failed')row.failed++;
    groups.set(key,row);
  }
  return [...groups].sort(([,a],[,b])=>b.cost+b.estimated-a.cost-a.estimated);
}

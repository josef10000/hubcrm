import { agentBalance } from '@/shared/operations/agentBudget';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useState, type FormEvent } from 'react';
import { Pause, Save } from 'lucide-react';
import { Button } from '@shared/design-system';
import { policySchema, type OperationsPolicy, type Overview } from '@/shared/operations/contracts';
import { brlInput, formatMoney, parseCents } from '../operationsMeta';
import type { OperationsController } from '../useOperationsCenter';
import { Field } from './OperationsElements';

export default function PolicyPanel({data,controller}: {data:Overview;controller:OperationsController}) {
  const [draft,setDraft] = useState<OperationsPolicy>({...data.policy});
  const [monthly,setMonthly] = useState(brlInput(data.policy.monthlyBudgetCents));
  const [daily,setDaily] = useState(brlInput(data.policy.dailyBudgetCents));
  const [perTask,setPerTask] = useState(brlInput(data.policy.perTaskBudgetCents));
  const [validation,setValidation] = useState('');
  const masked = useHubPrivacy();
  const used=data.usage.monthlySpentCents+data.usage.monthlyReservedCents;
  const remaining=Math.max(0,data.policy.monthlyBudgetCents-used);
  async function save(event:FormEvent) {
    event.preventDefault();setValidation('');
    const month=parseCents(monthly),day=parseCents(daily),task=parseCents(perTask);
    if(month===null||day===null||task===null){setValidation('Informe os limites com até duas casas decimais.');return;}
    const parsed=policySchema.safeParse({...draft,monthlyBudgetCents:month,dailyBudgetCents:day,perTaskBudgetCents:task});
    if(!parsed.success){setValidation(parsed.error.issues[0]?.message || 'Confira os limites da operação.');return;}
    if(await controller.mutate('save-policy',{policy:parsed.data}))setDraft(parsed.data);
  }
  if (masked) return <p className="ops-note">Consumo e limites ocultos no modo privacidade.</p>;
  return <>
    <div className="ops-section-heading"><div><h2>Consumo e políticas</h2><p>Limites internos para a execução dos agentes, em dólares americanos.</p></div>{data.policy.paused&&<span className="ops-status" data-state="disabled"><Pause size={13}/> Operação pausada</span>}</div>
    <dl className="ops-budget-summary"><div><dt>Uso contabilizado no mês</dt><dd>{formatMoney(data.usage.monthlySpentCents)}</dd></div><div><dt>Reservado em tarefas</dt><dd>{formatMoney(data.usage.monthlyReservedCents)}</dd></div><div><dt>Disponível no limite interno</dt><dd>{formatMoney(remaining)}</dd></div></dl>
    <div className="ops-budget-track" role="meter" aria-label="Uso e reservas do limite mensal" aria-valuemin={0} aria-valuemax={Math.max(data.policy.monthlyBudgetCents,1)} aria-valuenow={Math.min(used,Math.max(data.policy.monthlyBudgetCents,1))} aria-valuetext={`${formatMoney(used)} de ${formatMoney(data.policy.monthlyBudgetCents)}`}><span style={{width:`${data.policy.monthlyBudgetCents>0?Math.min(100,used/data.policy.monthlyBudgetCents*100):0}%`}}/></div>
    <p className="ops-note">Período mensal: {data.usage.month} · uso contabilizado hoje: {formatMoney(data.usage.dailySpentCents)} · reservado hoje: {formatMoney(data.usage.dailyReservedCents)}.</p>
    <p className="ops-callout">Os valores são o controle interno do Hub e as informações devolvidas pelo runtime. As cotas e a cobrança do provedor continuam sendo verificadas no próprio serviço. Mantenha a cobrança adicional do Go desativada se quiser permanecer no plano contratado.</p>
    {data.agents.length > 0 && <details className="ops-divider">
      <summary className="cursor-pointer font-semibold">Consumo mensal por agente</summary>
      <p className="ops-note">Por mês de início da tarefa, em UTC. Inclui novas tentativas e reservas convertidas em estimativa quando o custo não foi informado. A divisão por agente começa com a ativação deste controle.</p>
      <ul className="ops-recent-list">{data.agents.map(agent => {
        const balance = agentBalance(data.usage.agents, agent.id);
        const limit = agent.pilot?.monthlyLimitCents;
        return <li key={agent.id}><div><strong>{agent.name}</strong>
          <small>Informado {formatMoney(balance.spentCents - balance.estimatedCents)} · Estimado {formatMoney(balance.estimatedCents)} · Reservado {formatMoney(balance.reservedCents)}</small>
          <small>{limit === undefined ? 'Segue o limite da organização' : 'Limite individual de ' + formatMoney(limit)}</small>
        </div></li>;
      })}</ul>
    </details>}
    <form className="ops-form ops-divider" onSubmit={save}>
      <div className="ops-form-columns ops-form-thirds"><Field label="Limite mensal (US$)"><input aria-label="Limite mensal (US$)" inputMode="decimal" value={monthly} onChange={event=>setMonthly(event.target.value)} required placeholder="20,00"/></Field>
        <Field label="Limite diário (US$)"><input aria-label="Limite diário (US$)" inputMode="decimal" value={daily} onChange={event=>setDaily(event.target.value)} required placeholder="5,00"/></Field>
        <Field label="Reserva por tarefa (US$)"><input aria-label="Reserva por tarefa (US$)" inputMode="decimal" value={perTask} onChange={event=>setPerTask(event.target.value)} required placeholder="1,00"/></Field></div>
      <div className="ops-form-columns"><Field label="Tarefas simultâneas"><input aria-label="Tarefas simultâneas" type="number" min={1} max={5} required value={draft.maxConcurrent} onChange={event=>setDraft(current=>({...current,maxConcurrent:Number(event.target.value)}))}/></Field>
        <Field label="Tempo máximo por tarefa (minutos)"><input aria-label="Tempo máximo por tarefa (minutos)" type="number" min={1} max={60} required value={draft.maxTaskMinutes} onChange={event=>setDraft(current=>({...current,maxTaskMinutes:Number(event.target.value)}))}/></Field></div>
      <label className="ops-check"><input type="checkbox" checked={draft.requireReview} onChange={event=>setDraft(current=>({...current,requireReview:event.target.checked}))}/><span>Encaminhar resultados para minha revisão</span></label>
      {validation&&<p className="ops-error" role="alert">{validation}</p>}
      <Button type="submit" className="gap-2" disabled={Boolean(controller.busy)}><Save size={16}/> Salvar políticas</Button>
    </form>
  </>;
}

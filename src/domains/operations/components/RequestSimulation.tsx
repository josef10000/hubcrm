import type { Agent, ExecutionInput, Overview } from '@/shared/operations/contracts';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { formatMoney, toolLabels } from '../operationsMeta';
import { simulateRequest } from '../requestSimulation';

export function RequestSimulation({ data, agent, kind }: { data: Overview; agent: Agent; kind: ExecutionInput['kind'] }) {
  const masked = useHubPrivacy();
  const preview = simulateRequest(data, agent, kind, Date.now());
  return <details className="ops-callout">
    <summary className="cursor-pointer font-semibold">Simular pedido sem enviar</summary>
    <p className="mt-2">Esta prévia confere a configuração atual. Não chama a IA, não grava pedidos e não reserva saldo.</p>
    <dl className="ops-facts">
      <div><dt>Reserva por tentativa</dt><dd>{masked ? '****' : formatMoney(preview.reserve)}</dd></div>
      <div><dt>Autorização prévia</dt><dd>{preview.approval ? 'Obrigatória' : 'Dispensada'}</dd></div>
      <div><dt>Revisão da entrega</dt><dd>{preview.review ? 'Obrigatória' : 'Em caso de bloqueio ou excesso de custo'}</dd></div>
    </dl>
    <p>Ferramentas permitidas</p>
    <p className="ops-note">{preview.tools.map(tool => toolLabels[tool]).join(' · ') || 'Nenhuma'}</p>
    {preview.blockers.length ? <ul className="mt-2 list-disc pl-5">{preview.blockers.map(text => <li key={text}>{text}</li>)}</ul> :
      <p>Sem bloqueios detectados nesta consulta. A fila será reavaliada no servidor.</p>}
  </details>;
}

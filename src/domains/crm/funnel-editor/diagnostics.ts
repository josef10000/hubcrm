import type { FunnelBlueprint } from '@/types';

export type FunnelDiagnosticSeverity = 'error' | 'warning' | 'info';
export interface FunnelDiagnostic {
  id: string;
  severity: FunnelDiagnosticSeverity;
  title: string;
  detail: string;
  nodeId?: string;
}

/** Structural and setup checks only. It never invents performance data. */
export function diagnoseFunnel(funnel: FunnelBlueprint): FunnelDiagnostic[] {
  const findings: FunnelDiagnostic[] = [];
  const nodes = funnel.nodes || [];
  const ids = new Set(nodes.map(node => node.id));
  const seenNodeIds = new Set<string>();
  nodes.forEach(node => {
    if (seenNodeIds.has(node.id)) findings.push({ id: `duplicate-node:${node.id}`, severity: 'error', title: `ID de bloco duplicado: ${node.label}`, detail: 'Dois blocos compartilham o mesmo identificador; recrie ou duplique o bloco pelo editor.' });
    seenNodeIds.add(node.id);
  });
  const incoming = new Map(nodes.map(node => [node.id, 0]));
  const outgoing = new Map(nodes.map(node => [node.id, 0]));
  const edgeKeys = new Set<string>();

  for (const connection of funnel.connections || []) {
    const fromExists = ids.has(connection.fromNodeId);
    const toExists = ids.has(connection.toNodeId);
    if (!fromExists || !toExists) {
      findings.push({ id: `edge:${connection.id}`, severity: 'error', title: 'Conexão quebrada', detail: 'Uma linha aponta para um bloco que não existe mais.' });
      continue;
    }
    incoming.set(connection.toNodeId, (incoming.get(connection.toNodeId) || 0) + 1);
    outgoing.set(connection.fromNodeId, (outgoing.get(connection.fromNodeId) || 0) + 1);
    const edgeKey = `${connection.fromNodeId}->${connection.toNodeId}`;
    if (edgeKeys.has(edgeKey)) findings.push({ id: `duplicate:${connection.id}`, severity: 'warning', title: 'Conexão duplicada', detail: 'Há mais de uma linha entre os mesmos blocos.', nodeId: connection.fromNodeId });
    edgeKeys.add(edgeKey);
  }

  const byId = new Map(nodes.map(node=>[node.id,node]));
  for(const edge of funnel.connections || []) {
    const a=byId.get(edge.fromNodeId), b=byId.get(edge.toNodeId);
    if(a && b && a.id!==b.id && edge.intent!=='loop' && a.type==='page' && b.type===a.type && a.subType===b.subType &&
      a.label.trim().toLowerCase()===b.label.trim().toLowerCase() && outgoing.get(a.id)===1 && incoming.get(b.id)===1)
      findings.push({ id: 'redundant:'+edge.id, severity:'info', nodeId:b.id, title:'Etapas consecutivas semelhantes', detail:'Confira se as duas páginas “'+b.label+'” têm objetivos diferentes antes de mantê-las.' });
  }

  if (nodes.length === 0) findings.push({ id: 'empty', severity: 'warning', title: 'Funil sem blocos', detail: 'Adicione etapas para começar a desenhar a jornada.' });
  const reachableRoots = nodes.filter(node => (incoming.get(node.id) || 0) === 0);
  if (nodes.length > 0 && reachableRoots.length === 0) findings.push({ id: 'no-root', severity: 'error', title: 'Nenhuma etapa inicial', detail: 'O fluxo não tem um ponto de entrada; verifique se há um ciclo.' });
  if (reachableRoots.length > 1) findings.push({ id: 'multiple-roots', severity: 'info', title: 'Múltiplos pontos de entrada', detail: `${reachableRoots.length} blocos não recebem conexões. Isso pode representar canais independentes.` });

  nodes.forEach(node => {
    const inCount = incoming.get(node.id) || 0;
    const outCount = outgoing.get(node.id) || 0;
    if (inCount === 0 && outCount === 0) findings.push({ id: `isolated:${node.id}`, severity: 'warning', title: `Bloco isolado: ${node.label}`, detail: 'Este bloco não está conectado a nenhuma etapa.', nodeId: node.id });
    else if (inCount > 0 && outCount === 0 && node.type !== 'offer' && node.subType !== 'thank_you_page' && node.subType !== 'digital_delivery') findings.push({ id: `dead-end:${node.id}`, severity: 'warning', title: `Fluxo termina em: ${node.label}`, detail: 'Confira se esta etapa deve encerrar a jornada ou se falta um próximo passo.', nodeId: node.id });
    if (node.type === 'offer' && (node.price === undefined || !Number.isFinite(node.price) || node.price < 0)) findings.push({ id: `price:${node.id}`, severity: 'warning', title: `Preço não configurado: ${node.label}`, detail: 'Defina o preço para usar projeções e conferir a oferta.', nodeId: node.id });
  });

  if (funnel.primaryGoal === 'sales' && nodes.length > 0 && !nodes.some(node => node.type === 'offer' || node.subType === 'checkout')) findings.push({ id: 'missing-conversion', severity: 'warning', title: 'Etapa de conversão ausente', detail: 'O objetivo está como venda, mas ainda não há oferta ou checkout no desenho.' });
  if (!funnel.linkedProductId && !funnel.linkedOfferBlueprintId) findings.push({ id: 'unlinked-product', severity: 'info', title: 'Produto ainda não vinculado', detail: 'Vincule um produto ou uma oferta no Contexto para reunir a jornada e as métricas relacionadas.' });
  if (!(funnel.acquisitionChannels || []).length && !nodes.some(node => node.type === 'traffic')) findings.push({ id: 'missing-acquisition', severity: 'info', title: 'Aquisição não definida', detail: 'Adicione um canal de tráfego ou informe os canais previstos no Contexto.' });

  return findings;
}

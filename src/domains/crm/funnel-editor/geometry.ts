import type { FunnelNode } from '@/types';

export function getNodeDimensions(subType?: string) {
  if (subType === 'sticky_note') return { width: 256, height: 200 };
  if (subType === 'icp_persona') return { width: 240, height: 120 };
  return { width: 224, height: 90 };
}

export function calculateConnectionPath(
  fromNode: FunnelNode,
  toNode: FunnelNode,
  style: 'bezier' | 'orthogonal'
) {
  const { width: fromWidth, height: fromHeight } = getNodeDimensions(fromNode.subType);
  const { height: toHeight } = getNodeDimensions(toNode.subType);

  // Portas Fixas Estáveis: Saída sempre no centro vertical da lateral direita, Entrada sempre no centro vertical da lateral esquerda
  const startX = fromNode.x + fromWidth;
  const startY = fromNode.y + fromHeight / 2;
  const endX = toNode.x;
  const endY = toNode.y + toHeight / 2;

  const isBackwards = startX >= endX - 20;

  if (isBackwards) {
    // Curva contínua de retorno elegante contornando os cards sem descolar das portas laterais
    if (style === 'orthogonal') {
      const dropY = startY <= endY ? Math.max(startY, endY) + 70 : Math.min(startY, endY) - 70;
      const outX = startX + 30;
      const inX = endX - 30;
      return `M ${startX} ${startY} L ${outX} ${startY} L ${outX} ${dropY} L ${inX} ${dropY} L ${inX} ${endY} L ${endX} ${endY}`;
    } else {
      const loopMargin = Math.max(80, Math.abs(startX - endX) * 0.4);
      const controlX1 = startX + loopMargin;
      const controlX2 = endX - loopMargin;
      const controlY1 = startY + (startY <= endY ? 80 : -80);
      const controlY2 = endY + (startY <= endY ? -80 : 80);
      return `M ${startX} ${startY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${endX} ${endY}`;
    }
  } else {
    // Fluxo normal contínuo da esquerda para a direita
    if (style === 'orthogonal') {
      const midX = (startX + endX) / 2;
      return `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`;
    } else {
      const deltaX = Math.max(40, (endX - startX) * 0.5);
      return `M ${startX} ${startY} C ${startX + deltaX} ${startY}, ${endX - deltaX} ${endY}, ${endX} ${endY}`;
    }
  }
}

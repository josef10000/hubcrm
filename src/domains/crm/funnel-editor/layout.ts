import { getNodeDimensions } from './geometry';
import type { FunnelNode } from '@/types';

// Matriz de Estágios Naturais da Jornada do Funil (0 a 8)
const SUBTYPE_STAGE_MAP: Record<string, number> = {
  // 0: Estratégia / Planejamento
  icp_persona: 0,
  sticky_note: 0,

  // 1: Tráfego & Atração (Origens)
  pinterest: 1,
  tiktok: 1,
  instagram: 1,
  youtube: 1,
  google_seo: 1,
  meta_ads: 1,
  influencer_partner: 1,
  native_ads: 1,
  partners: 1,

  // 2: Consciência, Entrada & Captura de Leads
  lead_magnet: 2,
  capture_page: 2,
  quiz_page: 2,
  blog_site: 2,
  static_page: 2,
  advertorial: 2,
  bridge_page: 2,

  // 3: Nutrição, VSL & Aquecimento
  email_seq: 3,
  email_broadcast: 3,
  vsl_page: 3,
  quiz_vsl_page: 3,
  webinar_page: 3,
  whatsapp_group: 3,
  whatsapp_bot: 3,
  b2b_qualification: 3,

  // 4: Apresentação & Negociação
  sales_page: 4,
  b2b_meeting: 4,
  b2b_proposal: 4,
  application_page: 4,
  member_area: 4,

  // 5: Fechamento & Conversão Direta (WhatsApp X1 / Checkout / Lojas)
  whatsapp_x1: 5,
  live_chat: 5,
  checkout: 5,
  front_end: 5,
  tripwire_offer: 5,
  bundle_offer: 5,
  affiliate_amazon: 5,
  affiliate_shopee: 5,
  affiliate_mercadolivre: 5,
  affiliate_product: 5,

  // 6: Maximização de Ticket (Bumps / Upsells) & Recuperação
  order_bump: 6,
  upsell: 6,
  downsell: 6,
  upsell_page: 6,
  remarketing: 6,
  whatsapp_auto: 6,
  sms_transactional: 6,
  voice_bot: 6,
  pix_recovery: 6,
  tag_lead: 6,
  delay_timer: 6,
  condition_branch: 6,

  // 7: Fechamento Corporativo & Assinatura Recorrente
  contract_signing: 7,
  corporate_invoice: 7,
  subscription: 7,
  high_ticket: 7,

  // 8: Pós-Venda, Entrega & Retenção
  thank_you_page: 8,
  client_onboarding: 8,
  team_training: 8,
  support_ticket: 8,
  nps_survey: 8,
  referral_program: 8,
  testimonial_request: 8,
  contract_renewal: 8,
  hr_recruitment: 8,

  // 🧭 Jornada do Cliente (Experiência & Psicologia)
  pain_point: 0,
  customer_emotion: 0,
  hesitation_doubt: 4,
  linked_funnel: 4,
  aha_moment: 8,
  delight_touch: 8,
  friction_risk: 8
};

function getNodeStage(node: FunnelNode): number {
  if (SUBTYPE_STAGE_MAP[node.subType] !== undefined) {
    return SUBTYPE_STAGE_MAP[node.subType];
  }
  switch (node.type) {
    case 'journey':
      return 4;
    case 'icp':
    case 'note':
      return 0;
    case 'traffic':
      return 1;
    case 'page':
      return 4;
    case 'offer':
      return 5;
    case 'automation':
      return 6;
    case 'b2b':
      return 4;
    case 'cs':
    case 'hr':
      return 8;
    default:
      return 3;
  }
}

export function arrangeFunnelNodes(nodes: readonly FunnelNode[]): FunnelNode[] {
  const journeyNodes = nodes.filter(n => n.subType !== 'sticky_note' && n.subType !== 'icp_persona');
  const strategyNodes = nodes.filter(n => n.subType === 'icp_persona');
  const stickyNotes = nodes.filter(n => n.subType === 'sticky_note');

  // 1. Identificar quais estágios estão ativos na tela
  const presentStages = Array.from(new Set(journeyNodes.map(n => getNodeStage(n)))).sort((a, b) => a - b);

  // Mapear cada estágio para seu índice de coluna (0, 1, 2...)
  const stageToColumnMap: Record<number, number> = {};
  presentStages.forEach((stage, idx) => {
    stageToColumnMap[stage] = idx;
  });

  // 2. Agrupar os nós da jornada por estágio
  const nodesByStage: Record<number, FunnelNode[]> = {};
  journeyNodes.forEach(node => {
    const st = getNodeStage(node);
    if (!nodesByStage[st]) nodesByStage[st] = [];
    nodesByStage[st].push(node);
  });

  // Ordenar nós dentro do mesmo estágio preservando ordem vertical anterior
  Object.keys(nodesByStage).forEach(stKey => {
    const st = Number(stKey);
    nodesByStage[st].sort((a, b) => (a.y || 0) - (b.y || 0));
  });

  // 3. Parâmetros de grade espacial
  const COLUMN_WIDTH = 340;
  const ROW_HEIGHT = Math.max(196, ...nodes.map(node => getNodeDimensions(node.subType).height)) + 48;
  const START_X = 100;
  const CENTER_Y = 280;

  const nodePositions: Record<string, { x: number; y: number }> = {};

  // Posicionar nós da jornada em colunas progressivas da esquerda para a direita
  presentStages.forEach(st => {
    const colIndex = stageToColumnMap[st];
    const stageList = nodesByStage[st] || [];
    const colX = START_X + colIndex * COLUMN_WIDTH;
    const totalH = (stageList.length - 1) * ROW_HEIGHT;

    stageList.forEach((node, nodeIdx) => {
      const nodeY = Math.round(CENTER_Y + (nodeIdx * ROW_HEIGHT) - (totalH / 2));
      nodePositions[node.id] = { x: colX, y: nodeY };
    });
  });

  const firstJourneyY = Math.min(CENTER_Y, ...journeyNodes.map(node => nodePositions[node.id]?.y ?? CENTER_Y));
  // Posicionar ICPs acima do funil
  strategyNodes.forEach((icpNode, idx) => {
    nodePositions[icpNode.id] = {
      x: START_X + idx * 300,
      y: firstJourneyY - 320
    };
  });

  // Posicionar Post-its organizados abaixo do fluxo
  const maxJourneyBottom = Math.max(CENTER_Y + 150, ...journeyNodes.map(node => (nodePositions[node.id]?.y || 0) + getNodeDimensions(node.subType).height));
  const notesStartY = Math.max(CENTER_Y + 330, maxJourneyBottom + 80);
  stickyNotes.forEach((stickyNode, idx) => {
    nodePositions[stickyNode.id] = {
      x: START_X + (idx % 3) * 270,
      y: notesStartY + Math.floor(idx / 3) * 270
    };
  });

  return nodes.map(node => {
    if (nodePositions[node.id]) {
      return { ...node, x: nodePositions[node.id].x, y: nodePositions[node.id].y };
    }
    return node;
  });
}

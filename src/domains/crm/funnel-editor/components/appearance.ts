import type { FunnelNode } from '@/types';

// ── 🧭 MAPA DE EMOÇÕES DA JORNADA DO CLIENTE ──────────────────────────────────
export const EMOTION_MAP: Record<NonNullable<FunnelNode['emotionLevel']>, { label: string; emoji: string; badge: string }> = {
  delighted: { label: 'Encantado / Fã', emoji: '🤩', badge: 'bg-purple-500/10 text-purple-300 border-purple-500/30' },
  happy: { label: 'Confiante / Animado', emoji: '😄', badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  neutral: { label: 'Neutro / Observando', emoji: '😐', badge: 'bg-gray-500/10 text-gray-300 border-gray-500/30' },
  hesitant: { label: 'Inseguro / Com Dúvida', emoji: '🤔', badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  frustrated: { label: 'Frustrado / Risco Churn', emoji: '😡', badge: 'bg-rose-500/10 text-rose-300 border-rose-500/30' },
};

// ── 🎨 TEMAS VISUAIS DE MOLDURAS & POST-ITS ──────────────────────────────────
export const FRAME_COLORS: Record<string, { border: string; bg: string; text: string; header: string; activeDot: string; label: string }> = {
  indigo: {
    border: 'border-indigo-500/40',
    bg: 'bg-indigo-950/20',
    text: 'text-indigo-300',
    header: 'bg-indigo-900/40 border-indigo-500/30',
    activeDot: 'bg-indigo-500',
    label: 'Índigo'
  },
  emerald: {
    border: 'border-emerald-500/40',
    bg: 'bg-emerald-950/20',
    text: 'text-emerald-300',
    header: 'bg-emerald-900/40 border-emerald-500/30',
    activeDot: 'bg-emerald-500',
    label: 'Esmeralda'
  },
  amber: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/20',
    text: 'text-amber-300',
    header: 'bg-amber-900/40 border-amber-500/30',
    activeDot: 'bg-amber-500',
    label: 'Âmbar'
  },
  rose: {
    border: 'border-rose-500/40',
    bg: 'bg-rose-950/20',
    text: 'text-rose-300',
    header: 'bg-rose-900/40 border-rose-500/30',
    activeDot: 'bg-rose-500',
    label: 'Rosa'
  },
  cyan: {
    border: 'border-cyan-500/40',
    bg: 'bg-cyan-950/20',
    text: 'text-cyan-300',
    header: 'bg-cyan-900/40 border-cyan-500/30',
    activeDot: 'bg-cyan-500',
    label: 'Ciano'
  },
  purple: {
    border: 'border-purple-500/40',
    bg: 'bg-purple-950/20',
    text: 'text-purple-300',
    header: 'bg-purple-900/40 border-purple-500/30',
    activeDot: 'bg-purple-500',
    label: 'Roxo'
  },
  slate: {
    border: 'border-slate-500/40',
    bg: 'bg-slate-900/40',
    text: 'text-slate-300',
    header: 'bg-slate-800/50 border-slate-500/30',
    activeDot: 'bg-slate-400',
    label: 'Slate'
  }
};

export const STICKY_COLORS: Record<string, { bg: string; text: string; border: string; dot: string; title: string }> = {
  yellow: {
    bg: 'bg-amber-200/95 text-amber-950',
    text: 'text-amber-950',
    border: 'border-amber-400',
    dot: 'bg-amber-400',
    title: 'Amarelo'
  },
  blue: {
    bg: 'bg-sky-200/95 text-sky-950',
    text: 'text-sky-950',
    border: 'border-sky-400',
    dot: 'bg-sky-400',
    title: 'Azul'
  },
  pink: {
    bg: 'bg-pink-200/95 text-pink-950',
    text: 'text-pink-950',
    border: 'border-pink-400',
    dot: 'bg-pink-400',
    title: 'Rosa'
  },
  green: {
    bg: 'bg-emerald-200/95 text-emerald-950',
    text: 'text-emerald-950',
    border: 'border-emerald-400',
    dot: 'bg-emerald-400',
    title: 'Verde'
  },
  purple: {
    bg: 'bg-purple-200/95 text-purple-950',
    text: 'text-purple-950',
    border: 'border-purple-400',
    dot: 'bg-purple-400',
    title: 'Roxo'
  }
};

// ── 🎯 CORES & SEMÂNTICA DAS ROTAS ──────────────────────────────────────────
export const ROUTE_INTENTS: Record<string, { stroke: string; label: string; markerId: string; badge: string }> = {
  conversion: { stroke: '#10b981', label: 'Conversão Direta', markerId: 'arrow-emerald', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  recovery: { stroke: '#f59e0b', label: 'Recuperação / Abandono', markerId: 'arrow-amber', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  loop: { stroke: '#a855f7', label: 'Loop / Remarketing', markerId: 'arrow-purple', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  upsell: { stroke: '#ec4899', label: 'Upsell / Downsell', markerId: 'arrow-rose', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
  neutral: { stroke: '#6366f1', label: 'Fluxo Principal', markerId: 'arrow-indigo', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' }
};

export function getNodeAppearance(node: FunnelNode) {
  if (node.subType === 'checkout') return { label: 'Pagamento', color: '#f5c66d' };
  if (['digital_delivery', 'physical_fulfillment', 'member_area', 'client_onboarding'].includes(node.subType)) return { label: 'Entrega', color: '#60c9bd' };
  if (node.type === 'traffic') return { label: 'Aquisição', color: '#7da9ed' };
  if (node.type === 'offer') return { label: 'Produto', color: '#79cfb0' };
  if (node.type === 'icp') return { label: 'Público', color: '#d8b46d' };
  if (node.type === 'page') return { label: 'Conteúdo', color: '#b39ae8' };
  if (node.type === 'cs') return { label: 'Relacionamento', color: '#df9aaf' };
  if (node.type === 'automation') return { label: 'Automação', color: '#8c9ee7' };
  if (node.subType === 'sticky_note') return { label: 'Anotação', color: '#d7ae62' };
  return { label: 'Jornada', color: '#8ca7b7' };
}

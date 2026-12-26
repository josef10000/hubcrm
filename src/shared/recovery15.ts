export const recoveryKinds = {
  notes: 'Nota pessoal',
  planning: 'Planejamento pessoal',
  supportRequests: 'Atendimento',
  leads: 'Lead',
  tags: 'Etiqueta',
  icps: 'Perfil de cliente',
  hubads_creatives: 'Criativo',
  transactionCategories: 'Categoria financeira',
  commissions: 'Comissão',
  ecommerce_store_links: 'Loja',
  tools: 'Ferramenta pessoal',
  assets: 'Bem pessoal',
  offers: 'Produto',
  offer_blueprints: 'Oferta',
  funnels: 'Funil',
  transactions: 'Lançamento empresarial',
  clients: 'Cliente e projeto',
  wikiArticles: 'Artigo',
  canvases: 'Canvas',
  production_templates: 'Modelo de produção',
  prompt_library: 'Prompt',
  enterpriseExperiments: 'Experimento',
  enterpriseScenarios: 'Simulação',
  enterpriseAutomations: 'Automação',
  okrs: 'Objetivo',
  appearance: 'Perfil de aparência',
} as const;
export type Kind = keyof typeof recoveryKinds;
export type Recoverable = { key: string; kind: Kind; name: string; at: number; until: number };
export type Change = {
  key: string;
  kind: Kind;
  actor: string;
  action: 'move' | 'restore' | 'expire';
  at: number;
};
export type BinPage = { after: string; items: Recoverable[]; more: boolean; history: Change[]; days: number };
export const recoveryDays = [7, 30, 60, 90];

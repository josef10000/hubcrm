export const services181 = {
  asaas: { label: 'Asaas', keys: ['ASAAS_API_KEY'], impact: ['Cobranças', 'Checkout', 'Assinaturas'] },
  brapi: { label: 'BRAPI', keys: ['BRAPI_TOKEN', 'BRAPI_API_KEY'], impact: ['Cotações', 'Carteira'] },
  r2: {
    label: 'Cloudflare R2',
    keys: ['R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'],
    impact: ['Envio de mídia', 'Limpeza de arquivos'],
  },
  youtube: { label: 'YouTube', keys: ['youtube'], impact: ['Pesquisa de vídeos'] },
  hubcrm: { label: 'OpenWeather', keys: ['HubCrm'], impact: ['Clima do cabeçalho', 'Meu espaço'] },
  resend: { label: 'Resend', keys: ['RESEND_API_KEY'], impact: ['Boas-vindas', 'Faturas', 'Recibos'] },
  d1: {
    label: 'Cloudflare D1',
    keys: ['HUB_JOURNEY_D1_TOKEN', 'CodexD1Vercel'],
    impact: ['Jornada do lead', 'Conversões', 'Histórico'],
  },
} as const;
export type Service181 = keyof typeof services181;
export type Row181 = {
  id: Service181;
  version: number;
  mode: 'environment' | 'dual' | 'vault';
  present: boolean;
  active: boolean;
  blocked: boolean;
  candidate: boolean;
  matches: boolean;
  tested: number;
  valid: boolean;
  lastUse: number;
  uses: number;
  expires: number;
  nextExpires: number;
  source: string;
  created: number;
  fallback: boolean;
};
export type Overview181 = {
  rows: Row181[];
  protected: string[];
  publicNames: string[];
  unused: string[];
  config: string[];
  locked: boolean;
  history: { id: string; action: string; at: number }[];
};

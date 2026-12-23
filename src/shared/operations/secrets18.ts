export const providers18 = {
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  github: 'GitHub',
  cloudflare: 'Cloudflare',
  vercel: 'Vercel',
  gemini: 'Gemini',
  groq: 'Groq',
  deepseek: 'DeepSeek',
  fish: 'Fish Audio',
  elevenlabs: 'ElevenLabs',
  opencode: 'OpenCode',
  hermes: 'Hermes',
  hetzner: 'Hetzner Storage Box',
  vps: 'VPS',
  database: 'Banco de dados',
  meta: 'Meta Ads',
  google: 'Google Ads',
  tiktok: 'TikTok',
  pinterest: 'Pinterest',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  asaas: 'Asaas',
  stripe: 'Stripe',
  mercadopago: 'Mercado Pago',
  bank: 'Banco',
  jellyfin: 'Jellyfin',
  navidrome: 'Navidrome',
  books: 'Audiobookshelf',
  tmdb: 'TMDB',
  custom: 'Personalizada',
} as const;
export type Provider18 = keyof typeof providers18;
export const caps18 = {
  models: 'Listar modelos',
  chat: 'Gerar texto',
  repos: 'Listar repositórios',
  verify: 'Verificar token',
  projects: 'Listar projetos',
} as const;
export type Cap18 = keyof typeof caps18;
export function available18(provider: string): Cap18[] {
  if (['openrouter', 'openai', 'anthropic'].includes(provider)) return ['models', 'chat'];
  if (provider === 'github') return ['repos'];
  if (provider === 'cloudflare') return ['verify'];
  if (provider === 'vercel') return ['projects'];
  return [];
}
export const types18 = [
  'API Key',
  'Bearer',
  'OAuth',
  'Usuário e senha',
  'Webhook',
  'SSH',
  'Certificado',
  'Personalizada',
] as const;
export type Config18 = {
  name: string;
  provider: Provider18;
  project: string;
  environment: 'production' | 'test';
  kind: (typeof types18)[number];
  expiresAt: number;
  budgetMicros: number;
  grants: { agentId: string; capabilities: Cap18[]; budgetMicros: number }[];
};
// timestamp ms, 0 = no expiry. USD micros, zero denies paid use. agentId is real agent or 'external' for external systems.
export type Item18 = Config18 & {
  id: string;
  version: number;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
  lastUsed: number;
  usedMicros: number;
  calls: number;
  grantsUsage: Record<string, number>;
  testedAt: number;
  valid: boolean;
};
export type Key18 = {
  id: string;
  itemId: string;
  name: string;
  agentId: string;
  capabilities: Cap18[];
  expiresAt: number;
  createdAt: number;
  lastUsed: number;
  revoked: boolean;
  usedMicros: number;
  calls: number;
};
export type Event18 = {
  at: number;
  itemId: string;
  action: string;
  actor: string;
  status: string;
  costMicros: number;
};
export type Vault18 = {
  ready: boolean;
  locked: boolean;
  items: Item18[];
  keys: Key18[];
  events: Event18[];
  month: string;
  token?: string;
  backup?: string;
  passkeys?: { id: string; name: string }[];
};
type Ref = { id: string; version: number };
export type Command18 =
  | { action: 'list' | 'lock' | 'unlock' }
  | { action: 'create'; config: Config18; secret: string }
  | ({ action: 'update'; config: Config18 } & Ref)
  | ({ action: 'rotate'; secret: string } & Ref)
  | ({ action: 'enable' | 'disable' | 'test' | 'backup' | 'delete' } & Ref)
  | { action: 'restore'; backup: string }
  | ({ action: 'portable-export'; passphrase: string } & Ref)
  | { action: 'portable-restore'; backup: string; passphrase: string }
  | ({ action: 'issue'; name: string; agentId: string; capabilities: Cap18[]; expiresAt: number } & Ref)
  | { action: 'revoke'; id: string };

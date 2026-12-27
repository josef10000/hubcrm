import { z } from 'zod';

/** Shared wire format. A new incompatible field/state requires a new contract version. */
export const OPERATIONS_CONTRACT_VERSION = '1' as const;
/** Operation budgets and reported costs use integer USD cents, separately from the financial ledger. */
export const OPERATIONS_BUDGET_CURRENCY = 'USD' as const;

export const providerIds = ['vps', 'hermes', 'opencode-go', 'evolution', 'auxiliary', 'github', 'vercel', 'n8n', 'telegram'] as const;
export const providerIdSchema = z.enum(providerIds);
export type ProviderId = z.infer<typeof providerIdSchema>;

export const toolNames = ['product.read', 'icp.read', 'funnel.read', 'commerce.read', 'office.read', 'finance.read', 'product.create_draft', 'icp.create_draft', 'funnel.create_draft', 'page.create_draft', 'idea.create', 'execution.add_note', 'coding.workspace', 'agent.delegate', 'execution.read'] as const;
export const toolNameSchema = z.enum(toolNames);
export type ToolName = z.infer<typeof toolNameSchema>;

export const agentIdSchema = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,80}$/, 'Identificador de agente inválido.');
const documentIdSchema = z.string().trim().min(1).max(200).refine(value => !value.includes('/') && value !== '.' && value !== '..', 'Identificador inválido.');
export const requestKeySchema = z.string().trim().regex(/^[a-zA-Z0-9_.:-]{1,100}$/, 'Chave de operação inválida.');
const optionalAgentId = z.union([agentIdSchema, z.literal('')]).optional();
const optionalContextId = z.union([documentIdSchema, z.literal('')]).optional();
const centsSchema = z.number().int().min(0).max(999_999_999_999);
const timeSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

/** Canonical E.164 without inferring a country code or accepting message-provider JIDs. */
export function normalizePhone(value: string): string | undefined {
  const raw = value.trim();
  if (raw.length > 40 || !/^\+?[\d\s().-]+$/.test(raw)) return undefined;
  const digits = raw.replace(/\D/g, '');
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : undefined;
}

export const phoneSchema = z.string().max(40).refine(value => normalizePhone(value) !== undefined, 'Informe o número com código do país.')
  .transform(value => normalizePhone(value)!);

/** Transport safety is enforced separately by the backend before any network request. */
export const connectionUrlSchema = z.string().trim().max(500).refine(value => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password && !url.search && !url.hash;
  } catch { return false; }
}, 'Use uma URL HTTP(S) sem credenciais, parâmetros ou fragmentos.');

/** Public metadata only. Keys/tokens must use the separate, server-owned credential operation. */
export const connectionInputSchema = z.object({
  id: providerIdSchema,
  label: z.string().trim().min(1).max(80),
  url: connectionUrlSchema.default(''),
  enabled: z.boolean().default(false),
  model: z.string().trim().max(120).default(''),
  instance: z.string().trim().max(80).regex(/^[a-zA-Z0-9_-]*$/, 'Instância inválida.').default(''),
  telegramUsers: z.array(z.string().regex(/^[1-9]\d{0,15}$/, 'Informe IDs numéricos do Telegram, um por linha.')).max(20).optional(),
  allowedNumbers: z.array(phoneSchema).max(50).default([]).transform(values => [...new Set(values)]),
  agentId: optionalAgentId,
  autoReply: z.boolean().default(false),
}).strict();
export type ConnectionInput = z.infer<typeof connectionInputSchema>;

export const connectionStatuses = ['not_configured', 'awaiting_server', 'configured', 'connected', 'error', 'disabled'] as const;
export type ConnectionStatus = typeof connectionStatuses[number];
export interface Connection extends ConnectionInput {
  status: ConnectionStatus;
  note: string;
  credentialConfigured: boolean;
  lastCheckedAtMs?: number;
  updatedAtMs?: number;
  version?: string;
}

const wallTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe um horário válido.');
export const pilotSchema = z.object({
  level: z.number().int().min(0).max(4),
  start: wallTime,
  end: wallTime,
  taskLimitCents: centsSchema,
  monthlyLimitCents: centsSchema.optional(),
  reviewTools: z.array(toolNameSchema).max(toolNames.length),
}).strict();
export type Pilot = z.infer<typeof pilotSchema>;
export const agentInputSchema = z.object({
  id: agentIdSchema,
  name: z.string().trim().min(1).max(80),
  role: z.string().trim().min(1).max(120),
  instructions: z.string().trim().max(12_000).default(''),
  enabled: z.boolean().default(false),
  provider: z.enum(['opencode-go', 'auxiliary']).default('opencode-go'),
  model: z.string().trim().max(120).default(''),
  pilot: pilotSchema.optional(),
  tools: z.array(toolNameSchema).max(toolNames.length).default([]).transform(values => [...new Set(values)]),
  officeAgentId: optionalAgentId,
  floorId: optionalAgentId,
  areaId: optionalAgentId,
}).strict();
export type AgentInput = z.infer<typeof agentInputSchema>;
export interface Agent extends AgentInput { updatedAtMs?: number }

export const policySchema = z.object({
  monthlyBudgetCents: centsSchema.default(2000),
  dailyBudgetCents: centsSchema.default(500),
  perTaskBudgetCents: centsSchema.default(100),
  maxConcurrent: z.number().int().min(1).max(5).default(1),
  maxTaskMinutes: z.number().int().min(1).max(60).default(15),
  requireReview: z.boolean().default(true),
  paused: z.boolean().default(false),
}).strict().superRefine((value, context) => {
  if (value.dailyBudgetCents > value.monthlyBudgetCents) context.addIssue({code: 'custom', path: ['dailyBudgetCents'], message: 'O limite diário deve caber no limite mensal.'});
  if (value.perTaskBudgetCents > value.dailyBudgetCents) context.addIssue({code: 'custom', path: ['perTaskBudgetCents'], message: 'O limite por tarefa deve caber no limite diário.'});
});
export type OperationsPolicy = z.infer<typeof policySchema>;
export const defaultPolicy: Readonly<OperationsPolicy> = Object.freeze(policySchema.parse({}));

export const executionKinds = ['coding', 'content', 'general'] as const;
export const executionSources = ['hub', 'chat', 'whatsapp', 'telegram'] as const;
export const executionStatuses = ['awaiting_connection', 'queued', 'running', 'awaiting_review', 'completed', 'failed', 'cancelled'] as const;
export const AUDIO_TRANSCRIPTION_INSTRUCTION = 'Transcreva o áudio desta mensagem e execute o pedido.';
export type ExecutionStatus = typeof executionStatuses[number];
export const executionInputSchema = z.object({
  requestKey: requestKeySchema,
  title: z.string().trim().min(1).max(160),
  instructions: z.string().trim().min(1).max(20_000),
  agentId: agentIdSchema,
  kind: z.enum(executionKinds).default('coding'),
  source: z.enum(executionSources).default('hub'),
  chatId: optionalContextId,
  messageId: optionalContextId,
  brandId:z.string().regex(/^[a-zA-Z0-9_-]{8,80}$/).optional(),
  contextProductId:z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/).optional(),
}).strict();
export type ExecutionInput = z.infer<typeof executionInputSchema>;

export const artifactLinkSchema = z.object({
  label: z.string().trim().min(1).max(160),
  url: z.string().trim().min(1).max(1000).refine(value => {
    if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
    catch { return false; }
  }, 'Link de resultado inválido.'),
}).strict();
export type ArtifactLink = z.infer<typeof artifactLinkSchema>;

export const sourceAudioSchema = z.object({
  url: z.string().trim().min(1).max(2000).refine(value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && !url.hash;
    } catch { return false; }
  }, 'URL de áudio inválida.'),
  mimeType: z.enum(['audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav']),
}).strict();
export type SourceAudio = z.infer<typeof sourceAudioSchema>;

/** Extract only supported HTTPS audio attachments; the backend still applies its host/DNS allowlist before download. */
export function sourceAudioFromAttachments(value: unknown): SourceAudio | undefined {
  if (!Array.isArray(value)) return undefined;
  const mimeByExtension: Record<string, SourceAudio['mimeType']> = {
    webm: 'audio/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav',
  };
  for (const attachment of value) {
    if (typeof attachment !== 'string') continue;
    try {
      const url = new URL(attachment);
      const extension = url.pathname.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
      const mimeType = extension ? mimeByExtension[extension] : undefined;
      if (!mimeType) continue;
      const parsed = sourceAudioSchema.safeParse({ url: url.toString(), mimeType });
      if (parsed.success) return parsed.data;
    } catch { /* non-URL chat attachment */ }
  }
  return undefined;
}

export const executionSchema = executionInputSchema.extend({
  id: documentIdSchema,
  status: z.enum(executionStatuses),
  attempt: z.number().int().min(0).max(100),
  createdAtMs: timeSchema,
  updatedAtMs: timeSchema,
  authorizedAtMs: timeSchema.optional(),
  authorizedVersion: timeSchema.optional(),
  startedAtMs: timeSchema.optional(),
  finishedAtMs: timeSchema.optional(),
  resultText: z.string().max(60_000).optional(),
  errorCode: z.string().max(100).optional(),
  artifactLinks: z.array(artifactLinkSchema).max(50).default([]),
  reservedCents: centsSchema.default(0),
  actualCostCents: centsSchema.optional(),
  runModel: z.string().max(120).optional(),
  runProvider: z.enum(['opencode-go','auxiliary']).optional(),
  inputTokens: z.number().int().min(0).max(1e9).optional(),
  outputTokens: z.number().int().min(0).max(1e9).optional(),
  costEstimated: z.boolean().optional(),
  /** Added by the backend from an authorized chat message; never accepted in an owner request. */
  sourceAudio: sourceAudioSchema.optional(),
  /** The backend links a delegated task to its parent after authorizing the delegating agent. */
  parentExecutionId: documentIdSchema.optional(),
}).strict();
export type Execution = z.infer<typeof executionSchema>;

/** The public execution never contains its worker lease or credential material. */
export interface ClaimedExecution {
  memoryOwnerUid?: string;
  execution: Execution;
  leaseToken: string;
  leaseExpiresAtMs: number;
  agent: Agent;
}

export const serviceHealthSchema = z.object({
  status: z.enum(['ready', 'unavailable', 'error', 'unknown']),
  version: z.string().trim().max(100).optional(),
  note: z.string().trim().max(500).optional(),
}).strict();
export const heartbeatSchema = z.object({
  workerId: agentIdSchema,
  version: z.string().trim().min(1).max(100),
  hermesVersion: z.string().trim().max(100).optional(),
  services: z.record(z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/), serviceHealthSchema).optional(),
  host: z.object({
    cpuPercent: z.number().min(0).max(100).optional(),
    memoryUsedMB: z.number().min(0).max(1_000_000_000).optional(),
    diskUsedMB: z.number().min(0).max(1_000_000_000_000).optional(),
    uptimeSeconds: z.number().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  }).strict().optional(),
}).strict();
export type HeartbeatInput = z.infer<typeof heartbeatSchema>;

const leaseTokenSchema = z.string().min(16).max(256);
export const executionResultSchema = z.object({
  executionId: documentIdSchema,
  leaseToken: leaseTokenSchema,
  status: z.enum(['completed', 'failed']),
  resultText: z.string().max(60_000).default(''),
  costCents: centsSchema.optional(),
  inputTokens: z.number().int().min(0).max(1e9).optional(),
  outputTokens: z.number().int().min(0).max(1e9).optional(),
  artifactLinks: z.array(artifactLinkSchema).max(50).default([]),
  errorCode: z.string().trim().max(100).optional(),
}).strict();
export type ExecutionResultInput = z.infer<typeof executionResultSchema>;

export const runtimeToolCallSchema = z.object({
  executionId: documentIdSchema,
  leaseToken: leaseTokenSchema,
  toolName: toolNameSchema,
  args: z.record(z.string().max(100), z.unknown()).refine(value => {
    try { return JSON.stringify(value).length <= 60_000; } catch { return false; }
  }, 'Os argumentos da ferramenta excedem o limite.'),
  idempotencyKey: requestKeySchema,
}).strict();
export type RuntimeToolCallInput = z.infer<typeof runtimeToolCallSchema>;

export interface OperationsUsage {
  agents?: import('./agentBudget').AgentLedger;
  month: string;
  day: string;
  monthlySpentCents: number;
  monthlyReservedCents: number;
  dailySpentCents: number;
  dailyReservedCents: number;
}
export interface OperationsServerState {
  expiresSoon?:number;
  encryptionReady: boolean;
  allowedHostsConfigured: boolean;
  contractVersion: typeof OPERATIONS_CONTRACT_VERSION;
}
export interface OfficeAgentReference {
  id: string;
  name: string;
  role: string;
  floorId?: string;
  areaId?: string;
}
export interface RuntimeHealth extends HeartbeatInput { lastSeenAtMs: number }
export interface Overview {
  connections: Connection[];
  agents: Agent[];
  executions: Execution[];
  policy: OperationsPolicy;
  usage: OperationsUsage;
  server: OperationsServerState;
  officeAgents?: OfficeAgentReference[];
  runtime?: RuntimeHealth | null;
  events?: Array<{ id: string; action: string; entityId: string; detail: string; atMs: number }>;
}

export interface OperationsSnapshot extends Overview { readAtMs: number }

export type OperationsPulse =
  | { reload: true }
  | {
    reload: false;
    readAtMs: number;
    runtime: RuntimeHealth | null;
    executions: Execution[];
    events: NonNullable<Overview['events']>;
    usage?: OperationsUsage;
  };

const transitions: Readonly<Record<ExecutionStatus, readonly ExecutionStatus[]>> = {
  awaiting_connection: ['queued', 'cancelled'],
  queued: ['running', 'awaiting_connection', 'cancelled'],
  running: ['awaiting_review', 'completed', 'failed', 'cancelled'],
  awaiting_review: ['completed', 'failed', 'cancelled'],
  completed: [],
  failed: ['queued', 'awaiting_connection', 'cancelled'],
  cancelled: ['queued', 'awaiting_connection'],
};

export function canTransitionExecution(from: ExecutionStatus, to: ExecutionStatus): boolean {
  return from !== to && transitions[from].includes(to);
}

export function isTerminalExecution(status: ExecutionStatus): boolean {
  return ['completed', 'failed', 'cancelled'].includes(status);
}

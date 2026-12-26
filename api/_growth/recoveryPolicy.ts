import { recoveryKinds, type Kind } from '../../src/shared/recovery15.js';
import { OperationsError } from '../_operations/errors.js';

const permissions: Record<Kind, string[]> = {
  notes: [],
  planning: [],
  supportRequests: ['MANAGE_SUPPORT'],
  leads: ['MANAGE_LEADS'],
  tags: ['MANAGE_CLIENTS', 'MANAGE_LEADS'],
  icps: ['MANAGE_CLIENTS', 'MANAGE_LEADS'],
  hubads_creatives: ['MANAGE_CLIENTS', 'MANAGE_LEADS'],
  transactionCategories: ['MANAGE_FINANCE'],
  commissions: ['MANAGE_FINANCE'],
  ecommerce_store_links: ['MANAGE_SETTINGS'],
  tools: [],
  assets: [],
  offers: ['MANAGE_CLIENTS'],
  offer_blueprints: ['MANAGE_CLIENTS'],
  funnels: ['internal'],
  transactions: ['MANAGE_FINANCE'],
  clients: ['MANAGE_CLIENTS'],
  wikiArticles: ['MANAGE_WIKI'],
  canvases: ['internal'],
  production_templates: ['MANAGE_TEAM', 'MANAGE_SETTINGS'],
  prompt_library: ['MANAGE_TEAM', 'MANAGE_SETTINGS'],
  enterpriseExperiments: [],
  enterpriseScenarios: [],
  enterpriseAutomations: [],
  okrs: [],
  appearance: ['internal'],
};
export function kindOf(value: unknown): Kind {
  if (typeof value !== 'string' || !Object.hasOwn(recoveryKinds, value))
    throw new OperationsError(400, 'invalid_kind', 'Tipo indisponível.');
  return value as Kind;
}
export function canMove(kind: Kind, grants: unknown) {
  return permissions[kind].some((p) => p === 'internal' || (Array.isArray(grants) && grants.includes(p)));
}
export function checkSource(kind: Kind, data: Record<string, unknown>, version: unknown) {
  if (kind === 'planning' && data.kind === 'distribution')
    throw new OperationsError(403, 'kind', 'Distribuições não podem ser excluídas.');
  if (kind === 'enterpriseAutomations' && (data.enabled !== false || version !== data.revision))
    throw new OperationsError(409, 'active', 'Pause o fluxo, salve e recarregue antes de remover.');
  if ((kind === 'enterpriseExperiments' || kind === 'enterpriseScenarios') && data.version !== version)
    throw new OperationsError(409, 'version', 'O registro mudou. Recarregue a página.');
}
export function checkRestore(until: number, now: number, exists: boolean) {
  if (!Number.isFinite(until) || until <= now)
    throw new OperationsError(410, 'expired', 'O prazo de recuperação terminou.');
  if (exists)
    throw new OperationsError(
      409,
      'conflict',
      'Já existe um registro com esse identificador. Nada foi substituído.',
    );
}

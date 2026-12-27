import {visibleTo} from '@/shared/articleAccess';
export {visibleTo};
import type { WikiArticle, WikiCategory } from '@/types';

export const topics: WikiCategory[] = [
  'Operação',
  'Vendas',
  'Técnico',
  'Atendimento',
  'Suporte',
  'RH',
  'Geral',
  'Manuais',
  'Estratégias',
  'Marca',
  'Recuperação',
  'Sistema',
];

// The future bridge must also authenticate the service and enforce organization and reader permissions.
export function eligibleForDavinci(article: Partial<WikiArticle>) {
  return article.agentRead === true && !article.allowedRoles?.length && !article.allowedUserIds?.length;
}

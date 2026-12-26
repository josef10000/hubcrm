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

export function visibleTo(article: Partial<WikiArticle>, uid?: string, role?: string, admin = false) {
  const { allowedRoles: roles = [], allowedUserIds: users = [] } = article;
  return (
    admin ||
    (!roles.length && !users.length) ||
    (!!uid && users.includes(uid)) ||
    (!!role && roles.some((r) => (typeof r === 'string' ? r : r.id) === role))
  );
}

// The future bridge must also authenticate the service and enforce organization and reader permissions.
export function eligibleForDavinci(article: Partial<WikiArticle>) {
  return article.agentRead === true && !article.allowedRoles?.length && !article.allowedUserIds?.length;
}

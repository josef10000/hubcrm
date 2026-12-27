import type { WikiArticle } from '@/types';
export function visibleTo(article: Partial<WikiArticle>, uid?: string, role?: string, admin = false) {
  const { allowedRoles: roles = [], allowedUserIds: users = [] } = article;
  return (
    admin ||
    (!roles.length && !users.length) ||
    (!!uid && users.includes(uid)) ||
    (!!role && roles.some((r) => (typeof r === 'string' ? r : r.id) === role))
  );
}

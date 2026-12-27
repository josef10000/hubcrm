import { useState, useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getDocs, collection, query, startAfter, limit, orderBy, documentId } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { visibleTo } from '../articleAccess';
const sources = [
  ['notes', 'Nota', '/workspace?tab=notes&item='],
  ['ideas', 'Ideia', '/ideas-studio?ideaId='],
  ['funnels', 'Funil', '/funnels/'],
  ['wikiArticles', 'Documento', '/wiki?article='],
  ['icps', 'Público', '/icp?icpId='],
  ['ecommerce_products', 'Produto físico', '/ecommerce?tab=catalog&productId='],
];
export function useCatalog188(active: boolean, role?: string) {
  const [ready, set] = useState(false);
  const { orgId, uid, can } = useOrgQueryScope();
  useEffect(() => {
    if (!active) {
      set(false);
      return;
    }
    const t = setTimeout(() => set(true), 350);
    return () => clearTimeout(t);
  }, [active]);
  const allowed = sources.filter(([id]) =>
    id === 'icps'
      ? can('MANAGE_LEADS') || can('MANAGE_CLIENTS')
      : id !== 'ecommerce_products' || can('MANAGE_SETTINGS'),
  );
  const admin = can('MANAGE_WIKI');
  return useInfiniteQuery({
    queryKey: ['catalog188', orgId, uid, role, admin, allowed.map((a) => a[0])],
    enabled: !!(active && ready && orgId && uid),
    staleTime: 120000,
    gcTime: 180000,
    retry: false,
    initialPageParam: allowed.map(() => '' as string | null),
    queryFn: async ({ pageParam }) =>
      Promise.all(
        allowed.map(async ([id, kind, path], i) => {
          const cursor = pageParam[i];
          if (cursor === null) return { next: null, items: [] };
          try {
            const snap = await getDocs(
              query(
                id === 'notes'
                  ? collection(db, 'profiles', uid!, 'notes')
                  : collection(db, 'organizations', orgId!, id),
                orderBy(documentId()),
                ...(cursor ? [startAfter(cursor)] : []),
                limit(20),
              ),
            );
            const items = snap.docs.flatMap((doc) => {
              const d = doc.data();
              if (id === 'notes' && doc.id === 'space-data') {
                if (d.spaceVersion !== 22) return [];
                return [
                  ['tasks', 'tasks', 'Tarefa'],
                  ['goals', 'goals', 'Meta'],
                  ['books', 'library', 'Livro'],
                ].flatMap(([key, tab, kind]) =>
                  (Array.isArray(d[key]) ? d[key] : [])
                    .filter((item) => item?.id && !item.trashedAt && (item.title || item.label))
                    .map((item) => ({
                      name: String(item.title || item.label),
                      id: key + item.id,
                      path: '/workspace?tab=' + tab + '&item=' + encodeURIComponent(item.id),
                      newTab: false,
                      description: kind,
                      shortcut: kind,
                      keywords: [item.author, item.description, item.category].join(' '),
                    })),
                );
              }
              if (
                d.deletedAt ||
                d.trashedAt ||
                d.isDeleted ||
                (id === 'wikiArticles' && !visibleTo(d, uid, role, admin))
              )
                return [];
              const name = d.title || d.name || d.label || (id === 'notes' ? 'Nota sem título' : '');
              if (!name || typeof name !== 'string') return [];
              return [
                {
                  name,
                  id: id + doc.id,
                  path: path + encodeURIComponent(doc.id),
                  newTab: id === 'ideas',
                  description: kind,
                  shortcut: kind,
                  keywords: [doc.id, d.sku, d.category, d.description, d.summary, d.tags, d.content, d.body]
                    .flat()
                    .filter((x) => typeof x === 'string')
                    .join(' '),
                },
              ];
            });
            return { items, next: snap.size === 20 ? snap.docs[19].id : null };
          } catch {
            return { next: null, items: [], failed: true };
          }
        }),
      ),
    getNextPageParam: (last) => (last.some((p) => p.next) ? last.map((p) => p.next) : undefined),
  });
}

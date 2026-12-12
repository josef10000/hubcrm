import { useEffect } from 'react';
import { skipToken, hashKey, useQuery, useQueryClient, QueryClient, QueryKey, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import { onSnapshot, Query, DocumentReference, DocumentSnapshot, QuerySnapshot, FirestoreError } from 'firebase/firestore';
import { Logger } from '@/lib/logger';

interface RealtimeSubscription {
  subscribers: number;
  stop: () => void;
}

const subscriptions = new WeakMap<QueryClient, Map<string, RealtimeSubscription>>();

function retainSubscription(queryClient: QueryClient, key: string, start: () => () => void) {
  let active = subscriptions.get(queryClient);
  if (!active) {
    active = new Map();
    subscriptions.set(queryClient, active);
  }

  const subscription = active.get(key) ?? { subscribers: 0, stop: start() };
  subscription.subscribers += 1;
  active.set(key, subscription);

  return () => {
    subscription.subscribers -= 1;
    if (subscription.subscribers === 0) {
      subscription.stop();
      active.delete(key);
    }
  };
}

/**
 * Hook para buscar dados do Firestore mantendo a sincronização em tempo real via onSnapshot
 * 
 * @param queryKey Chave do React Query
 * @param query Instância da query do Firestore (ex: `query(collection(db, 'users'))`)
 * @param options Opções adicionais do React Query
 */
export function useFirestoreQuery<T>(
  queryKey: QueryKey,
  query: Query | null,
  options?: Omit<UseQueryOptions<T[], Error>, 'queryKey' | 'queryFn'>
): UseQueryResult<T[], Error> {
  const queryClient = useQueryClient();
  const key = hashKey(queryKey);
  const enabled = Boolean(query) && options?.enabled !== false;

  useEffect(() => {
    if (!query || !enabled) return;
    return retainSubscription(queryClient, key, () => onSnapshot(
      query, { includeMetadataChanges: true },
      (snapshot: QuerySnapshot) => {
        if (snapshot.metadata.fromCache && snapshot.empty) return;
        const data = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        })) as T[];

        // Injeta os dados no cache do React Query magicamente
        queryClient.setQueryData(queryKey, data);
      },
      (error: FirestoreError) => {
        Logger.error(`[ReactQuery] Error on query ${queryKey.join('-')}:`, error);
        const entry = queryClient.getQueryCache().find({ queryKey, exact: true });
        entry?.setState({ data: undefined, error, status: 'error', errorUpdatedAt: Date.now(), fetchStatus: 'idle' });
      }
    ));
  }, [key, query, queryClient, enabled]);

  // Only the first snapshot can establish whether the collection is empty.
  const result = useQuery<T[], Error>({
    queryKey, queryFn: skipToken, ...options, enabled: false, staleTime: Infinity,
  });
  return { ...result, isLoading: enabled && result.isPending } as UseQueryResult<T[], Error>;

}

/**
 * Hook para buscar UM documento do Firestore em tempo real
 */
export function useFirestoreDocument<T>(
  queryKey: QueryKey,
  docRef: DocumentReference | null,
  options?: Omit<UseQueryOptions<T | null, Error>, 'queryKey' | 'queryFn'>
): UseQueryResult<T | null, Error> {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!docRef) return;

    Logger.info(`[ReactQuery] Subscribing to document: ${queryKey.join('-')}`);

    const unsub = onSnapshot(
      docRef,
      (snapshot: DocumentSnapshot) => {
        if (snapshot.exists()) {
          const data = { ...snapshot.data(), id: snapshot.id } as T;
          queryClient.setQueryData(queryKey, data);
        } else {
          queryClient.setQueryData(queryKey, null);
        }
      },
      (error: FirestoreError) => {
        Logger.error(`[ReactQuery] Error on document ${queryKey.join('-')}:`, error);
      }
    );

    return () => {
      Logger.info(`[ReactQuery] Unsubscribing from document: ${queryKey.join('-')}`);
      unsub();
    };
  }, [queryKey.join('-'), queryClient]);

  return useQuery({
    queryKey,
    queryFn: async () => {
      return queryClient.getQueryData<T | null>(queryKey) || null;
    },
    ...options,
    staleTime: Infinity,
  });
}

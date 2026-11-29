import { useMemo } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFirestoreQuery } from '../useFirestoreRealtime';
import { useOrgQueryScope } from './useOrgQueryScope';
import { Offer, Tag, UserProfile } from '@/types';
import { CustomRole } from '@/constants/permissions';

export function useOffers() {
  const { orgId, uid, can } = useOrgQueryScope();
  const canRead = can('MANAGE_CLIENTS');
  
  const firestoreQuery = useMemo(() => {
    if (!orgId || !canRead) return null;
    return collection(db, 'organizations', orgId, 'offers');
  }, [orgId, canRead]);

  const queryResult = useFirestoreQuery<Offer>(
    ['offers', orgId, uid, canRead],
    firestoreQuery,
    { enabled: !!firestoreQuery }
  );

  const sortedData = useMemo(() => {
    return (queryResult.data || []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [queryResult.data]);

  return {
    ...queryResult,
    data: sortedData
  };
}

export function useTags() {
  const { orgId, uid, can } = useOrgQueryScope();
  const canRead = can('MANAGE_CLIENTS') || can('MANAGE_LEADS');
  
  const firestoreQuery = useMemo(() => {
    if (!orgId || !canRead) return null;
    return query(
      collection(db, 'organizations', orgId, 'tags'),
      orderBy('name')
    );
  }, [orgId, canRead]);

  return useFirestoreQuery<Tag>(
    ['tags', orgId, uid, canRead],
    firestoreQuery,
    { enabled: !!firestoreQuery }
  );
}

export function useTeamProfiles() {
  const { orgId, uid } = useOrgQueryScope();
  
  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(
      collection(db, 'profiles'),
      where('orgId', '==', orgId)
    );
  }, [orgId]);

  return useFirestoreQuery<UserProfile>(
    ['teamProfiles', orgId, uid],
    firestoreQuery,
    { enabled: !!orgId }
  );
}

export function useOrgRoles() {
  const { orgId, uid } = useOrgQueryScope();
  
  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(
      collection(db, 'organizations', orgId, 'roles')
    );
  }, [orgId]);

  return useFirestoreQuery<CustomRole>(
    ['orgRoles', orgId, uid],
    firestoreQuery,
    { enabled: !!orgId }
  );
}

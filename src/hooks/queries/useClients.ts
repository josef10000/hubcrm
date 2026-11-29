import { useMemo } from 'react';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFirestoreQuery } from '../useFirestoreRealtime';
import { useOrgQueryScope } from './useOrgQueryScope';
import { Client, Lead } from '@/types';

const newestLeadsFirst = (leads: Lead[]) => leads.slice().sort((a, b) => b.createdAt - a.createdAt);

export function useClients() {
  const { orgId, uid, can } = useOrgQueryScope();
  const canListAll = can('MANAGE_CLIENTS');

  const firestoreQuery = useMemo(() => {
    if (!orgId || !uid) return null;
    const clients = collection(db, 'organizations', orgId, 'clients');
    return canListAll ? clients : query(clients, where('assignedTo', '==', uid));
  }, [orgId, uid, canListAll]);

  return useFirestoreQuery<Client>(
    ['clients', orgId, uid, canListAll],
    firestoreQuery,
    { enabled: !!firestoreQuery }
  );
}

export function useLeads() {
  const { orgId, uid, can } = useOrgQueryScope();
  const canListAll = can('MANAGE_LEADS');
  
  const firestoreQuery = useMemo(() => {
    if (!orgId || !uid) return null;
    const leads = collection(db, 'organizations', orgId, 'leads');
    const byDate = orderBy('createdAt', 'desc');
    return canListAll ? query(leads, byDate) : query(leads, where('assignedTo', '==', uid));
  }, [orgId, uid, canListAll]);

  return useFirestoreQuery<Lead>(
    ['leads', orgId, uid, canListAll],
    firestoreQuery,
    { enabled: !!firestoreQuery, select: newestLeadsFirst }
  );
}

import { useMemo } from 'react';
import { collection, query, orderBy, or, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFirestoreQuery } from '../useFirestoreRealtime';
import { useCRMStore } from '@/store/useCRMStore';
import { useAuth } from '@auth';
import { usePermissions } from '@auth';
import type { Budget, CommissionEntry, Transaction, TransactionCategory } from '@/types';

export function useCommissions(enabled = true) {
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const orgId = useCRMStore((state) => state.effectiveOrgId);
  const canRead = enabled && !!user && hasPermission('MANAGE_FINANCE');

  const firestoreQuery = useMemo(() => {
    if (!canRead || !orgId) return null;
    return query(collection(db, 'organizations', orgId, 'commissions'), orderBy('date', 'desc'));
  }, [canRead, orgId]);

  return useFirestoreQuery<CommissionEntry>(
    ['commissions', orgId, user?.uid, canRead],
    firestoreQuery,
    { enabled: firestoreQuery !== null },
  );
}

export function useTransactions(enabled = true, since?: number) {
  const orgId = useCRMStore(state => state.effectiveOrgId);
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const canRead = enabled && !!user && hasPermission('MANAGE_FINANCE');
  const source = useMemo(() => {
    if (!orgId || !canRead) return null;
    const ref = collection(db, 'organizations', orgId, 'transactions');
    return since ? query(ref, or(where('date', '>=', since), where('paymentDate', '>=', since)))
      : query(ref, orderBy('date', 'desc'));
  }, [orgId, canRead, since]);
  return useFirestoreQuery<Transaction>(['transactions', orgId, user?.uid, canRead, since], source);
}

export function useTransactionCategories() {
  const orgId = useCRMStore((state) => state.effectiveOrgId);

  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(collection(db, 'organizations', orgId, 'transactionCategories'));
  }, [orgId]);

  return useFirestoreQuery<TransactionCategory>(
    ['transactionCategories', orgId],
    firestoreQuery,
    { enabled: !!orgId }
  );
}

export function useBudgets() {
  const orgId = useCRMStore((state) => state.effectiveOrgId);

  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(collection(db, 'organizations', orgId, 'budgets'));
  }, [orgId]);

  return useFirestoreQuery<Budget>(
    ['budgets', orgId],
    firestoreQuery,
    { enabled: !!orgId }
  );
}

export function useCashflowProjections() {
  const orgId = useCRMStore((state) => state.effectiveOrgId);

  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(
      collection(db, 'organizations', orgId, 'cashflow_projections'),
      orderBy('month', 'asc')
    );
  }, [orgId]);

  return useFirestoreQuery<any>(
    ['cashflow_projections', orgId],
    firestoreQuery,
    { enabled: !!orgId }
  );
}

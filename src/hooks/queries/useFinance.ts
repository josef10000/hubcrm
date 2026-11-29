import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFirestoreQuery } from '../useFirestoreRealtime';
import { useCRMStore } from '@/store/useCRMStore';
import { useAuth } from '@auth/contexts/AuthContext';
import { usePermissions } from '@auth/hooks/usePermissions';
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

export function useTransactions() {
  const orgId = useCRMStore((state) => state.effectiveOrgId);

  const firestoreQuery = useMemo(() => {
    if (!orgId) return null;
    return query(
      collection(db, 'organizations', orgId, 'transactions'),
      orderBy('date', 'desc')
    );
  }, [orgId]);

  return useFirestoreQuery<Transaction>(
    ['transactions', orgId],
    firestoreQuery,
    { enabled: !!orgId }
  );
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

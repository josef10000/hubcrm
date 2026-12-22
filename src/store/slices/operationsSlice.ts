import { moveToTrash } from '@/shared/growth/recoveryClient';
import { StateCreator } from 'zustand';
import { 
  collection, doc, setDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { UserProfile, OnboardingQuestion, Objective } from '@/types';
import { CustomRole } from '@/constants/permissions';
import { CRMStoreState } from '../types';

export interface OperationsSlice {
  teamProfiles: UserProfile[];
  orgRoles: CustomRole[];
  onboardingQuestions: OnboardingQuestion[];
  okrs: Objective[];
  
  // Metas da operação
  handleSaveObjective: (objective: Partial<Objective>) => Promise<void>;
  handleDeleteObjective: (id: string) => Promise<void>;
}

export const createOperationsSlice: StateCreator<
  CRMStoreState,
  [],
  [],
  OperationsSlice
> = (set, get) => ({
  teamProfiles: [],
  orgRoles: [],
  onboardingQuestions: [],
  okrs: [],

  handleSaveObjective: async (objective) => {
    const orgId = get().effectiveOrgId;
    if (!orgId) return;
    try {
      const id = objective.id || doc(collection(db, 'organizations', orgId, 'okrs')).id;
      await setDoc(doc(db, 'organizations', orgId, 'okrs', id), {
        ...objective,
        id,
        createdAt: objective.createdAt || Date.now(),
        updatedAt: Date.now()
      }, { merge: true });
      toast.success('OKR salvo com sucesso!');
    } catch (err) {
      console.error("[OperationsSlice] Error saving OKR:", err);
      toast.error('Erro ao salvar OKR');
    }
  },

  handleDeleteObjective: async (id) => {
    const orgId = get().effectiveOrgId;
    if (!orgId) return;
    try {
      await moveToTrash(orgId, 'okrs', id);
      toast.success('OKR removido.');
    } catch (err) {
      console.error("[OperationsSlice] Error deleting OKR:", err);
    }
  },
});

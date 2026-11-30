import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import type { AIPrompt, ProductionTemplate } from '../components/productionTemplateTypes';

/** Owns the lifetime of catalog subscriptions; editing stays in the production screen. */
export function useProductionCatalog(effectiveOrgId: string | null | undefined) {
  // Estados de dados
  const [templates, setTemplates] = useState<ProductionTemplate[]>([]);
  const [prompts, setPrompts] = useState<AIPrompt[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [loadingPrompts, setLoadingPrompts] = useState(true);

  // 1. Escuta templates do Firestore
  useEffect(() => {
    if (!effectiveOrgId) return;

    const templatesRef = collection(db, 'organizations', effectiveOrgId, 'production_templates');
    const q = query(templatesRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ProductionTemplate[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as ProductionTemplate);
      });
      setTemplates(list);
      setLoadingTemplates(false);
    }, (error) => {
      console.error("Erro ao carregar templates:", error);
      toast.error("Erro ao carregar os templates.");
      setLoadingTemplates(false);
    });

    return () => unsubscribe();
  }, [effectiveOrgId]);

  // 2. Escuta biblioteca de prompts do Firestore
  useEffect(() => {
    if (!effectiveOrgId) return;

    const promptsRef = collection(db, 'organizations', effectiveOrgId, 'prompt_library');
    const q = query(promptsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: AIPrompt[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as AIPrompt);
      });
      setPrompts(list);
      setLoadingPrompts(false);
    }, (error) => {
      console.error("Erro ao carregar biblioteca de prompts:", error);
      toast.error("Erro ao carregar biblioteca de prompts.");
      setLoadingPrompts(false);
    });

    return () => unsubscribe();
  }, [effectiveOrgId]);

  return { templates, prompts, loadingTemplates, loadingPrompts };
}

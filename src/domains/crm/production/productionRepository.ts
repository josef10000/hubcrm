import { moveToTrash } from '@/shared/growth/recoveryClient';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ProductionTemplate, AIPrompt } from '../components/productionTemplateTypes';
export async function saveProductionTemplate(orgId: string, draft: Partial<ProductionTemplate>) {
  const data = { niche: draft.niche, type: draft.type || 'Landing Page', colors: draft.colors || ['#3b82f6'], previewImageUrl: draft.previewImageUrl || '', htmlContent: draft.htmlContent, customVariables: draft.customVariables || [], updatedAt: Date.now() };
  if (draft.id) await updateDoc(doc(db,'organizations',orgId,'production_templates',draft.id),data);
  else await addDoc(collection(db,'organizations',orgId,'production_templates'),{...data,createdAt:Date.now()});
}
export async function saveProductionPrompt(orgId: string, draft: Partial<AIPrompt>) {
  const data = {name:draft.name,content:draft.content};
  if (draft.id) await updateDoc(doc(db,'organizations',orgId,'prompt_library',draft.id),data);
  else await addDoc(collection(db,'organizations',orgId,'prompt_library'),{...data,createdAt:Date.now()});
}
export const deleteProductionTemplate = (orgId: string, id: string) => moveToTrash(orgId, 'production_templates', id);
export const deleteProductionPrompt = (orgId: string, id: string) => moveToTrash(orgId, 'prompt_library', id);

import { StateCreator } from 'zustand';
import { z } from 'zod';
import { CRMStoreState } from '../types';
import type { ClientStage, OnboardingQuestion } from '@/types';


const preferenceText = z.string().catch('').default('');
const stageSchema = z.object({
  id: z.string(),
  name: z.string(),
  completed: z.boolean().catch(false).default(false),
  approvedAt: z.number().nullable().optional(),
  link: z.string().optional(),
  description: z.string().optional(),
});
const onboardingQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  type: z.enum(['text', 'textarea', 'select', 'file']),
  options: z.string().optional(),
  required: z.boolean().catch(false).default(false),
});

function preferenceList<Schema extends z.ZodType>(schema: Schema) {
  return z.array(z.unknown()).catch([]).default([]).transform((entries) => entries.flatMap((entry) => {
    const result = schema.safeParse(entry);
    return result.success ? [result.data] : [];
  }));
}

export const churnRiskDaysSchema = z.number().int().min(1).max(90).catch(30).default(30);

const storedPreferencesSchema = z.object({
  churnRiskDays: churnRiskDaysSchema,
  defaultStages: preferenceList(stageSchema),
  checkoutTitle: preferenceText,
  checkoutDescription: preferenceText,
  csatTitle: preferenceText,
  csatQuestion: preferenceText,
  beginnerGuideArticleId: preferenceText,
  onboardingQuestions: preferenceList(onboardingQuestionSchema),
});

export function parseOrganizationPreferences(value: unknown) {
  const result = storedPreferencesSchema.safeParse(value);
  return result.success ? result.data : storedPreferencesSchema.parse({});
}

export interface PreferencesSlice {
  defaultStages: ClientStage[];
  checkoutTitle: string;
  checkoutDescription: string;
  csatTitle: string;
  csatQuestion: string;
  setChurnRiskDays: (days: number) => void;
  beginnerGuideArticleId: string;
  onboardingQuestions: OnboardingQuestion[];

  setDefaultStages: (stages: ClientStage[]) => void;
  setCheckoutTitle: (title: string) => void;
  setCheckoutDescription: (description: string) => void;
  setCsatTitle: (title: string) => void;
  setCsatQuestion: (question: string) => void;
  setBeginnerGuideArticleId: (id: string) => void;
  setOnboardingQuestions: (questions: OnboardingQuestion[]) => void;
}

export const createPreferencesSlice: StateCreator<
  CRMStoreState,
  [],
  [],
  PreferencesSlice
> = (set) => ({
  defaultStages: [],
  checkoutTitle: '',
  checkoutDescription: '',
  csatTitle: '',
  csatQuestion: '',
  beginnerGuideArticleId: '',
  onboardingQuestions: [],

  setDefaultStages: (defaultStages) => set({ defaultStages }),
  setCheckoutTitle: (checkoutTitle) => set({ checkoutTitle }),
  setCheckoutDescription: (checkoutDescription) => set({ checkoutDescription }),
  setCsatTitle: (csatTitle) => set({ csatTitle }),
  setCsatQuestion: (csatQuestion) => set({ csatQuestion }),
  setChurnRiskDays: (churnRiskDays) => set({ churnRiskDays }),
  setBeginnerGuideArticleId: (beginnerGuideArticleId) => set({ beginnerGuideArticleId }),
  setOnboardingQuestions: (onboardingQuestions) => set({ onboardingQuestions }),
});

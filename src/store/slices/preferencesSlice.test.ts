import { describe, expect, it } from 'vitest';
import { parseOrganizationPreferences } from './preferencesSlice';

describe('organização das preferências do CRM', () => {
  it('não aceita campos de outros módulos nem substitui ações da store', () => {
    const preferences = parseOrganizationPreferences({
      checkoutTitle: 'Pagamento',
      currentUserId: 'outra-conta',
      setCheckoutTitle: 'não é uma ação',
      asaasApiKey: 'não pertence ao estado do CRM',
    });

    expect(preferences.checkoutTitle).toBe('Pagamento');
    expect(preferences).not.toHaveProperty('currentUserId');
    expect(preferences).not.toHaveProperty('setCheckoutTitle');
    expect(preferences).not.toHaveProperty('asaasApiKey');
  });

  it('preserva etapas antigas válidas e normaliza frequências e prazos inválidos', () => {
    const preferences = parseOrganizationPreferences({
      churnRiskDays: -1,
      enpsFrequency: 'anual',
      defaultStages: [{ id: 'etapa-1', name: 'Briefing' }, { id: 2 }],
      softSkillsPool: ['Comunicação', false],
    });

    expect(preferences.churnRiskDays).toBe(30);
    expect(preferences.enpsFrequency).toBe('mensal');
    expect(preferences.defaultStages).toEqual([{ id: 'etapa-1', name: 'Briefing', completed: false }]);
    expect(preferences.softSkillsPool).toEqual(['Comunicação']);
  });
});

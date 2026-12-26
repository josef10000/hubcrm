import { Client } from '@/types';

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const getSetupPrice = (plan?: string, client?: Partial<Client>) => {
  if (client?.isCourtesy) return 0;
  if (client?.setupPrice !== undefined) return client.setupPrice;
  if (client?.customSetupPrice !== undefined) return client.customSetupPrice;
  
  // Dynamic defaults based on common plans
  if (plan === 'Profissional') return 7500;
  if (plan === 'Ecossistema Essencial') return 2500;
  
  return 2500; // Final fallback
};

export const getPlanPrice = (plan?: string, billingCycle?: string, client?: Partial<Client> | number, customSetupPrice?: number) => {
  // Se for VIP / Cortesia, o valor é 0 automático!
  if (client && typeof client === 'object' && client.isCourtesy) {
    return 0;
  }

  let finalMonthlyPrice: number = 0;
  let finalSetupPrice: number = 0;

  if (typeof client === 'number') {
    finalMonthlyPrice = client;
    finalSetupPrice = customSetupPrice !== undefined ? Number(customSetupPrice) : getSetupPrice(plan);
  } else {
    // Priority 1: Explicit planPrice or customMonthlyPrice in client record
    if (client?.customMonthlyPrice != null) {
      finalMonthlyPrice = Number(client.customMonthlyPrice);
    } else if (client?.planPrice != null) {
      finalMonthlyPrice = Number(client.planPrice);
    } else {
      // Priority 2: Fallback to hardcoded defaults for standard plans
      if (plan === 'Profissional') finalMonthlyPrice = 897;
      else if (plan?.includes('Essencial')) finalMonthlyPrice = 397;
      else if (plan?.includes('Start')) finalMonthlyPrice = 97;
      else if (plan?.includes('Pro')) finalMonthlyPrice = 150;
      else finalMonthlyPrice = 0;
    }

    // Priority 1: Explicit setupPrice in client record
    if (client?.customSetupPrice != null) {
      finalSetupPrice = Number(client.customSetupPrice);
    } else if (client?.setupPrice != null) {
      finalSetupPrice = Number(client.setupPrice);
    } else {
      finalSetupPrice = getSetupPrice(plan, client);
    }
  }

  // Calculate total based on billing cycle
  if (billingCycle === 'YEARLY') {
    // Yearly discount: 12 months for the price of 9 + Setup
    return finalSetupPrice + (finalMonthlyPrice * 9);
  }
  
  return finalMonthlyPrice;
};

// Honor a previously recorded monthly discount without scanning unrelated clients.
export function contractedPrice(client: Client) {
  const base = getPlanPrice(client.plan, client.billingCycle, client);
  const saved = Number(client.currentDiscount);
  if (client.billingCycle === 'YEARLY' || client.isCombo || !Number.isFinite(saved)) return base;
  return base - Math.min(base * 0.5, Math.max(0, saved));
}

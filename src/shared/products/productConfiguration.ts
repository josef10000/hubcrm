import type { ProductConfiguration } from '../../../shared/types';

export const productKindLabels: Record<ProductConfiguration['kind'], string> = {
  digital: 'Produto digital', course: 'Curso', software: 'Software', micro_saas: 'Micro SaaS', other: 'Outro produto',
};

export function defaultProductConfiguration(): ProductConfiguration {
  return {
    kind: 'digital', salesPageUrl: '', appUrl: '', externalCheckoutUrl: '', thankYouUrl: '', supportUrl: '',
    deliveryUrl: '', instructions: '', planName: '', businessNiche: '', billingInterval: 'monthly',
    deliveryMethod: 'manual', integrationKey: '', linkedFunnelId: '', materials: [],
  };
}

export function safeProductUrl(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

export function normalizeProductConfiguration(value: unknown): ProductConfiguration {
  const defaults = defaultProductConfiguration();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const input = value as Record<string, unknown>;
  const result = { ...defaults };
  const text = (key: keyof ProductConfiguration, max = 2000) => typeof input[key] === 'string' ? (input[key] as string).trim().slice(0, max) : '';
  for (const key of ['salesPageUrl', 'appUrl', 'externalCheckoutUrl', 'thankYouUrl', 'supportUrl', 'deliveryUrl'] as const) {
    const original = text(key, 2048);
    if (original && !safeProductUrl(original)) throw new Error('Use links válidos começando com https:// ou http://, sem credenciais.');
    result[key] = safeProductUrl(original);
  }
  if (typeof input.kind === 'string' && Object.hasOwn(productKindLabels, input.kind)) result.kind = input.kind as ProductConfiguration['kind'];
  if (['manual', 'link', 'invite', 'license', 'api'].includes(String(input.deliveryMethod))) result.deliveryMethod = input.deliveryMethod as ProductConfiguration['deliveryMethod'];
  result.billingInterval = input.billingInterval === 'yearly' ? 'yearly' : 'monthly';
  for (const key of ['instructions', 'planName', 'businessNiche', 'integrationKey', 'linkedFunnelId'] as const) result[key] = text(key);
  result.materials = Array.isArray(input.materials) ? input.materials.slice(0, 30).map((item, index) => {
    if (!item || typeof item !== 'object') throw new Error('Material inválido.');
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 160) : '';
    const url = safeProductUrl(item.url);
    if (!title || !url) throw new Error('Preencha o título e o link de cada material.');
    return { id: typeof item.id === 'string' ? item.id.slice(0, 100) : String(index), title, url };
  }) : [];
  if (result.deliveryMethod === 'link' && !result.deliveryUrl) throw new Error('Informe o link para entrega após o pagamento.');
  return result;
}

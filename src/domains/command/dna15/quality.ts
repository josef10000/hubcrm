import type { Offer } from '@/types';
import type { Audit } from '@/shared/products/productAudit';
import type { GrowthOverview } from '@/shared/growth/contracts';
export type Finding = { title: string; to: string; detail: string };
export function quality(offers: Offer[], audit?: Audit, data?: GrowthOverview) {
  const result: { name: string; checks: number; issues: Finding[]; score: number | null }[] = [];
  function area(name: string, checks: number, issues: Finding[], flagged = issues.length) {
    result.push({
      name,
      checks,
      issues,
      score: checks ? Math.round(100 * (1 - flagged / checks)) : null,
    });
  }
  const active = offers.filter((o) => o.active);
  const catalog: Finding[] = [];
  for (const o of active) {
    const problems = [];
    if (!o.productConfig?.businessNiche?.trim()) problems.push('Sem nicho');
    if (!(o.price > 0)) problems.push('Revisar preço');
    if (o.productConfig?.deliveryMethod === 'link' && !o.productConfig.deliveryUrl)
      problems.push('Entrega sem link');
    if (problems.length)
      catalog.push({
        title: o.name,
        detail: problems.join(' · '),
        to: '/products?offerId=' + encodeURIComponent(o.id),
      });
  }
  area('Catálogo ativo', active.length, catalog);
  if (audit) {
    const stock = audit.physical.filter((p) => p.status === 'active');
    area(
      'Hub Commerce',
      stock.length,
      stock
        .filter((p) => p.missingCosts || !p.variants || p.conflicts)
        .map((p) => ({
          title: p.name,
          to: '/ecommerce?productId=' + encodeURIComponent(p.id),
          detail: [
            !p.variants && 'Sem variações',
            p.missingCosts && p.missingCosts + ' custos ausentes ou zero',
            p.conflicts && p.conflicts + ' divergências de canal',
          ]
            .filter(Boolean)
            .join(' · '),
        })),
    );
    area(
      'Clientes · contatos coincidentes',
      audit.clients * 2,
      audit.duplicates.map((d) => ({
        title: d.names.join(' · '),
        detail: d.by + ' em mais de uma ficha. Confirme antes de alterar.',
        to: '/map',
      })),
      audit.duplicates.reduce((n, d) => n + d.names.length, 0),
    );
  }
  if (data) {
    const ids = new Set(offers.map((o) => o.id));
    const digital = data.orders.filter((o) => o.status === 'paid' && o.kind !== 'affiliate');
    const orders: Finding[] = [];
    const sums = new Map<string, number>();
    for (const o of digital) {
      const errors = [];
      if (!ids.has(o.offerId)) errors.push('Sem vínculo no catálogo consultado');
      if (!o.attribution?.utmSource && !o.attribution?.source) errors.push('Sem origem atribuída');
      if (!Number.isFinite(o.amount) || o.amount <= 0) errors.push('Conferir valor');
      if (errors.length)
        orders.push({
          title: o.productName || 'Pedido ' + o.id,
          detail: errors.join(' · '),
          to: '/business?tab=vendas',
        });
      sums.set(o.offerId, (sums.get(o.offerId) ?? 0) + Math.round(o.amount * 100));
    }
    area('Pedidos digitais pagos', digital.length, orders);
    const enabled = data.connections.filter((c) => c.enabled);
    area(
      'Conexões ativas',
      enabled.length,
      enabled
        .filter((c) => c.status !== 'verified' || !c.verifiedAt || Date.now() - c.verifiedAt > 30 * 86400000)
        .map((c) => ({ title: c.name, detail: 'Sem verificação válida nos últimos 30 dias', to: '/growth' })),
    );
    if (audit && !data.partial && !audit.partial) {
      const ledger = audit.ledger.filter((l) => sums.has(l.id));
      area(
        'Conciliação por oferta',
        ledger.length,
        ledger
          .filter((l) => l.income !== sums.get(l.id))
          .map((l) => ({
            title: offers.find((o) => o.id === l.id)?.name || l.id,
            detail: 'Entradas e vendas divergem. Confira datas, recorrências e taxas.',
            to: '/business?tab=dna&offerId=' + encodeURIComponent(l.id),
          })),
      );
    }
  }
  return result;
}

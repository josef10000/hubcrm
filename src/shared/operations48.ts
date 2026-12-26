import { contribution38, type Costs38, type Sales38 } from './channel38.js';
export const areas48 = {
  license: ['Acessos e assinaturas', 'Teste', 'Mensal', 'Anual', 'Carência', 'Suspenso', 'Cancelado'],
  recovery: [
    'Recuperação',
    'Checkout abandonado',
    'Pix pendente',
    'Boleto vencido',
    'Pagamento recusado',
    'Renovação',
    'Recuperado',
    'Não contatar',
  ],
  offer: [
    'Ofertas',
    'Complemento',
    'Upsell',
    'Downsell',
    'Venda cruzada',
    'Cupom',
    'Combo',
    'Mensal',
    'Anual',
  ],
  experiment: ['Experimentos', 'A/B'],
  content: [
    'Distribuição',
    'Blog',
    'Shorts',
    'Pinterest',
    'Instagram',
    'Facebook',
    'TikTok',
    'Kwai',
    'YouTube',
    'LinkedIn',
    'Google',
    'WhatsApp',
    'Newsletter',
  ],
  tax: ['Fiscal', 'NF-e', 'NFS-e', 'Imposto', 'Obrigação'],
  privacy: [
    'Privacidade',
    'Consentimento',
    'Revogação',
    'Acesso',
    'Portabilidade',
    'Anonimização',
    'Exclusão',
  ],
  infra: ['Dependências', 'Domínio', 'SSL', 'VPS', 'Storage', 'API'],
  procedure: ['Procedimentos', 'Operação', 'Agente', 'AI Memory · Akita'],
};
export type Area48 = keyof typeof areas48;
export const fields48: Record<Area48, string[]> = {
  license: ['Cliente (ID)', 'Plano', 'Valor por ciclo (R$)', 'Último dia de acesso'],
  recovery: ['Cliente (ID)', 'Referência da cobrança ou sessão', 'Revisar em'],
  offer: ['Nome ou código', 'Preço final (R$)', 'Limite de unidades', 'Válida até'],
  experiment: [
    'Hipótese',
    'Visitas A',
    'Vendas A',
    'Resultado A (R$)',
    'Visitas B',
    'Vendas B',
    'Resultado B (R$)',
  ],
  content: ['Campanha ou ideia', 'Formato e pauta', 'Publicar em'],
  tax: ['Referência contábil', 'Base (R$)', 'Alíquota (%)', 'Vencimento'],
  privacy: ['Cliente (ID)', 'Finalidade e protocolo', 'Prazo'],
  infra: ['Fornecedor', 'Recurso', 'Custo mensal (R$)', 'Renovação'],
  procedure: ['Procedimento', 'Passos', 'Critério de aceite', 'Evidência de revisão'],
};
export type Entry48 = {
  id: string;
  area: Area48;
  kind: string;
  values: string[];
  version: number;
  at: number;
  stage: string;
  opening?: { month: string; paying: boolean };
};
export function assessment48(sales: Sales38[], costs: Costs38[], partial: boolean) {
  if (partial) return 'Amostra incompleta';
  if (!sales.length) return 'Sem histórico';
  const month = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
  const recent = sales.filter((s) => s.month === month);
  if (!recent.length) return 'Adormecido · sem pedidos neste mês';
  let profit = 0,
    revenue = 0,
    count = 0;
  for (const s of recent) {
    const c = costs.find((c) => c.source === s.source && c.month === s.month);
    if (!c) return 'Custos pendentes · complete os canais do mês';
    const r = contribution38(s, c);
    profit += r.profit;
    revenue += r.revenue;
    count += s.count;
  }
  return profit < 0
    ? 'Deficitário · prejuízo'
    : !revenue || profit / revenue < 0.1
      ? 'Em risco · margem abaixo de 10%'
      : count < 10
        ? 'Promissor · menos de 10 pedidos'
        : profit / revenue >= 0.3
          ? 'Estrela · margem de 30% ou mais'
          : 'Rentável · margem entre 10% e 30%';
}
export function test48(v: string[]) {
  const [, a, x, p, b, y, q] = v.map(Number);
  if (!a || !b || x > a || y > b) throw Error('Amostra inválida');
  const rate = (x + y) / (a + b);
  const z = (x / a - y / b) / Math.sqrt(rate * (1 - rate) * (1 / a + 1 / b));
  const winner =
    Math.min(x, y, a - x, b - y) < 10 || Math.abs(z) < 1.96
      ? 'Inconclusivo'
      : (z > 0 ? 'A' : 'B') + ' converte mais (95%)';
  return winner + ' · resultado por visita A R$ ' + (p / a).toFixed(2) + ' / B R$ ' + (q / b).toFixed(2);
}
export function active48(r: Entry48, today: string) {
  return (
    r.area === 'license' &&
    ['Teste', 'Mensal', 'Anual', 'Carência'].includes(r.kind) &&
    r.values[3] >= today &&
    r.stage === 'Revisado'
  );
}
export function summary48(rows: Entry48[], today: string) {
  const active = rows.filter((r) => active48(r, today));
  const mrr = active.reduce(
    (s, r) =>
      s + (['Mensal', 'Anual'].includes(r.kind) ? Number(r.values[2]) / (r.kind === 'Anual' ? 12 : 1) : 0),
    0,
  );
  const sum = (area: Area48) =>
    rows
      .filter((r) => r.area === area && r.stage === 'Revisado')
      .reduce(
        (s, r) =>
          s + (area === 'tax' ? (Number(r.values[1]) * Number(r.values[2])) / 100 : Number(r.values[2])),
        0,
      );
  const month = today.slice(0, 7);
  const opening = rows.filter(
    (r) =>
      r.area === 'license' && (r.opening?.month === month ? r.opening.paying : paying48(r, month + '-01')),
  );
  const lost = opening.filter((r) => !paying48(r, today)).length;
  return {
    churn: opening.length ? lost / opening.length : null,
    mrr,
    arr: mrr * 12,
    active: active.length,
    reserve: sum('tax'),
    budget: sum('infra'),
  };
}

export function paying48(r: Entry48, day: string) {
  return active48(r, day) && ['Mensal', 'Anual'].includes(r.kind);
}

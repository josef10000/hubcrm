// Keep the legacy order stable. Older clients stored these indices as favorites.
const tools = [
  ['vendas', 'Vendas', 'Confira pedidos, comissões e estornos por origem.'],
  ['lancamentos', 'Lançamentos', 'Prepare oferta, checkout, entrega e divulgação.'],
  ['saude', 'Saúde dos dados', 'Revise inconsistências de vendas e ofertas.'],
  ['decisoes', 'Decisões', 'Revise pendências, aprove e consulte os resultados.'],
  ['simulador', 'Simulador', 'Calcule metas, caixa e reinvestimento.'],
  ['inteligencia', 'Inteligência', 'Compare resultados e identifique oportunidades.'],
  ['historico', 'Linha do tempo', 'Consulte o histórico da empresa por data.'],
  ['pulse', 'Pulse', 'Acompanhe a agenda e as próximas entregas.'],
  ['automacoes', 'Automações', 'Organize as rotinas da operação.'],
  ['biblioteca', 'Biblioteca', 'Consulte e organize os materiais da empresa.'],
  ['experimentos', 'Experimentos', 'Compare variantes em testes A/B.'],
  ['distribuicao', 'Canais e sites', 'Conecte canais e gerencie publicações.'],
  ['links', 'Links', 'Gerencie endereços e rastreamento de campanhas.'],
  ['ativos', 'Ativos digitais', 'Cadastre marcas, domínios, serviços e contas.'],
  ['dependencias', 'Dependências', 'Veja o que cada ativo pode afetar.'],
  ['inicio', 'Visão geral', 'Veja prioridades, vendas e oportunidades do período.'],
  ['arvore', 'Árvore de negócios', 'Explore as relações entre marcas e produtos.'],
  ['riscos', 'Central de riscos', 'Identifique riscos de concentração e continuidade.'],
  ['portfolio', 'Portfólio', 'Compare os produtos da empresa.'],
  ['dna', 'DNA do produto', 'Examine o histórico e as conexões de um produto.'],
  ['qualidade', 'Qualidade dos dados', 'Investigue lacunas nos vínculos dos produtos.'],
  ['testes', 'Ambiente de testes', 'Ensaie mudanças sem alterar a operação.'],
  ['dia', 'Meu dia', 'Organize suas prioridades de trabalho.'],
  ['studio', 'Estúdio de cenários', 'Projete resultados, pesquise o mercado e avalie perdas.'],
] as const;

export const businessTabs = tools.map(([id]) => id);
export const businessSections = tools.map(([, label]) => label);
export const businessTools = tools.map(([id, label, description], index) => ({
  id,
  label,
  description,
  index,
  href: '/business?tab=' + id,
}));
const groups = [
  ['Hoje', 'inicio', 'dia', 'pulse'],
  ['Resultados', 'vendas', 'inteligencia', 'historico'],
  ['Estratégia', 'portfolio', 'lancamentos', 'decisoes', 'simulador', 'experimentos', 'studio', 'testes'],
  ['Estrutura', 'arvore', 'dna', 'distribuicao', 'links', 'ativos', 'automacoes', 'biblioteca'],
  ['Saúde', 'saude', 'qualidade', 'riscos', 'dependencias'],
] as const;
export const businessAreas = groups.map(([label, ...ids]) => ({
  label,
  items: ids.map((id) => businessTools[businessTabs.indexOf(id)]),
}));
export function selectedBusinessTab(tab: string | null) {
  const index = businessTools.findIndex((item) => item.id === tab);
  return index < 0 ? businessTabs.indexOf('inicio') : index;
}
export function savedBusinessTools(raw: string | null, limit = 4): number[] {
  try {
    const value: unknown = JSON.parse(raw || 'null');
    if (Array.isArray(value))
      return [
        ...new Set(value.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < tools.length)),
      ].slice(0, limit);
  } catch {
    /* Malformed browser preference. */
  }
  return [];
}

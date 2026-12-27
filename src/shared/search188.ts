export function clean188(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export function score188(query: string, label: string, extra = '') {
  const q = clean188(query),
    name = clean188(label);
  if (!q) return -1;
  if (q === name) return 100;
  if (name.startsWith(q)) return 90;
  const all = name + ' ' + clean188(extra);
  const words = q
    .split(' ')
    .filter((w) => !['de', 'do', 'da', 'dos', 'das', 'no', 'na', 'em', 'para'].includes(w));
  if (words.length && words.every((w) => all.includes(w)))
    return words.every((w) => name.includes(w)) ? 80 : words.some((w) => name.includes(w)) ? 60 : 40;
  return q.length >= 3 && all.replaceAll(' ', '').includes(q.replaceAll(' ', '')) ? 30 : -1;
}
export const personal188 = {
  statement: 'Extrato | lançamentos receitas despesas',
  wallet: 'Carteira | contas cartões saldo',
  calendar: 'Agenda | vencimentos recorrências',
  planning: 'Planejamento | orçamento metas',
  reports: 'Relatórios',
  investments: 'Investimentos | patrimônio',
  tools: 'Ferramentas | simuladores aposentadoria',
  spaces: 'Espaços',
};
export const finance188 = {
  dre: 'DRE | resultados',
  fluxo: 'Fluxo de caixa',
  orcamento: 'Orçamento',
  roi: 'ROI | retorno',
  conciliation: 'Conciliação bancária',
};
export const fiscal188 = {
  fechamento: 'Fechamento mensal',
  lancamentos: 'Lançamentos contábeis | partidas',
  livros: 'Livros e resultados | DRE DFC DMPL balanço patrimonial margem depreciação lucros checkout',
  tributos: 'Tributos | impostos DAS guias',
  documentos: 'Documentos | notas fiscais XML NF-e NFS-e NFC-e',
  agente: 'Agente financeiro',
  auditoria: 'Auditoria | inteligência fiscal',
  mei: 'MEI | microempreendedor DASN SIMEI',
  declaracoes: 'Prontidão e declarações | protocolos transmissão PGDAS-D DEFIS',
  cenarios:
    'Cenários | simulador lançamento câmbio retenções INSS ISS IRRF folha pró-labore fator R sublimites',
  ano: 'Histórico anual | calendário pacote ZIP máquina do tempo',
  produto: 'Classificação de produto | fiscal NCM CFOP',
  codes: 'Códigos fiscais',
  asset: 'Imobilizado | ativos',
  credit: 'Créditos fiscais',
  certificate: 'Certificado digital',
  connections: 'Integrações fiscais',
  sources: 'Fontes oficiais',
  task: 'Obrigações fiscais',
  partner: 'Sócios',
  transition: 'Transição tributária | IBS CBS',
  rule: 'Regras fiscais',
  risk: 'Riscos fiscais',
  movement: 'Movimentação fiscal',
  archive: 'Arquivo fiscal',
  scenario: 'Comparar regimes | Simples Nacional lucro presumido',
  engine: 'Motor tributário',
};

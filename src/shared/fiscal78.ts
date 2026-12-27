import { z } from 'zod';
import sources from './sources60.js';
import { accounts, lines, regimes, type Book, statements, review } from './books58.js';
export type Field78 = {
  label: string;
  options?: string[];
  kind?: 'money' | 'rate' | 'date' | 'cnpj' | 'integer';
  pattern?: string;
};
const menu = (label: string, options: string[]) => ({ label, options });
const text = (label: string, pattern?: string) => ({ label, pattern });
const money = (label: string): Field78 => ({ label: label + ' (R$)', kind: 'money' });
const rate = (label: string): Field78 => ({ label: label + ' (%)', kind: 'rate' });
const date = (label: string): Field78 => ({ label, kind: 'date' });
const states = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const source = menu('Fundamentação', Object.keys(sources));
const evidence = text('Referência do documento ou parecer');
const code = text('CNAE · 7 dígitos', '^\\d{7}$');
export const sections = {
  profile: {
    name: 'Empresa',
    fields: [
      text('Razão social'),
      menu('UF', states),
      text('Município'),
      code,
      text('Inscrição estadual ou situação'),
      text('Inscrição municipal ou situação'),
      date('Início da atividade'),
      menu('Reconhecimento fiscal', ['Competência', 'Caixa', 'A revisar']),
    ],
  },
  accountName: {
    name: 'Plano de contas · nomes internos',
    fields: [menu('Conta', Object.keys(accounts)), text('Nome interno')],
  },
  product: {
    name: 'Classificação de produtos',
    fields: [
      text('ID da oferta ou SKU'),
      menu('Atividade', lines),
      code,
      text('NCM ou código de serviço'),
      text('CFOP ou natureza da operação'),
      menu('Destino', [...states, 'Exterior']),
      menu('Documento', ['NF-e', 'NFC-e', 'NFS-e', 'Outro', 'A revisar']),
      source,
      evidence,
    ],
  },
  rule: {
    name: 'Regras e vigência',
    fields: [
      text('Identificador da regra'),
      source,
      text('Dispositivo e jurisdição'),
      date('Válida desde'),
      date('Válida até'),
      text('Versão da norma'),
      menu('Situação', ['Em pesquisa', 'Revisão solicitada', 'Parecer registrado', 'Suspensa']),
      evidence,
    ],
  },
  scenario: {
    name: 'Comparar regimes',
    fields: [
      text('Cenário'),
      menu('Regime', regimes),
      money('Receita mensal'),
      money('Custos mensais sem tributos'),
      money('Receita acumulada em 12 meses'),
      rate('Alíquota nominal ou carga estimada'),
      money('Parcela a deduzir anual'),
      money('Valor fixo mensal ou outros tributos'),
      source,
      text('Hipóteses e vigência'),
    ],
  },
  transition: {
    name: 'Transição IBS e CBS',
    fields: [
      text('Operação'),
      money('Base tributável'),
      rate('IBS estimado'),
      rate('CBS estimada'),
      money('Tributação anterior comparável'),
      date('Data do cenário'),
      source,
      evidence,
    ],
  },
  credit: {
    name: 'Créditos em revisão',
    fields: [
      text('Identificador'),
      menu('Natureza', ['ICMS', 'PIS/Cofins', 'IBS/CBS', 'Previdenciário', 'Pagamento indevido', 'Outro']),
      money('Valor potencial'),
      date('Revisar até'),
      menu('Situação', ['Identificado', 'Em análise', 'Parecer recebido', 'Descartado']),
      source,
      evidence,
    ],
  },
  asset: {
    name: 'Patrimônio',
    fields: [
      text('Identificação do bem'),
      date('Disponível desde'),
      money('Aquisição'),
      money('Residual'),
      { label: 'Vida útil em meses', kind: 'integer' },
      menu('Método linear', ['Depreciação', 'Amortização']),
      evidence,
    ],
  },
  partner: {
    name: 'Sócios e retiradas',
    fields: [
      text('Referência interna do sócio'),
      money('Pró-labore bruto'),
      money('Distribuição prevista'),
      money('Retenções previstas'),
      money('Aportes'),
      money('Retiradas anteriores'),
      evidence,
    ],
  },
  task: {
    name: 'Agenda de obrigações',
    fields: [
      text('Protocolo interno'),
      menu('Obrigação', [
        'PGDAS-D',
        'DEFIS',
        'DASN-SIMEI',
        'ECD',
        'ECF',
        'eSocial',
        'EFD-Reinf',
        'DCTFWeb',
        'EFD',
        'Municipal',
        'Estadual',
        'Outra',
      ]),
      date('Prazo confirmado'),
      menu('Estado', ['A preparar', 'Conferir', 'Recibo registrado', 'Dispensada']),
      source,
      evidence,
    ],
  },
  codes: {
    name: 'Tributação por SKU e operação',
    fields: [
      text('SKU ou ID já classificado'),
      text('NCM • 8 dígitos', '^[0-9]{8}$'),
      text('CFOP • 4 dígitos', '^[1-7][0-9]{3}$'),
      menu('ICMS', ['CST', 'CSOSN']),
      text('Código de situação tributária'),
      text('Origem da mercadoria', '^[0-8]$'),
      source,
      evidence,
    ],
  },
  movement: {
    name: 'Movimentos dos sócios',
    fields: [
      text('Referência do lançamento'),
      menu('Natureza', [
        'Pró-labore',
        'Distribuição de lucros',
        'Aporte',
        'Retirada',
        'Transferência entre contas',
        'Empréstimo',
      ]),
      money('Valor bruto'),
      date('Data do movimento'),
      evidence,
    ],
  },
  certificate: {
    name: 'Certificados e credenciamento',
    fields: [
      text('Identificador no Hub Secrets', '^[a-f0-9]{32}$'),
      menu('Uso', ['SEFAZ', 'NFS-e', 'Integra Contador']),
      date('Validade'),
      menu('Ambiente', ['Homologação', 'Produção']),
      evidence,
    ],
  },
  risk: {
    name: 'Limites e projeções',
    fields: [
      text('Indicador'),
      money('Receita acumulada no período'),
      money('Limite informado'),
      money('Média mensal projetada'),
      date('Fim do período'),
      source,
      evidence,
    ],
  },
} satisfies Record<string, { name: string; fields: Field78[] }>;
export type Area78 = keyof typeof sections;
export type Item78 = { area: Area78; values: string[]; version: number; at: number };
export const areas = Object.keys(sections) as Area78[];
export const key78 = (x: Item78) =>
  JSON.stringify([
    x.area,
    x.area === 'profile'
      ? ''
      : x.area === 'product'
        ? [x.values[0].toLowerCase(), x.values[1], x.values[4], x.values[5], x.values[6]]
        : x.area === 'codes'
          ? [x.values[0].toLowerCase(), x.values[2]]
          : x.values[0].toLowerCase(),
  ]);
export function validateItem(input: unknown, version: number): Item78 {
  const r = z
    .object({ area: z.enum(areas), values: z.array(z.string().trim().min(1).max(180)).max(12) })
    .parse(input);
  const fields: Field78[] = sections[r.area].fields;
  if (r.values.length !== fields.length) throw Error('Confira os campos.');
  fields.forEach((f, i) => {
    const x = r.values[i];
    if (f.options && !f.options.includes(x)) throw Error('Confira a opção.');
    if (f.pattern && !new RegExp(f.pattern).test(x)) throw Error('Confira ' + f.label);
    if (f.kind === 'date') z.iso.date().parse(x);
    if (f.kind === 'integer')
      z.string()
        .regex(/^[1-9]\d{0,3}$/)
        .parse(x);
    if (f.kind === 'money' || f.kind === 'rate') {
      const value = x.replace(',', '.');
      if (
        !/^\d{1,10}(\.\d{1,4})?$/.test(value) ||
        (f.kind === 'rate' ? Number(value) > 100 : (value.split('.')[1]?.length || 0) > 2)
      )
        throw Error('Confira ' + f.label);
      r.values[i] = value;
    }
  });
  const v = r.values;
  if (r.area === 'codes' && !(v[3] === 'CST' ? /^[0-9]{2}$/ : /^[0-9]{3}$/).test(v[4]))
    throw Error('Confira CST ou CSOSN.');
  if (r.area === 'rule' && v[3] > v[4]) throw Error('Confira a vigência.');
  if (r.area === 'asset' && +v[3] > +v[2]) throw Error('Confira o residual.');
  if (
    r.area === 'scenario' &&
    ((v[1] === 'Simples Nacional' && (+v[4] === 0 || minor(v[4]) * ppm(v[5]) < minor(v[6]) * 1000000n)) ||
      (v[1] !== 'Simples Nacional' && +v[6] !== 0))
  )
    throw Error('Confira RBT12 e dedução. A dedução só vale no Simples.');
  if (r.area === 'risk' && !+v[2]) throw Error('Confira o limite.');
  return { ...r, version, at: Date.now() };
}
const minor = (s: string) => BigInt(Math.round(Number(s) * 100));
const ppm = (s: string) => BigInt(Math.round(Number(s) * 10000));
const rounded = (x: bigint, y: bigint) => Number((x + y / 2n) / y);
export const real = (v: number) => (v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export function estimate(v: string[]) {
  const sim = v[1] === 'Simples Nacional';
  const base = sim ? minor(v[4]) : 1n;
  const tax =
    rounded(minor(v[2]) * (base * ppm(v[5]) - minor(v[6]) * 1000000n), base * 1000000n) + Number(minor(v[7]));
  return { tax, result: Number(minor(v[2]) - minor(v[3])) - tax };
}
export function insight(x: Item78, month: string) {
  const v = x.values;
  const c = (i: number) => Number(minor(v[i]));
  switch (x.area) {
    case 'scenario': {
      const a = estimate(v);
      return v[1] + ' · tributos ' + real(a.tax) + ' · resultado ' + real(a.result);
    }
    case 'transition': {
      const t = rounded(minor(v[1]) * ppm(v[2]), 1000000n) + rounded(minor(v[1]) * ppm(v[3]), 1000000n);
      return 'IBS + CBS ' + real(t) + ' · diferença ' + real(t - c(4));
    }
    case 'risk':
      return (
        'Margem até o limite ' +
        real(c(2) - c(1)) +
        ' · ' +
        (c(1) >= c(2)
          ? 'atingido'
          : c(3)
            ? Math.ceil((c(2) - c(1)) / c(3)) + ' meses em ritmo constante'
            : 'sem projeção')
      );
    case 'partner':
      return 'Líquido previsto ' + real(c(1) + c(2) - c(3)) + ' · aporte ' + real(c(4));
    case 'asset': {
      const index = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
      const months = Math.min(+v[4], Math.max(0, index(month) - index(v[1]) + 1));
      return v[5] + ' acumulada ' + real(rounded((minor(v[2]) - minor(v[3])) * BigInt(months), BigInt(v[4])));
    }
    case 'credit':
      return v[4] + ' · ' + real(c(2)) + ' · revisar até ' + v[3];
    case 'task':
      return v[1] + ' · ' + v[2] + ' · ' + v[3];
    case 'rule':
      return v[6] + ' · ' + v[3] + ' a ' + v[4];
    default:
      return v.slice(1, 5).join(' · ');
  }
}
export function audit78(book: Book, month: string) {
  const items = book.fiscal || [],
    r = review(book),
    s = statements(book.entries);
  const notices = [...r.blockers];
  if (!items.some((i) => i.area === 'profile')) notices.push('Cadastro fiscal incompleto');
  const missing = new Set(
    book.entries
      .filter((e) => e.product && !items.some((i) => i.area === 'product' && i.values[0] === e.product))
      .map((e) => e.product),
  );
  if (missing.size) notices.push(missing.size + ' produtos sem classificação');
  for (const f of book.files) {
    const invoice = f.invoice;
    if (!invoice) continue;
    const row = book.entries.find((e) => e.source === f.ref);
    if (!row) notices.push('XML sem partida · ' + f.ref);
    else if (row.amount !== invoice.cents) notices.push('Valor da nota difere da partida · ' + f.ref);
    if (invoice.issued.slice(0, 7) !== month) notices.push('Verificar competência do XML · ' + f.ref);
  }
  if (r.unlinked) notices.push(r.unlinked + ' receitas sem nota vinculada');
  for (const i of items) {
    const v = i.values;
    if (
      i.area === 'rule' &&
      (v[3].slice(0, 7) > month || v[4].slice(0, 7) < month || v[6] !== 'Parecer registrado')
    )
      notices.push('Revisar vigência ou parecer · ' + v[0]);
    if (i.area === 'task' && !['Dispensada', 'Recibo registrado'].includes(v[3]))
      notices.push('Obrigação pendente · ' + v[1] + ' · ' + v[2]);
    if (i.area === 'risk' && +v[1] + +v[3] >= +v[2]) notices.push('Limite em atenção · ' + v[0]);
  }
  return { notices, missing: missing.size, afterReserve: s.cash - r.reserve };
}

import { useState } from 'react';
import table from '@/shared/occupations78.json';
import sources from '@/shared/sources60';
const groups = {
  'Moda e acessórios': [
    '4781-4/00',
    '4782-2/01',
    '4782-2/02',
    '4783-1/01',
    '4789-0/01',
    '1412-6/01',
    '1412-6/02',
    '1521-1/00',
    '3212-4/00',
  ],
  'Produtos físicos': ['47', 'COMERCIANTE', 'FABRICANTE', 'ARTES', 'COSTUREIRO'],
  'Produtos digitais': ['5811-5/00', '8599-6/03', '8599-6/99', 'curso', 'ebook', 'afiliado', 'template'],
  'Freelancer e serviços': [
    '8219-9/99',
    '5912-0/99',
    '7420-0/01',
    '7420-0/04',
    '7319-0/02',
    'redacao',
    'design',
    'marketing',
  ],
  'Sites e software': ['6201', '6202', '6203', '6209', '6311', 'saas'],
  'Todas as ocupações MEI': [],
};
const review = [
  ['6201-5/01', 'Programação sob encomenda • sites e aplicativos'],
  ['6201-5/02', 'Web design • sites e páginas de venda'],
  ['6202-3/00', 'Desenvolvimento e licenciamento de software customizável'],
  ['6203-1/00', 'Desenvolvimento e licenciamento de software não customizável'],
  ['6209-1/00', 'Suporte técnico e manutenção de TI'],
  ['6311-9/00', 'Hospedagem e serviços de aplicação'],
  ['saas', 'SaaS ou micro-SaaS • separar licença, hospedagem e suporte'],
  ['redacao', 'Redação autoral e copywriting • distinguir autoria de digitação'],
  ['design', 'Design gráfico • identificar criação e cessão de direitos'],
  ['marketing', 'Gestão de redes sociais e tráfego pago • detalhar contrato'],
  ['ebook', 'E-book • distinguir autoria, edição, licença e revenda'],
  ['curso', 'Curso online • distinguir aulas, gravações e licença'],
  ['afiliado', 'Afiliado • conferir intermediação, divulgação e comissão'],
  ['template', 'Templates, planilhas e arquivos digitais • revisar licença e autoria'],
];
const options = [
  ...table.map(([code, name, flags, page, id]) => ({
    id: String(id),
    code: String(code),
    name: String(name),
    flags: String(flags),
    page,
  })),
  ...review.map(([code, name]) => ({ id: code, code, name, flags: '', page: 0 })),
];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
export default function Activities78({ ids, change }: { ids: string[]; change: (v: string[]) => void }) {
  const [expanded, expand] = useState(ids.length > 0);
  const [group, pick] = useState<keyof typeof groups>('Moda e acessórios');
  const [query, filter] = useState('');
  const chosen = options.filter((o) => ids.includes(o.id));
  const visible = options.filter((o) =>
    query.trim()
      ? norm(o.name + o.code).includes(norm(query))
      : group === 'Todas as ocupações MEI'
        ? o.flags
        : groups[group].some((k) => o.code.startsWith(k) || o.name.startsWith(k)),
  );
  const pending = chosen.some((o) => !o.flags);
  const taxes = ['ISS', 'ICMS'].filter((_, i) => chosen.some((o) => o.flags[i] === 'S'));
  return (
    <details
      className="rounded-xl border border-current/15 p-3 space-y-3"
      open={expanded}
      onToggle={(e) => expand(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Escolher atividades · {ids.length} selecionadas
      </summary>
      <p>
        Planejamento desta competência. Salve no relatório mensal. A seleção não altera seu CNPJ, a incidência
        confirmada ou as vendas.
      </p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((g) => (
          <button
            type="button"
            key={g}
            aria-pressed={!query && group === g}
            className="rounded-lg px-2 py-1 aria-pressed:bg-primary-500/20 aria-pressed:text-primary-400"
            onClick={() => {
              pick(g);
              filter('');
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <input
        className="w-full bg-transparent border border-current/20 p-2 rounded-lg"
        aria-label="Pesquisar todas as atividades"
        placeholder="Nome ou CNAE em todos os grupos"
        value={query}
        onChange={(e) => filter(e.target.value)}
      />
      <div className="max-h-64 overflow-y-auto overscroll-contain">
        {visible.map((o) => (
          <label key={o.id} className="flex gap-3 p-2 items-start cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={ids.includes(o.id)}
              disabled={ids.length >= 16 && !ids.includes(o.id)}
              onChange={() => change(ids.includes(o.id) ? ids.filter((x) => x !== o.id) : [...ids, o.id])}
            />
            <span className="break-words min-w-0">
              {o.name}
              <small className="block">
                {/^[0-9]/.test(o.code) ? o.code + ' · ' : ''}
                {o.flags
                  ? 'Tabela A · pág. ' +
                    o.page +
                    ' · ' +
                    { NS: 'ICMS', SN: 'ISS', SS: 'ISS e ICMS', NN: 'Conferir' }[o.flags]
                  : 'Revisar antes de exercer como MEI'}
              </small>
            </span>
          </label>
        ))}
        {!visible.length && <p>Nenhuma opção encontrada. Descreva a atividade abaixo para revisão.</p>}
      </div>
      {chosen.length > 0 && (
        <div className="space-y-2">
          <h4>Próximos passos · {ids.length}/16</h4>
          {chosen.map((o) => (
            <button
              type="button"
              className="block text-left text-primary-400"
              key={o.id}
              onClick={() => change(ids.filter((x) => x !== o.id))}
            >
              × Remover {o.name}
            </button>
          ))}
          {pending && (
            <p className="text-amber-400">
              Há atividade sem enquadramento MEI confirmado. Revise contrato, CNAE e regime com o contador
              antes de operar. Não use digitação para faturar desenvolvimento.
            </p>
          )}
          {taxes.length > 0 && (
            <p>
              Indicação parcial do Anexo XI · {taxes.join(' e ')}. Confira a ocupação principal e as
              secundárias no CCMEI antes de confirmar a incidência.
            </p>
          )}
          {taxes.includes('ICMS') && (
            <p>
              Mercadorias · confira inscrição estadual, NCM, origem e documento fiscal em SP. Separe revenda
              de produção própria e guarde notas de compra.
            </p>
          )}
          {taxes.includes('ISS') && (
            <p>
              Serviços · confira município, código de serviço e emissão de NFS-e nacional quando devida.
              Guarde contrato e comprovantes.
            </p>
          )}
          <p>
            Descreva a entrega, o canal e a forma de cobrança abaixo. Separe as receitas com e sem nota e
            salve o mês.
          </p>
        </div>
      )}
      <a href={sources['Receita · Anexo XI']} target="_blank" rel="noreferrer" className="underline">
        Conferir Anexo XI da Receita · Tabela A
      </a>
    </details>
  );
}

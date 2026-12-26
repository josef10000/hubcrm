export const triggers = [
  'Inscrição confirmada',
  'Novo contato',
  'Entrada na lista',
  'Link clicado',
  'Compra realizada',
  'Pagamento confirmado',
  'Carrinho abandonado',
  'Produto adquirido',
  'Tag adicionada',
  'Data comemorativa',
  'Contato inativo',
  'Evento externo',
];
export const tests = [
  'Comprou',
  'Clicou',
  'Na lista',
  'Tem a tag',
  'Consentimento ativo',
  'Abandonou o carrinho',
  'Adquiriu a oferta premium',
  'Limite atingido',
];
export const kinds = [
  'Início',
  'E-mail',
  'Espera',
  'Condição',
  'Adicionar tag',
  'Remover tag',
  'Atualizar perfil',
  'Alterar segmento',
  'Criar evento',
  'Notificar responsável',
  'Integração',
  'Pedir análise à IA',
  'Fim',
] as const;
export type Kind = (typeof kinds)[number];
export type Step = { id: string; kind: Kind; value: string; next: string; no: string; detail: string };
export type Scenario = {
  consent: boolean;
  revoked: boolean;
  limit: number;
  answers: string[];
  tags: string;
  lists: string[];
};
export const scenario: Scenario = { consent: true, revoked: false, limit: 2, answers: [], tags: '', lists: [] };
export const newStep = (id: string, kind: Kind, next = ''): Step => ({
  id,
  kind,
  next,
  value: kind === 'Espera' ? '24' : kind === 'Início' ? triggers[0] : kind === 'Condição' ? tests[0] : '',
  no: '',
  detail: '',
});
export const presets: Record<string, string> = {
  'Boas-vindas': triggers[0],
  Nutrição: triggers[2],
  'Conversão inicial': triggers[3],
  'Venda complementar': triggers[4],
  Upsell: triggers[7],
  'Pós-venda': triggers[5],
  Recompra: triggers[7],
  'Carrinho abandonado': triggers[6],
  Reativação: triggers[10],
  Lançamento: triggers[8],
  'Oferta sazonal': triggers[9],
};
export function seed(label: string) {
  const recovery = label === 'Carrinho abandonado';
  const simple = label === 'Boas-vindas';
  const start = { ...newStep('1', 'Início', simple ? '2' : '3'), value: presets[label] };
  const wait = newStep('3', 'Espera', '4');
  if (recovery) wait.value = '2';
  if (label === 'Recompra') wait.value = '720';
  const branch = {
    ...newStep('4', 'Condição', '2'),
    value: recovery || label === 'Conversão inicial' ? tests[0] : tests[4],
    no: '5',
  };
  if (branch.value === tests[0]) {
    branch.next = '5';
    branch.no = '2';
  }
  return [start, ...(simple ? [] : [wait, branch]), newStep('2', 'E-mail', '5'), newStep('5', 'Fim')];
}
export function validate(steps: Step[], campaigns: string[]) {
  if (
    !steps.length ||
    steps.length > 40 ||
    steps[0].kind !== 'Início' ||
    steps.filter((s) => s.kind === 'Início').length !== 1
  )
    return 'Use um início e até 40 blocos.';
  const map = new Map(steps.map((s) => [s.id, s]));
  if (map.size !== steps.length) return 'Bloco duplicado.';
  const active = new Set<string>(),
    seen = new Set<string>();
  function visit(id: string): string {
    const s = map.get(id);
    if (!s) return 'Conecte todas as saídas.';
    if (active.has(id)) return 'Ciclo detectado. Remova a conexão de retorno.';
    if (seen.has(id)) return '';
    seen.add(id);
    active.add(id);
    const why = s.kind === 'Fim' ? '' : visit(s.next) || (s.kind === 'Condição' ? visit(s.no) : '');
    active.delete(id);
    return why;
  }
  const issue = visit(steps[0].id);
  if (issue) return issue;
  for (const [i, s] of steps.entries()) {
    const prefix = 'Bloco ' + (i + 1) + ' · ';
    if (!seen.has(s.id)) return prefix + 'Sem caminho desde o início.';
    if (!kinds.includes(s.kind) || (s.kind !== 'Fim' && !s.value.trim()))
      return prefix + 'Complete a configuração.';
    if (s.kind === 'E-mail' && !campaigns.includes(s.value)) return prefix + 'Escolha uma campanha disponível.';
    if (s.kind === 'Espera' && (!Number.isInteger(+s.value) || +s.value < 1 || +s.value > 8760))
      return prefix + 'Informe de 1 a 8.760 horas.';
    if (s.kind === 'Condição' && (!tests.includes(s.value) || s.next === s.no))
      return prefix + 'Configure dois destinos diferentes.';
    if (s.kind === 'Início' && !triggers.includes(s.value)) return prefix + 'Revise o gatilho.';
    if (needsDetail(s) && !s.detail.trim()) return prefix + 'Defina a referência.';
  }
  return '';
}
export function needsDetail(s: Step) {
  return (
    (s.kind === 'Início' && [2, 3, 7, 8, 9, 11].some((i) => triggers[i] === s.value)) ||
    (s.kind === 'Condição' && [tests[1], tests[2], tests[3]].includes(s.value))
  );
}
export function simulate(steps: Step[], options: Scenario, campaigns: Map<string, string>) {
  const error = validate(steps, [...campaigns.keys()]);
  if (error) throw new Error(error);
  if (!Number.isInteger(options.limit) || options.limit < 0 || options.limit > 40)
    throw new Error('Informe um limite de 0 a 40 mensagens.');
  const tags = new Set(options.tags.split(',').map((s) => s.trim()));
  let consent = options.consent,
    hours = 0,
    current = steps[0];
  const trace: string[] = [],
    sent = new Set<string>();
  while (current) {
    const { value, kind, detail } = current;
    let go = true,
      info = value;
    if (kind === 'Espera') {
      hours += +value;
      info = value + ' h';
      if (options.revoked) {
        consent = false;
        info += ' · consentimento revogado';
      }
    }
    if (kind === 'Adicionar tag') tags.add(value);
    if (kind === 'Remover tag') tags.delete(value);
    if (kind === 'Condição') {
      go =
        value === tests[4]
          ? consent
          : value === tests[7]
            ? sent.size >= options.limit
            : value === tests[3]
              ? tags.has(detail)
              : value === tests[2]
                ? options.lists.includes(detail)
                : options.answers.includes(current.id);
      info += ' → ' + (go ? 'Sim' : 'Não');
    }
    if (kind === 'E-mail') {
      const blocked = !consent
        ? 'Sem consentimento'
        : sent.has(value)
          ? 'Campanha repetida'
          : sent.size >= options.limit
            ? 'Limite atingido'
            : '';
      info = campaigns.get(value) + (blocked ? ' · bloqueado · ' + blocked : ' · envio simulado');
      if (!blocked) sent.add(value);
    }
    trace.push('+' + hours + ' h · ' + kind + ' ' + info);
    if (kind === 'Fim') break;
    current = steps.find((s) => s.id === (go ? current.next : current.no))!;
  }
  return trace;
}

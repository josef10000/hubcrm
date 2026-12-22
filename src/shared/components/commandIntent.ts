export function intent(raw: string) {
  const query = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/^(?:abrir|ver|mostrar|consultar|localizar|buscar|ir para)\s+(?:(?:a|o|as|os)\s+)?/, '');
  const amount = query.match(/^despesas (?:acima de|maiores que|>)\s*(?:r\$\s*)?([\d.]+(?:,\d{1,2})?)$/);
  const expenses = amount ? Number(amount[1].replaceAll('.', '').replace(',', '.')) : NaN;
  return {
    query: query.replace(/^(?:cliente|produto)\s+/, ''),
    expenses: Number.isFinite(expenses) && expenses >= 0 ? expenses : null,
    funnel: query.match(/^funil (?:de|do|da) (.+)$/)?.[1],
  };
}

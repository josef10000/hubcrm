export type EconomicsInputs = Record<'cost' | 'newClients' | 'opening' | 'lost' | 'arpu' | 'margin', string>;
export const emptyInputs: EconomicsInputs = {
  cost: '',
  newClients: '',
  opening: '',
  lost: '',
  arpu: '',
  margin: '',
};

function valid(text: string, count = false) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(text.trim())) return null;
  const amount = Number(text.replace(',', '.'));
  return amount <= 1e10 && (!count || Number.isInteger(amount)) ? amount : null;
}
export function economics(values: EconomicsInputs) {
  const cost = valid(values.cost),
    clients = valid(values.newClients, true);
  const opening = valid(values.opening, true),
    lost = valid(values.lost, true);
  const arpu = valid(values.arpu),
    margin = valid(values.margin);
  const cac = cost !== null && clients ? cost / clients : null;
  const churn = opening && lost !== null && lost <= opening ? lost / opening : null;
  const ltv = churn && arpu !== null && margin !== null && margin <= 100 ? (arpu * margin) / 100 / churn : null;
  return { cac, churn, ltv, ratio: cac && ltv !== null ? ltv / cac : null };
}

type SearchDay = { day: string; clicks: number; impressions: number };
/** The daily GSC performance export has exactly one row per date.
 * Read three numeric/date columns only. No keywords, URLs or individual data.
 */
export function readSearchDays(csv: string): SearchDay[] {
  if (csv.length > 500000) throw Error('Máximo de 500 KB.');
  const lines = csv.trim().split(/\r?\n/);
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const clean = (v: string) => v.trim().replace(/^"([^"]*)"$/, '$1');
  const headers = lines[0]
    .split(sep)
    .map((v) => clean(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
  const [date, click, imp] = [/^(data|date)$/, /^(cliques|clicks)$/, /^(impressoes|impressions)$/].map((re) =>
    headers.findIndex((k) => re.test(k)),
  );
  if (date !== 0 || click !== 1 || imp !== 2 || lines.length < 2)
    throw Error(
      'Use o CSV diário do Search Console com Data, Cliques e Impressões nas três primeiras colunas.',
    );
  const days = new Set<string>();
  return lines.slice(1).map((line, i) => {
    const [raw, c, m] = line.split(sep, 3).map(clean);
    const day = raw.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1');
    if (
      !/^\d{4}-\d\d-\d\d$/.test(day) ||
      !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day ||
      !/^\d{1,10}$/.test(c) ||
      !/^\d{1,10}$/.test(m) ||
      Number(c) > Number(m) ||
      days.has(day)
    )
      throw Error('Data repetida ou dados inválidos na linha ' + (i + 2) + '.');
    days.add(day);
    return { day, clicks: Number(c), impressions: Number(m) };
  });
}
export function searchTotals(days: SearchDay[], from: string, to: string) {
  const measured = days.filter((day) => day.day >= from && day.day <= to);
  if (!measured.length) return null;
  return measured.reduce(
    (acc, row) => ({
      days: acc.days + 1,
      clicks: acc.clicks + row.clicks,
      impressions: acc.impressions + row.impressions,
    }),
    { days: 0, clicks: 0, impressions: 0 },
  );
}

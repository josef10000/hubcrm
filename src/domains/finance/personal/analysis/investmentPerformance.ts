import type { Asset } from './analysisData';

type AssetInput = Omit<Asset, 'id' | 'maintenance'>;
const marketDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const quoteDay = (value: string) => marketDate.format(new Date(value));

function lastQuote(asset?: AssetInput) {
  return asset?.ticker && asset.quotePriceCents && asset.quoteUpdatedAt
    ? { priceCents: asset.quotePriceCents, at: new Date(asset.quoteUpdatedAt).toISOString() }
    : undefined;
}

export function withMonthlyQuote(asset: AssetInput, previous?: AssetInput): AssetInput {
  const { quoteMonthStart: _baseline, ...next } = asset;
  const quote = lastQuote(next);
  if (next.kind !== 'investment' || !quote) return next;
  const oldQuote = previous?.ticker === next.ticker ? lastQuote(previous) : undefined;
  const baseline = oldQuote ? previous?.quoteMonthStart ?? oldQuote : undefined;
  const month = quoteDay(quote.at).slice(0, 7);
  let reference = quote;
  for (const item of [baseline, oldQuote]) {
    if (item && quoteDay(item.at).startsWith(month) && Date.parse(item.at) < Date.parse(reference.at)) reference = item;
  }
  return { ...next, quoteMonthStart: reference };
}

export function summarizeInvestments(assets: Asset[], currentDate: string) {
  const positions = assets.filter(asset => asset.kind === 'investment');
  const latest = positions.reduce((max, asset) => Math.max(max, Date.parse(asset.quoteUpdatedAt ?? '') || 0), 0);
  const latestDay = latest ? marketDate.format(latest) : '';
  const month = currentDate.slice(0, 7);
  const total = positions.reduce((sum, asset) => sum + asset.currentCents, 0);
  let dailyInitial = 0;
  let dailyCurrent = 0;
  let dailyCount = 0;
  let monthlyInitial = 0;
  let monthlyCurrent = 0;
  let monthlyCount = 0;

  for (const asset of positions) {
    const quote = lastQuote(asset);
    if (!quote || !asset.quantity) continue;
    const day = quoteDay(quote.at);
    const value = quote.priceCents * asset.quantity;
    const factor = 1 + (asset.quoteChangePercent ?? 0) / 100;
    if (day === latestDay && asset.quoteChangePercent !== undefined && factor > 0) {
      dailyInitial += value / factor;
      dailyCurrent += value;
      dailyCount++;
    }

    const first = asset.quoteMonthStart;
    if (day.startsWith(month) && first && quoteDay(first.at).startsWith(month) && Date.parse(quote.at) > Date.parse(first.at)) {
      monthlyInitial += first.priceCents * asset.quantity;
      monthlyCurrent += value;
      monthlyCount++;
    }
  }

  return {
    count: positions.length,
    total,
    latest,
    daily: dailyInitial > 0 ? dailyCurrent / dailyInitial - 1 : null,
    dailyCount,
    monthly: monthlyInitial > 0 ? monthlyCurrent / monthlyInitial - 1 : null,
    monthlyCount,
  };
}

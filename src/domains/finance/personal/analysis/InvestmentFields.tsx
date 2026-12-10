import { useOutsideDismiss } from '@/shared/hooks/useOutsideDismiss';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { catalogSource, searchAssetCatalog, type CatalogAsset } from './assetCatalog';
import { Search } from 'lucide-react';
import { authFetch } from '@/lib/authFetch';
import { money, parseMoney, today } from '../ledger';
import type { Asset } from './analysisData';
import { numberForInput, reportControl } from './analysisUtils';

interface MarketAsset { ticker: string; name: string; category: string; priceCents: number | null; updatedAt: string; changePercent?: number | null }

/** Select the instrument, enter the position; provider metadata remains on the server. */
export function InvestmentFields({ asset }: { asset?: Asset }) {
  const [selected, setSelected] = useState<MarketAsset | null>(asset?.ticker ? {
    ticker: asset.ticker, name: asset.name, category: asset.category,
    priceCents: asset.quotePriceCents ?? (asset.quantity ? Math.round(asset.currentCents / asset.quantity) : null), updatedAt: asset.quoteUpdatedAt ?? '', changePercent: asset.quoteChangePercent,
  } : null);
  const searchArea = useRef<HTMLDivElement>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [search, setSearch] = useState(asset?.ticker ?? '');
  const results = useMemo(() => selected ? [] : searchAssetCatalog(search), [search, selected]);
  const suggestionsId = useId();
  const quoteRequest = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(String(asset?.quantity ?? 1));
  const [purchase, setPurchase] = useState(asset && !asset.costBasisEstimated && asset.quantity ? numberForInput(Math.round(asset.purchaseCents / asset.quantity)) : '');
  const [manualPrice, setManualPrice] = useState('');
  const price = selected?.priceCents ?? parseMoney(manualPrice);
  const count = Number(quantity);
  const current = price && count > 0 ? Math.round(price * count) : 0;
  const cost = purchase ? parseMoney(purchase) : null;
  const estimated = cost === null;
  const previousReference = asset?.costBasisEstimated && selected?.ticker === asset.ticker && asset.quantity
    ? asset.purchaseCents / asset.quantity : null;
  const referencePrice = cost ?? previousReference ?? price ?? 0;
  const totalCost = Math.round(referencePrice * count);

  useEffect(() => () => quoteRequest.current?.abort(), []);
  useEffect(() => {
    if (!suggestionsOpen) return;
    const closeOutside = (event: Event) => {
      if (!searchArea.current?.contains(event.target as Node)) setSuggestionsOpen(false);
    };
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('focusin', closeOutside);
    };
  }, [suggestionsOpen]);
  useOutsideDismiss(suggestionsOpen && results.length > 0, () => setSuggestionsOpen(false), searchArea);
  async function choose(asset: CatalogAsset) {
    setSuggestionsOpen(false);
    quoteRequest.current?.abort();
    const controller = new AbortController();
    quoteRequest.current = controller;
    setSelected({ ...asset, priceCents: null, updatedAt: '' });
    setSearch(asset.ticker); setManualPrice(''); setError(''); setBusy(true);
    try {
      const response = await authFetch(`/api/system_handler?action=market-quote&symbols=${encodeURIComponent(asset.ticker)}`, { signal: controller.signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Não foi possível consultar a cotação.');
      const quote = body.results?.[0];
      if (!quote || !Number.isInteger(quote.priceCents) || quote.priceCents <= 0) throw new Error('Cotação indisponível. Você pode informar o preço manualmente.');
      if (!controller.signal.aborted) setSelected({ ...asset, name: quote.name || asset.name, priceCents: quote.priceCents, updatedAt: quote.updatedAt, changePercent: typeof quote.changePercent === 'number' ? quote.changePercent : null });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível consultar a cotação.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  }

  return <div className="grid min-w-0 gap-3 sm:col-span-2">
    <div ref={searchArea} className="grid gap-3">
    <div className="flex items-end gap-2">
      <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-medium text-text-muted">Buscar investimento pelo nome ou ticker
        <input className={reportControl} value={search} onFocus={() => setSuggestionsOpen(true)} onChange={event => { setSuggestionsOpen(true); quoteRequest.current?.abort(); setSearch(event.target.value); setSelected(null); setBusy(false); setError(''); }} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); if (event.key === 'Escape' && suggestionsOpen && results.length > 0) { event.preventDefault(); event.stopPropagation(); setSuggestionsOpen(false); } }} role="combobox" aria-autocomplete="list" aria-expanded={suggestionsOpen && results.length > 0} aria-controls={suggestionsId} placeholder="Comece por H, PETR ou o nome do ativo" />
      </label>
      <Search size={18} className="mb-3 shrink-0 text-text-muted" aria-hidden="true" />
    </div>
    {busy && <p role="status" className="text-xs text-text-muted">Consultando cotação do ativo selecionado…</p>}
    {error && <p role="alert" className="text-sm text-accent-error">{error}</p>}
    {suggestionsOpen && results.length > 0 && <ul role="listbox" id={suggestionsId} aria-label="Ativos encontrados" className="max-h-48 overflow-y-auto rounded-xl border border-text-muted/20 bg-surface-elevated text-text-main shadow-xl divide-y divide-text-muted/15">
      {results.map(result => <li key={result.ticker}><button role="option" aria-selected={false} type="button" onClick={() => void choose(result)} className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm hover:bg-primary-500/10 focus-visible:outline-primary-500">
        <span><strong>{result.ticker}</strong> · {result.name}<span className="block text-xs text-text-muted">{result.category}</span></span>
      </button></li>)}
    </ul>}
    {!selected && /^[A-Z]{4}[0-9]{1,2}$/.test(search.trim().toUpperCase()) && !results.some(result => result.ticker === search.trim().toUpperCase()) && <button type="button" className="text-left text-sm text-primary-500" onClick={() => void choose({ ticker: search.trim().toUpperCase(), name: search.trim().toUpperCase(), category: 'Renda variável' })}>Consultar ticker {search.trim().toUpperCase()} fora do catálogo</button>}
    </div>
    <p className="text-xs text-text-muted">Catálogo local adaptado de ações e FIIs · Dados: <a href={catalogSource.url} target="_blank" rel="noreferrer" className="underline">Lummios</a>, <a href={catalogSource.licenseUrl} target="_blank" rel="noreferrer" className="underline">{catalogSource.license}</a>. Digitar não consome consultas de cotação.</p>
    {selected ? <>
      <div className="rounded-xl border border-primary-500/20 bg-primary-500/5 p-3 text-sm"><strong>{selected.ticker} · {selected.name}</strong><p className="mt-1 text-xs text-text-muted">{selected.category} · Identificação do catálogo; cotação consultada na brapi. Cotações com atraso da fonte.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-medium text-text-muted">Quantidade<input name="quantity" type="number" min="0.000001" max="1000000000" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} required className={reportControl} /></label>
        <label className="grid gap-1.5 text-xs font-medium text-text-muted">Preço médio de compra (opcional)<input inputMode="decimal" value={purchase} onChange={event => { const value = event.target.value; const parsed = parseMoney(value); event.currentTarget.setCustomValidity(!value || (parsed !== null && parsed >= 0) ? '' : 'Informe um preço de compra válido.'); setPurchase(value); }} placeholder="Informe se souber" className={reportControl} /></label>
      </div>
      {selected.priceCents === null && <label className="grid gap-1.5 text-xs font-medium text-text-muted">Cotação por unidade (R$)<input inputMode="decimal" className={reportControl} required value={manualPrice} onChange={event => { const value = event.target.value; const parsed = parseMoney(value); event.currentTarget.setCustomValidity(parsed !== null && parsed > 0 ? '' : 'Informe uma cotação maior que zero.'); setManualPrice(value); }} placeholder="A fonte não informou o preço" /></label>}
      <p className="text-sm text-text-main">Valor da posição: <strong>{price === null ? 'Aguardando cotação' : money(current)}</strong></p>
      {estimated && <p className="text-xs text-text-muted">Sem o preço de compra, a cotação do cadastro será a referência. Isso não representa seu lucro histórico.</p>}
      <details className="rounded-xl border border-text-muted/15 p-3"><summary className="cursor-pointer text-sm font-medium">Detalhes opcionais</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs text-text-muted">Data de aquisição<input name="acquiredOn" type="date" defaultValue={asset?.acquiredOn ?? today()} required className={reportControl} /></label>
          <label className="grid gap-1.5 text-xs text-text-muted">Instituição ou emissor<input name="issuer" defaultValue={asset?.issuer} maxLength={100} className={reportControl} /></label>
          <label className="grid gap-1.5 text-xs text-text-muted sm:col-span-2">Observações<textarea name="note" defaultValue={asset?.note} maxLength={1200} className={reportControl} /></label>
        </div>
      </details>
    </> : <p className="text-sm text-text-muted">Pesquise e selecione um ativo para preencher nome, ticker, tipo e cotação.</p>}
    <input type="hidden" name="name" value={selected?.name ?? ''} />
    <input type="hidden" name="ticker" value={selected?.ticker ?? ''} />
    <input type="hidden" name="quotePriceCents" value={selected?.priceCents ?? ''} />
    <input type="hidden" name="quoteChangePercent" value={selected?.changePercent ?? ''} />
    <input type="hidden" name="quoteUpdatedAt" value={selected?.updatedAt ?? ''} />
    <input type="hidden" name="category" value={selected?.category ?? ''} />
    <input type="hidden" name="currentCents" value={numberForInput(current)} />
    <input type="hidden" name="purchaseCents" value={numberForInput(totalCost)} />
    <input type="hidden" name="averageCostCents" value={numberForInput(referencePrice)} />
    <input type="hidden" name="costBasisEstimated" value={String(estimated)} />
    <input type="hidden" name="maturityOn" value={asset?.maturityOn ?? ''} />
    <input type="hidden" name="dividendCents" value={numberForInput(asset?.dividendCents ?? 0)} />
    <input type="hidden" name="dividendDay" value={asset?.dividendDay ?? 1} />
  </div>;
}

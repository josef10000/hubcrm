import type { GlobeSale } from '../hooks/useGlobeSales';

interface SalesGlobeDailySummaryProps {
  privateMode: boolean;
  sales: GlobeSale[];
  loading: boolean;
  unavailable: boolean;
  total: number;
  accentRgb: string;
}

export function SalesGlobeDailySummary({ privateMode, sales, loading, unavailable, total, accentRgb }: SalesGlobeDailySummaryProps) {
  const lastSale = sales[0];
  return (
    <div
      className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-3 hub-panel px-3.5 py-2 w-max"
      style={{ borderColor: `rgba(${accentRgb}, 0.32)` }}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[.06] text-base" aria-hidden="true">🇧🇷</div>
      <div className="min-w-0 text-left">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[11px] font-semibold text-text-main">Brasil · Centro operacional</span>
          <span className="text-sm font-black tracking-wide text-text-main">
            {loading ? '…' : unavailable ? '—' : privateMode ? '**** vendas hoje' : `${sales.length.toLocaleString('pt-BR')} ${sales.length === 1 ? 'venda' : 'vendas'} hoje`}
          </span>
          <span className="text-[11px] font-bold orbit-positive" title="Total dos pedidos pagos hoje">
            {loading ? 'Sincronizando…' : unavailable ? 'Indisponível' : privateMode ? '****' : total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
        </div>
        <p className="max-w-[min(21rem,calc(100vw-6rem))] truncate text-[10px] text-text-muted">
          {unavailable ? 'Não foi possível consultar os pedidos' : loading ? 'Carregando pedidos pagos…' : privateMode ? 'Modo privacidade' : lastSale
            ? `Última: ${lastSale.productName} · ${lastSale.channel} · ${privateMode ? '****' : new Date(lastSale.paidAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
            : 'Nenhuma venda confirmada hoje'}
        </p>
      </div>
    </div>
  );
}

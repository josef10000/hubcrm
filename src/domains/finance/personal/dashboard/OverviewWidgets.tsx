import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowRight, CalendarClock, Check, CreditCard as CardIcon, Landmark, LockKeyhole,
  PieChart, SlidersHorizontal, TrendingUp, Wallet, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@shared/design-system';
import { subscribeAssets, type Asset } from '../analysis/analysisData';
import { summarizeInvestments } from '../analysis/investmentPerformance';
import {
  getMonthlySummary, money, shiftMonth,
  type BankAccount, type CardInvoice, type CreditCard, type LedgerEntry,
} from '../ledger';
import { bankLogoPath, bankPresets, cardBrandLogo, inferBankPreset } from '../walletBranding';
import { getCardModel } from '../walletCatalog';
import { WidgetCustomizer } from './WidgetCustomizer';
import { useWidgetLayout } from './useWidgetLayout';
import { getBalanceTrend, getTopSpending, getUpcoming, widgetLabels, type WidgetId } from './dashboardModel';
import './OverviewWidgets.css';

const icons: Record<WidgetId, LucideIcon> = {
  balance: Landmark, due: CalendarClock, result: TrendingUp,
  wallet: Wallet, investments: PieChart, spending: CardIcon,
};
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const quoteDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 2 });

function subscribePrivacy(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hub-privacy'] });
  return () => observer.disconnect();
}

function privacyActive() {
  return document.documentElement.dataset.hubPrivacy === 'active';
}

function Value({ masked, children }: { masked: boolean; children: ReactNode }) {
  return <span className="finance-widget-value">
    {!masked && <span className="finance-widget-value-visible">{children}</span>}
    <span className="finance-widget-mask" data-masked={masked} aria-label="Valor oculto">****</span>
  </span>;
}

function privateLabel(label: string, masked: boolean) {
  return masked ? label.replace(/\d+(?:[.,:/-]\d+)*/g, '****') : label;
}

function Widget({ id, children, action, actionLabel }: {
  id: WidgetId; children: ReactNode; action?: () => void; actionLabel?: string;
}) {
  const Icon = icons[id];
  return (
    <section className="finance-widget" data-widget={id} aria-label={widgetLabels[id]}>
      <header className="finance-widget-heading">
        <span className="finance-widget-icon"><Icon size={17} aria-hidden="true" /></span>
        <h3>{widgetLabels[id]}</h3>
      </header>
      <div className="finance-widget-content">{children}</div>
      {action && <button type="button" className="finance-widget-link" onClick={action}>
        {actionLabel}<ArrowRight size={14} aria-hidden="true" />
      </button>}
    </section>
  );
}

function BalanceTrend({ points, masked }: { points: number[]; masked: boolean }) {
  if (masked) return <p className="finance-widget-muted flex items-center gap-1.5"><LockKeyhole size={13} /> Evolução oculta</p>;
  if (points.length < 2) return null;
  const low = Math.min(...points);
  const high = Math.max(...points);
  const line = points.map((point, index) => {
    const x = index * 240 / (points.length - 1);
    const y = high === low ? 22 : 38 - (point - low) * 32 / (high - low);
    return `${x},${y}`;
  }).join(' ');
  return (
    <figure className="finance-balance-trend finance-widget-sensitive-graphic">
      <svg aria-hidden="true" viewBox="0 0 240 44" preserveAspectRatio="none">
        <polygon points={`0,44 ${line} 240,44`} />
        <polyline points={line} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>Movimentação do saldo no mês atual</figcaption>
    </figure>
  );
}

function InvestmentWidget({ uid, date, masked, open }: { uid: string; date: string; masked: boolean; open: () => void }) {
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => subscribeAssets(uid, setAssets, () => setFailed(true)), [uid]);
  const position = useMemo(() => assets && summarizeInvestments(assets, date), [assets, date]);

  return <Widget id="investments" action={open} actionLabel="Abrir investimentos">
    {failed ? <p className="finance-widget-muted">Não foi possível carregar a carteira.</p>
      : !position ? <p className="finance-widget-muted" role="status">Carregando posições…</p>
      : !position.count ? <p className="finance-widget-muted">Cadastre seus investimentos para acompanhar a carteira aqui.</p>
      : <>
        <strong className="finance-widget-number"><Value masked={masked}>{money(position.total)}</Value></strong>
        <div className="finance-widget-stats">
          {[{ label: 'No último pregão', value: position.daily, count: position.dailyCount },
            { label: 'No mês atual', value: position.monthly, count: position.monthlyCount }].map(metric => (
            <div key={metric.label}>
              <span>{metric.label}</span>
              <strong data-tone={masked || metric.value === null ? undefined : metric.value >= 0 ? 'positive' : 'negative'}>
                {metric.value === null ? '—' : <Value masked={masked}>{percent.format(metric.value)}</Value>}
              </strong>
              {metric.count > 0 && metric.count < position.count && <small>
                <Value masked={masked}>{metric.count}</Value> de <Value masked={masked}>{position.count}</Value> ativos
              </small>}
            </div>
          ))}
        </div>
        <p className="finance-widget-muted">
          {position.latest ? <>Última cotação <Value masked={masked}>{quoteDate.format(position.latest)}</Value></> : 'Sem cotação de mercado'}
        </p>
        <p className="finance-widget-muted">A variação mensal usa a primeira cotação registrada no mês e precisa de duas cotações por ativo.</p>
      </>}
  </Widget>;
}

function WalletPreview({ cards, masked, open }: { cards: CreditCard[]; masked: boolean; open: (id?: string) => void }) {
  const active = cards.filter(card => !card.archived);
  return <Widget id="wallet" action={() => open()} actionLabel="Abrir carteira">
    {active.length ? <div className="finance-wallet-previews">
      {active.slice(0, 2).map(card => {
        const bank = card.bankPreset || inferBankPreset(card.bank || '');
        const issuer = bankLogoPath(bank);
        const brand = cardBrandLogo(card.brand);
        const model = getCardModel(bank, card.cardModelId);
        const color = card.color || model?.color || bankPresets.find(item => item.id === bank)?.color || '#41577d';
        const name = privateLabel(card.name, masked);
        return (
          <button type="button" className="finance-wallet-preview" key={card.id} onClick={() => open(card.id)}
            style={{ '--finance-card-color': /^#[a-f\d]{6}$/i.test(color) ? color : '#41577d' } as CSSProperties}
            aria-label={`Ver fatura de ${name}`}>
            <span className="finance-wallet-preview-brands">
              {issuer ? <img src={issuer} alt={privateLabel(card.bank || 'Banco emissor', masked)} /> : <Landmark size={15} aria-hidden="true" />}
              {brand && <img src={brand.src} alt={brand.alt} />}
            </span>
            <span className="finance-wallet-preview-name">{name}</span>
            {/^\d{4}$/.test(card.lastDigits) && <small>Final <Value masked={masked}>{card.lastDigits}</Value></small>}
          </button>
        );
      })}
    </div> : <p className="finance-widget-muted">Seus cartões e as faturas do mês aparecem aqui.</p>}
    {active.length > 2 && <p className="finance-widget-muted">Mais <Value masked={masked}>{active.length - 2}</Value> na Carteira</p>}
  </Widget>;
}

interface Props {
  uid: string;
  date: string;
  month: string;
  balance: number;
  accounts: BankAccount[];
  entries: LedgerEntry[];
  invoices: CardInvoice[];
  cards: CreditCard[];
  compact: boolean;
  discreet: boolean;
  canPay: boolean;
  openWallet: (cardId?: string) => void;
  openAgenda: () => void;
  openInvestments: () => void;
  openSpending: (category: string | null) => void;
  createAccount: () => void;
  payExpense: (id: string) => Promise<void>;
  payInvoice: (card: CreditCard, invoice: CardInvoice) => void;
}

export default function OverviewWidgets({
  uid, date, month, balance, accounts, entries, invoices, cards, compact, discreet,
  canPay, openWallet, openAgenda, openInvestments, openSpending, createAccount, payExpense, payInvoice,
}: Props) {
  const { layout, loaded, loadError, saveLayout } = useWidgetLayout(uid);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const globalPrivacy = useSyncExternalStore(subscribePrivacy, privacyActive, () => false);
  const masked = discreet || globalPrivacy;
  const visible = layout.order.filter(id => !layout.hidden.includes(id));
  const due = useMemo(() => getUpcoming(entries, invoices, cards), [entries, invoices, cards]);
  const spending = useMemo(() => getTopSpending(entries, month), [entries, month]);
  const [result, previous] = useMemo(() => [
    getMonthlySummary(month, entries),
    month === '1900-01' ? null : getMonthlySummary(shiftMonth(month, -1), entries),
  ], [entries, month]);
  const trend = useMemo(() => getBalanceTrend(accounts, entries, date, balance), [accounts, entries, date, balance]);
  const change = previous === null ? null : result.netCents - previous.netCents;
  const openStatement = () => openSpending(null);

  async function confirm(id: string) {
    if (paying) return;
    setPaying(id);
    try {
      await payExpense(id);
      toast.success('Pagamento registrado.');
    } catch {
      toast.error('Não foi possível registrar o pagamento.');
    } finally {
      setPaying(null);
    }
  }

  const contents: Record<WidgetId, ReactNode> = {
    balance: <Widget id="balance" action={accounts.length ? () => openWallet() : createAccount}
      actionLabel={accounts.length ? 'Abrir carteira' : 'Cadastrar conta'}>
      <strong className="finance-widget-number"><Value masked={masked}>{money(balance)}</Value></strong>
      {accounts.length > 0 ? <>
        <p className="finance-widget-muted"><Value masked={masked}>{accounts.length}</Value> {accounts.length === 1 ? 'conta ativa' : 'contas ativas'}</p>
        <BalanceTrend points={trend} masked={masked} />
      </> : <p className="finance-widget-muted">O saldo aparece após cadastrar a primeira conta.</p>}
    </Widget>,
    due: <Widget id="due" action={openAgenda} actionLabel="Abrir agenda">
      {due.length ? <ul className="finance-widget-list">{due.map(item => {
        const overdue = item.date < date;
        const name = privateLabel(item.name, masked);
        return (
          <li key={item.id} className="finance-widget-due-row">
            <div className="min-w-0">
              <span className="finance-widget-row-label">{name}</span>
              <p data-tone={overdue ? 'negative' : 'warning'}>
                {overdue ? 'Venceu em' : item.date === date ? 'Vence hoje' : 'Vence em'}
                {item.date !== date && <> <Value masked={masked}>{shortDate.format(new Date(item.date + 'T00:00:00Z'))}</Value></>}
              </p>
            </div>
            <div className="finance-widget-due-action">
              <strong><Value masked={masked}>{money(item.amount)}</Value></strong>
              {canPay && (item.kind === 'entry' || item.card) && <button type="button"
                className="finance-widget-pay" disabled={paying !== null}
                aria-label={`Registrar pagamento de ${name}`}
                onClick={() => {
                  if (item.kind === 'entry') void confirm(item.entry.id);
                  else if (item.card) payInvoice(item.card, item.invoice);
                }}><Check size={13} aria-hidden="true" />{item.kind === 'entry' && paying === item.entry.id ? 'Salvando…' : 'Registrar pagamento'}</button>}
            </div>
          </li>
        );
      })}</ul> : <p className="finance-widget-muted">Nenhuma despesa ou fatura em aberto.</p>}
    </Widget>,
    result: <Widget id="result" action={openStatement} actionLabel="Abrir extrato">
      <strong className="finance-widget-number" data-tone={masked ? undefined : result.netCents < 0 ? 'negative' : 'positive'}>
        <Value masked={masked}>{money(result.netCents)}</Value>
      </strong>
      {previous && <p className="finance-widget-muted">Mês anterior <Value masked={masked}>{money(previous.netCents)}</Value></p>}
      {change !== null && <p className="finance-widget-muted" data-tone={masked ? undefined : change < 0 ? 'negative' : change > 0 ? 'positive' : undefined}>
        <Value masked={masked}>{change > 0 ? '+' + money(change) : money(change)}</Value> de diferença
      </p>}
      <div className="finance-widget-stats">
        <div><span>Receitas</span><strong data-tone={masked ? undefined : 'positive'}><Value masked={masked}>{money(result.incomeCents)}</Value></strong></div>
        <div><span>Despesas líquidas</span><strong><Value masked={masked}>{money(result.expenseCents)}</Value></strong></div>
      </div>
    </Widget>,
    wallet: <WalletPreview cards={cards} masked={masked} open={openWallet} />,
    investments: <InvestmentWidget uid={uid} date={date} masked={masked} open={openInvestments} />,
    spending: <Widget id="spending" action={openStatement} actionLabel="Abrir extrato">
      {spending.length ? <ul className="finance-widget-list">{spending.map(([category, amount]) => (
        <li key={category}>
          <button type="button" className="finance-widget-spending" onClick={() => openSpending(category)}>
            <span className="finance-widget-row-label">{privateLabel(category || 'Sem categoria', masked)}</span>
            <strong><Value masked={masked}>{money(amount)}</Value></strong>
            {!masked && <span className="finance-widget-meter finance-widget-sensitive-graphic" aria-hidden="true">
              <span style={{ width: (amount / spending[0][1]) * 100 + '%' }} />
            </span>}
          </button>
        </li>
      ))}</ul> : <p className="finance-widget-muted">Os maiores gastos aparecem após registrar despesas neste mês.</p>}
    </Widget>,
  };

  return (
    <section className="finance-dashboard" data-compact={compact} aria-label="Resumo das finanças">
      <div className="finance-dashboard-heading">
        <h2>Meu painel</h2>
        <Button type="button" size="sm" variant="secondary" className="gap-1.5" disabled={!loaded}
          onClick={() => setEditing(true)}><SlidersHorizontal size={16} aria-hidden="true" />Personalizar</Button>
      </div>
      {loadError && <p className="finance-widget-muted" role="status">Não foi possível carregar seu layout. Mostrando os widgets disponíveis.</p>}
      {visible.length > 0 ? <div className="finance-widget-grid">
        {visible.map(id => <div className="finance-widget-slot" key={id} data-size={layout.sizes[id]}>{contents[id]}</div>)}
      </div> : <p className="personal-finance-panel p-5 text-sm text-text-muted">Todos os widgets estão ocultos. Use Personalizar para reativá-los.</p>}
      {editing && <WidgetCustomizer layout={layout} close={() => setEditing(false)} save={saveLayout} />}
    </section>
  );
}

import { useSearchParams } from 'react-router-dom';
import { SectionNav } from '@/shared/experience/SectionNav';
import { MonthlyReview, EntryDetailsPanel } from './Review19';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, Check, ChevronLeft,
  ChevronRight, CreditCard as CreditCardIcon, Eye, EyeOff, Landmark, LayoutDashboard, LineChart, LockKeyhole,
  Pencil, PiggyBank, Plus, ReceiptText, Search, SlidersHorizontal, Trash2, TrendingUp, Users, Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@auth';
import { Badge, Button } from '@shared/design-system';
import PersonalWallet from './PersonalWallet';
import PersonalFinanceDialog, { type FinanceDialog } from './PersonalFinanceDialog';
import {
  getBankBalance, getEntryMonth, money, monthOf, shiftMonth, today,
  type CardInvoice, type CreditCard, type LedgerEntry,
} from './ledger';
import { usePersonalFinance } from './usePersonalFinance';
import { FinancePreferences, FinanceUnlock, useFinancePreferences } from './FinancePreferences';
import './PersonalFinance.css';
import FinanceRecurrences from './FinanceRecurrences';
import OverviewWidgets from './dashboard/OverviewWidgets';
import { isSpending } from './dashboard/dashboardModel';
import { HubSelect } from '@/shared/components/HubSelect';

const CalendarView = lazy(() => import('./analysis/CalendarView'));
const AnalysisView = lazy(() => import('./analysis/AnalysisView'));
const PlanningView = lazy(() => import('./planning/PlanningView'));
const FinanceToolsView = lazy(() => import('./tools/FinanceToolsView'));
const SpacesView = lazy(() => import('./spaces/SpacesView'));

type Section = 'overview' | 'statement' | 'wallet' | 'calendar' | 'planning' | 'reports' | 'investments' | 'tools' | 'spaces';
const sections = [
  { id: 'overview', group: 'Meu dinheiro', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'statement', group: 'Meu dinheiro', label: 'Extrato', icon: ReceiptText },
  { id: 'wallet', group: 'Meu dinheiro', label: 'Carteira', icon: Wallet },
  { id: 'investments', group: 'Patrimônio', label: 'Investimentos', icon: TrendingUp },
  { id: 'calendar', group: 'Organização', label: 'Agenda', icon: CalendarDays },
  { id: 'planning', group: 'Patrimônio', label: 'Planejamento', icon: PiggyBank },
  { id: 'reports', group: 'Inteligência', label: 'Relatórios', icon: LineChart },
  { id: 'tools', group: 'Inteligência', label: 'Ferramentas', icon: SlidersHorizontal },
  { id: 'spaces', group: 'Organização', label: 'Espaços', icon: Users },
] as const;

const labels: Record<LedgerEntry['kind'], string> = {
  income: 'Receita',
  expense: 'Despesa',
  transfer: 'Transferência',
  purchase: 'Compra no cartão',
  cardCredit: 'Crédito no cartão',
  invoicePayment: 'Pagamento de fatura',
  adjustment: 'Ajuste de saldo',
};

const icons = {
  income: ArrowDownLeft,
  expense: ArrowUpRight,
  transfer: ArrowLeftRight,
  purchase: CreditCardIcon,
  cardCredit: CreditCardIcon,
  invoicePayment: ReceiptText,
  adjustment: Landmark,
};

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatDate = (date: string) => date.split('-').reverse().join('/');

function MonthControl({ month, change }: { month: string; change: (month: string) => void }) {
  return (
    <div className="flex items-center gap-0.5 rounded-xl border border-text-muted/20 bg-surface-glass p-0.5">
      <Button variant="ghost" size="sm" onClick={() => change(shiftMonth(month, -1))} aria-label="Mês anterior" disabled={month === '1900-01'}>
        <ChevronLeft size={17} />
      </Button>
      <label className="relative flex items-center gap-1.5 rounded-lg p-2 text-sm text-text-main focus-within:ring-2 focus-within:ring-primary-500">
        <CalendarDays size={15} className="shrink-0 text-text-muted" aria-hidden="true" />
        <span className="whitespace-nowrap first-letter:uppercase">{monthFormatter.format(new Date(`${month}-01T00:00:00Z`))}</span>
        <input type="month" aria-label="Mês do extrato" className="absolute inset-0 h-full w-full opacity-0 cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full"
          value={month} min="1900-01" max="9999-12"
          onChange={event => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value) && event.target.value >= '1900-01') change(event.target.value); }} />
      </label>
      <Button variant="ghost" size="sm" onClick={() => change(shiftMonth(month, 1))} aria-label="Próximo mês" disabled={month === '9999-12'}>
        <ChevronRight size={17} />
      </Button>
    </div>
  );
}

function EntryList({ entries, nameFor, onStatus, onEdit, onTrash }: {
  entries: LedgerEntry[];
  nameFor: (entry: LedgerEntry) => string;
  onStatus?: (entry: LedgerEntry, status: 'paid' | 'pending') => Promise<void>;
  onEdit?: (entry: LedgerEntry) => void;
  onTrash?: (entry: LedgerEntry) => void;
}) {
  const [viewId, view] = useState('');
  const current = viewId && entries.find(item => item.id === viewId);
  const [saving, setSaving] = useState<string | null>(null);
  async function changeStatus(entry: LedgerEntry, status: 'paid' | 'pending') {
    if (!onStatus || saving) return;
    setSaving(entry.id);
    try {
      await onStatus(entry, status);
      toast.success('Situação atualizada.');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Não foi possível atualizar o lançamento.');
    } finally {
      setSaving(null);
    }
  }
  if (!entries.length) return (
    <div className="grid justify-items-center gap-2 px-5 py-8 text-center">
      <span className="grid size-10 place-items-center rounded-xl bg-primary-500/10 text-primary-500"><ReceiptText size={18} aria-hidden="true" /></span>
      <p className="text-sm text-text-muted">Nenhum lançamento encontrado neste período.</p>
    </div>
  );
  return (
    <>
    {current && <EntryDetailsPanel key={current.id} entry={current} source={nameFor(current)} close={() => view('')} />}
    <ul className="divide-y divide-text-muted/15">
      {entries.map(entry => {
        const Icon = icons[entry.kind];
        const isCash = entry.kind === 'income' || entry.kind === 'expense';
        const pending = entry.status === 'pending';
        const increases = entry.kind === 'income' || entry.kind === 'cardCredit' || (entry.kind === 'adjustment' && entry.amountCents > 0);
        const decreases = ['expense', 'purchase', 'invoicePayment'].includes(entry.kind) || (entry.kind === 'adjustment' && entry.amountCents < 0);
        const source = nameFor(entry);
        const details = [
          formatDate(entry.date), source, entry.category, entry.tags?.length ? entry.tags.map(tag => `#${tag}`).join(' ') : '',
          entry.warrantyUntil ? `Garantia até ${formatDate(entry.warrantyUntil)}` : '',
          entry.foreignCurrency && entry.foreignAmountCents ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: entry.foreignCurrency }).format(entry.foreignAmountCents / 100) : '',
          entry.invoiceMonth && monthOf(entry.date) !== entry.invoiceMonth ? `Fatura ${entry.invoiceMonth.split('-').reverse().join('/')}` : '',
          entry.installmentCount && entry.installmentCount > 1 ? `Parcela ${entry.installment}/${entry.installmentCount}` : '',
        ].filter(Boolean);
        return (
          <li key={entry.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 px-3 py-3 sm:gap-3 sm:px-5">
            <span className={`grid size-9 place-items-center rounded-xl ${increases ? 'bg-accent-success/12 text-accent-success' : 'bg-primary-500/10 text-primary-500'}`}>
              <Icon size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <button type="button" onClick={() => view(entry.id)} className="text-left break-words text-sm font-semibold leading-tight text-text-main hover:underline">
                {entry.description} <ChevronRight className="inline text-text-muted" size={13} />
              </button>
              <p className="mt-1 break-words text-xs text-text-muted">{labels[entry.kind]} · {details.join(' · ')}</p>
              {onStatus && isCash && (
                <button type="button" disabled={saving !== null} onClick={() => void changeStatus(entry, pending ? 'paid' : 'pending')}
                  className="mt-1 flex min-h-7 items-center gap-1 text-xs font-medium text-primary-500 hover:underline focus-visible:outline-2 disabled:opacity-60"
                  aria-label={`${pending ? 'Confirmar' : 'Marcar como pendente'}: ${entry.description}`}>
                  {pending && <Check size={13} aria-hidden="true" />}
                  {saving === entry.id ? 'Salvando…' : pending ? (entry.kind === 'income' ? 'Confirmar recebimento' : 'Confirmar pagamento') : 'Marcar pendente'}
                </button>
              )}
            </div>
            <div className="grid justify-items-end gap-1 text-right">
              <span className={`text-sm font-semibold tabular-nums ${increases ? 'text-accent-success' : 'text-text-main'}`}>
                {increases ? '+' : decreases ? '−' : ''}{money(Math.abs(entry.amountCents))}
              </span>
              {pending && <Badge variant="warning">Pendente</Badge>}
              {entry.reimbursement && <Badge variant={entry.reimbursement === 'received' ? 'success' : 'warning'}>
                {entry.reimbursement === 'received' ? 'Reembolsado' : 'A reembolsar'}
              </Badge>}
              {(onEdit || onTrash) && (
                <div className="flex items-center gap-1">
                  {onEdit && ['income', 'expense', 'transfer', 'purchase'].includes(entry.kind) && (
                    <Button type="button" size="sm" variant="ghost" aria-label={`Editar ${entry.description}`} onClick={() => onEdit(entry)}>
                      <Pencil size={14} aria-hidden="true" />
                    </Button>
                  )}
                  {onTrash && <Button type="button" size="sm" variant="ghost" aria-label={`Enviar ${entry.description} à lixeira`} onClick={() => onTrash(entry)}>
                    <Trash2 size={14} aria-hidden="true" /><span className="ml-1">Excluir</span>
                  </Button>}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul></>
  );
}

function Statement({ entries, allEntries, nameFor, onStatus, onEdit, onTrash, focusSignal, category, clearCategory }: {
  entries: LedgerEntry[];
  allEntries: LedgerEntry[];
  nameFor: (entry: LedgerEntry) => string;
  onStatus: (entry: LedgerEntry, status: 'paid' | 'pending') => Promise<void>;
  onEdit: (entry: LedgerEntry) => void;
  onTrash: (entry: LedgerEntry) => void;
  focusSignal: number;
  category: string | null;
  clearCategory: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [group, setGroup] = useState('date');
  const [allMonths, setAllMonths] = useState(Boolean(focusSignal));
  const normalize = (value: string) => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const search = normalize(query.trim());
  const filtered = (allMonths ? allEntries : entries).filter(entry => (
    (!kind || entry.kind === kind) &&
    (category === null || (isSpending(entry) && (entry.category?.trim() ?? '') === category)) &&
    normalize([`${entry.description} ${entry.category ?? ''}`, nameFor(entry), ...(entry.tags ?? [])].join(' ')).includes(search)
  ));

  const grouped = new Map<string, LedgerEntry[]>();
  for (const entry of filtered) {
    const title = group === 'date' ? formatDate(entry.date) : entry.description.trim();
    const rows = grouped.get(title) || [];
    rows.push(entry);
    grouped.set(title, rows);
  }
  useEffect(() => {
    if (focusSignal) {
      setAllMonths(true);
      input.current?.focus();
    }
  }, [focusSignal]);

  return (
    <section className="personal-finance-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-text-muted/18 p-4">
        <h2 className="font-semibold text-text-main">{allMonths ? 'Todos os lançamentos' : 'Extrato do mês'} <span className="ml-1 text-sm font-normal text-text-muted">({filtered.length})</span></h2>
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <label className="flex min-w-36 flex-1 items-center gap-2 rounded-xl border border-text-muted/25 bg-surface-bg px-3">
            <Search size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
            <input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)}
              aria-label="Pesquisar lançamentos" placeholder="Pesquisar" className="w-full py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-primary-500" />
          </label>
          <HubSelect aria-label="Tipo de lançamento" className="min-w-0 rounded-xl border border-text-muted/28 px-3 py-2.5 text-sm" value={kind}
            onChange={event => setKind(event.target.value)}>
            <option value="">Todos os tipos</option>
            {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </HubSelect>
          <HubSelect aria-label="Agrupar extrato" value={group} onChange={e => setGroup(e.target.value)} className="rounded-xl border border-text-muted/20 px-3 py-2 text-sm">
            <option value="date">Por dia</option>
            <option value="description">Por descrição</option>
          </HubSelect>
          <label className="flex min-h-9 items-center gap-2 px-1 text-sm text-text-main">
            <input type="checkbox" checked={allMonths} onChange={event => setAllMonths(event.target.checked)} /> Todos os meses
          </label>
        </div>
      </div>
      {category !== null && <div className="flex flex-wrap items-center gap-2 border-b border-text-muted/15 px-4 py-2 text-sm">
        <span>Gastos · {category || 'Sem categoria'}</span>
        <Button variant="ghost" size="sm" onClick={clearCategory}>Limpar categoria</Button>
      </div>}
      {!filtered.length && <EntryList entries={[]} nameFor={nameFor} />}
      {Array.from(grouped, ([title, rows]) => <div key={title}>
        <h3 className="bg-primary-500/5 px-4 py-2 text-xs font-medium text-text-muted break-words">{title} · {rows.length}</h3>
        <EntryList entries={rows} nameFor={nameFor} onStatus={onStatus} onEdit={onEdit} onTrash={onTrash} />
      </div>)}
    </section>
  );
}

function FinanceLoading() {
  return (
    <div role="status" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <span className="sr-only">Carregando finanças…</span>
      <div aria-hidden="true" className="personal-finance-panel grid min-h-40 content-center gap-3 p-5 motion-safe:animate-pulse">
        <div className="h-3 w-36 max-w-full rounded bg-text-muted/16" />
        <div className="h-9 w-44 max-w-full rounded bg-text-muted/16" />
      </div>
      <div aria-hidden="true" className="personal-finance-panel grid grid-cols-3 items-center gap-3 p-5 motion-safe:animate-pulse">
        <div className="h-20 rounded-xl bg-text-muted/10" />
        <div className="h-20 rounded-xl bg-text-muted/10" />
        <div className="h-20 rounded-xl bg-text-muted/10" />
      </div>
    </div>
  );
}

function PersonalFinance({ uid }: { uid: string }) {
  const finance = usePersonalFinance(uid);
  const { accounts, cards, entries, invoices, loading, error } = finance;
  const currentDate = today();
  const [month, setMonth] = useState(() => monthOf(currentDate));
  const [section, setSection] = useState<Section>(()=>['activity','files'].includes(new URLSearchParams(window.location.search).get('recover')||'')?'tools':new URLSearchParams(window.location.search).get('section')==='investments'?'investments':'overview');
  const [dialog, setDialog] = useState<FinanceDialog | null>(null);
  const [showPreferences, setShowPreferences] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [focusSignal, setFocusSignal] = useState(0);
  const [statementCategory, setStatementCategory] = useState<string | null>(null);
  const [walletCardId, setWalletCardId] = useState<string>();
  const [calendarPage, setCalendarPage] = useState<'days' | 'recurrences'>('days');
  const device = useFinancePreferences(uid);
  const currentAccounts = useMemo(() => accounts.filter(account => !account.archived), [accounts]);
  const canLaunch = currentAccounts.length > 0 || cards.some(card => !card.archived);
  const balances = useMemo(() => new Map(accounts.map(account => [account.id, getBankBalance(account, entries, currentDate)])), [accounts, entries, currentDate]);
  const accountNames = useMemo(() => new Map(accounts.map(account => [account.id, account.name])), [accounts]);
  const cardNames = useMemo(() => new Map(cards.map(card => [card.id, card.name])), [cards]);
  const sortedEntries = useMemo(() => [...entries]
    .sort((a, b) => getEntryMonth(b).localeCompare(getEntryMonth(a)) || b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [entries]);
  const monthEntries = useMemo(() => sortedEntries.filter(entry => getEntryMonth(entry) === month), [sortedEntries, month]);
  const paidInvoices = useMemo(() => new Set(invoices.filter(invoice => invoice.paidDate).map(invoice => invoice.id)), [invoices]);
  const total = currentAccounts.reduce((balance, account) => balance + (balances.get(account.id) ?? 0), 0);

  function nameFor(entry: LedgerEntry) {
    const names = [
      entry.bankAccountId ? accountNames.get(entry.bankAccountId) : undefined,
      entry.targetBankAccountId ? accountNames.get(entry.targetBankAccountId) : undefined,
      entry.cardId ? cardNames.get(entry.cardId) : undefined,
    ];
    return names.filter(Boolean).join(entry.kind === 'transfer' ? ' → ' : ' · ');
  }

  async function restore(action: () => Promise<void>) {
    try {
      await action();
      toast.success('Item restaurado.');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Não foi possível restaurar o item.');
    }
  }

  const createAccount = useCallback(() => {
    setWalletCardId(undefined);
    setSection('wallet');
    setDialog({ type: 'account' });
  }, []);
  const openEntry = useCallback(() => {
    if (canLaunch) setDialog({ type: 'entry' });
    else createAccount();
  }, [canLaunch, createAccount]);
  const openSearch = useCallback(() => {
    setStatementCategory(null);
    setSection('statement');
    setFocusSignal(value => value + 1);
  }, []);
  const ready = !loading && !error && !device.locked;
  const [params, setParams] = useSearchParams();
  useEffect(()=>{const id=params.get('section');if(id&&['overview','statement','wallet','calendar','planning','reports','investments','tools','spaces'].includes(id))setSection(id as Section)},[params]);
  useEffect(() => {
    if (ready && params.get('action') === 'expense') {
      const next = new URLSearchParams(params);
      next.delete('action');
      setParams(next, { replace:true });
      openEntry();
    }
  }, [ready, params, setParams, openEntry]);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  useEffect(() => {
    if (dialog || showPreferences || !ready) return;
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing || event.repeat) return;
      if (document.querySelector('dialog[open]')) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key === 'n') {
        event.preventDefault();
        openEntry();
      } else if (event.key === '/') {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, showPreferences, ready, openEntry, openSearch]);

  function openWallet(cardId?: string) {
    setWalletCardId(cardId);
    setSection('wallet');
  }

  function openSpending(category: string | null) {
    setStatementCategory(category);
    setFocusSignal(0);
    setSection('statement');
  }

  function openInvoice(card: CreditCard, invoice: CardInvoice) {
    setDialog({ type: 'payment', card, invoice });
  }

  if (device.locked) return (
    <div className="personal-finance px-3">
      <FinanceUnlock unlock={device.unlock} />
    </div>
  );

  return (
    <div data-discreet={device.discreet} className={`personal-finance mx-auto w-full space-y-4 px-3 py-4 text-text-main sm:px-6 sm:py-6 ${device.compact && section === 'overview' ? 'max-w-4xl' : 'max-w-[90rem]'}`}>
      <div className="personal-finance-panel finance-screen-only min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <h2 className="text-lg font-semibold tracking-tight">{sections.find(item => item.id === section)?.label}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <MonthControl month={month} change={setMonth} />
            {month !== monthOf(currentDate) && <Button size="sm" variant="ghost" onClick={() => setMonth(monthOf(currentDate))}>Mês atual</Button>}
            <Button type="button" variant="ghost" size="sm" className="min-h-10" onClick={openSearch} disabled={!ready} aria-label="Buscar em Patrimônio" title="Buscar (/)" >
              <Search size={17} aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" size="sm" className="min-h-10" aria-pressed={device.discreet}
              onClick={() => device.toggle('discreet')} aria-label={device.discreet ? 'Mostrar valores' : 'Ocultar valores'}>
              {device.discreet ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="min-h-10" onClick={() => setShowPreferences(true)} aria-label="Preferências neste dispositivo">
              <LockKeyhole size={17} aria-hidden="true" />
            </Button>
            <Button size="sm" className="min-h-10 gap-1.5" disabled={!ready} onClick={openEntry}>
              <Plus size={17} aria-hidden="true" />{canLaunch ? 'Novo lançamento' : 'Cadastrar conta'}
            </Button>
          </div>
        </div>
        <div className="px-2 pb-2 sm:px-4">
          <SectionNav name="Patrimônio" value={section} items={sections} onChange={id => {
            if (id === 'statement') openSpending(null);
            else if (id === 'wallet') openWallet();
            else setSection(id as Section);
          }} />
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl border border-accent-error/25 bg-accent-error/10 p-4 text-sm text-accent-error">{error}</p>}
      {!online && <p className="personal-finance-panel px-4 py-2.5 text-sm text-accent-warning" role="status">
        Sem conexão. Confira os dados já sincronizados. Algumas alterações precisam de conexão.
      </p>}
      {loading && !error && <FinanceLoading />}
      {!loading && !error && (
        <>
          {section === 'overview' && <MonthlyReview key={month} month={month} entries={entries} discreet={device.discreet}
            statement={openSpending} investments={() => setSection('investments')}
            recurrences={() => { setCalendarPage('recurrences'); setSection('calendar'); }} />}
          {section === 'overview' && <OverviewWidgets openPlanning={()=>setSection('planning')} uid={uid} date={currentDate} month={month} balance={total}
            accounts={currentAccounts} entries={entries} invoices={invoices} cards={cards} compact={device.compact} discreet={device.discreet}
            canPay={online && currentAccounts.length > 0} openWallet={openWallet} openSpending={openSpending}
            openAgenda={() => { setCalendarPage('days'); setSection('calendar'); }}
            openInvestments={() => setSection('investments')} createAccount={createAccount}
            payExpense={id => finance.setEntryStatus(id, 'paid')} payInvoice={openInvoice} />}
          {section === 'statement' && <Statement entries={monthEntries} allEntries={sortedEntries} nameFor={nameFor}
            onStatus={(entry, status) => finance.setEntryStatus(entry.id, status)}
            onEdit={entry => setDialog({ type: 'entry', entry,
              settled: Boolean(entry.cardId && entry.invoiceMonth && paidInvoices.has(`${entry.cardId}-${entry.invoiceMonth}`)) })}
            onTrash={entry => setDialog({ type: 'trashEntry', entry, settled: Boolean(entry.cardId && entry.invoiceMonth && paidInvoices.has(`${entry.cardId}-${entry.invoiceMonth}`)) })}
            focusSignal={focusSignal} category={statementCategory} clearCategory={() => setStatementCategory(null)} />}
          {section === 'wallet' && <PersonalWallet accounts={accounts} cards={cards} balances={balances} discreet={device.discreet}
            invoices={invoices} selectedMonth={month} focusCardId={walletCardId}
            onCreateAccount={() => setDialog({ type: 'account' })}
            onCreateCard={() => setDialog({ type: 'card' })}
            onEditAccount={account => setDialog({ type: 'account', account })}
            onEditCard={card => setDialog({ type: 'card', card })}
            onArchiveAccount={account => setDialog({ type: 'archiveAccount', account })}
            onArchiveCard={card => setDialog({ type: 'archiveCard', card })}
            onDeleteAccount={account => setDialog({ type: 'deleteAccount', account })}
            onDeleteCard={card => setDialog({ type: 'deleteCard', card })}
            onRestoreAccount={account => void restore(() => finance.restoreAccount(account.id))}
            onRestoreCard={card => void restore(() => finance.restoreCard(card.id))}
            onReconcile={account => setDialog({ type: 'reconcile', account, balance: balances.get(account.id) ?? 0 })}
            onPayInvoice={openInvoice}
            onCardCredit={card => setDialog({ type: 'credit', card, month })} />}
          <Suspense fallback={<p className="personal-finance-panel p-5 text-sm text-text-muted" role="status">Carregando seção…</p>}>
            {section === 'calendar' && <>
              <div className="finance-screen-only flex flex-wrap gap-2">
                <Button variant={calendarPage === 'days' ? 'primary' : 'secondary'} size="sm" onClick={() => setCalendarPage('days')} aria-pressed={calendarPage === 'days'}>Calendário e fluxo</Button>
                <Button variant={calendarPage === 'recurrences' ? 'primary' : 'secondary'} size="sm" onClick={() => setCalendarPage('recurrences')} aria-pressed={calendarPage === 'recurrences'}>Recorrências e assinaturas</Button>
              </div>
              {calendarPage === 'days'
                ? <CalendarView uid={uid} finance={finance} month={month} onPayInvoice={openInvoice} onOpenWallet={openWallet} />
                : <FinanceRecurrences uid={uid} finance={finance} month={month} />}
            </>}
            {section === 'planning' && <PlanningView uid={uid} finance={finance} month={month} />}
            {section === 'investments' && <AnalysisView discreet={device.discreet} key="investments" investmentsOnly uid={uid} finance={finance} month={month} />}
            {section === 'reports' && <AnalysisView discreet={device.discreet} key="reports" uid={uid} finance={finance} month={month} />}
            {section === 'tools' && <FinanceToolsView uid={uid} finance={finance} month={month} />}
            {section === 'spaces' && <SpacesView uid={uid} finance={finance} month={month} />}
          </Suspense>
        </>
      )}
      {showPreferences && <FinancePreferences device={{ ...device, lock: () => { setShowPreferences(false); device.lock(); } }}
        close={() => setShowPreferences(false)} />}
      {dialog && <PersonalFinanceDialog uid={uid} dialog={dialog} finance={finance} onClose={() => setDialog(null)}
        onSuccess={message => { setDialog(null); toast.success(message); }} />}
    </div>
  );
}

export default function PersonalFinanceView() {
  const { user } = useAuth();
  return user ? <PersonalFinance key={user.uid} uid={user.uid} /> : null;
}

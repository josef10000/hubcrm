import { authFetch } from '@/lib/authFetch';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, limit, query, runTransaction } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { readSpace } from '@/store/nexusPrivate';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { PrivateMoney } from './PrivateValues';
import { contractedPrice } from '@/helpers';
import type { Client } from '@/types';
import { growthRequest } from '@/shared/growth/growthApi';
import type { GrowthOverview } from '@/shared/growth/contracts';

const views = { day: 'Dia', week: 'Semana', month: 'Mês', list: 'Lista' };
const sources = {
  fiscal: ['Fiscal', 'bg-teal-400'],
  finance: ['Financeiro', 'bg-emerald-400'],
  production: ['Entregas', 'bg-primary-400'],
  holiday: ['Feriados', 'bg-amber-400'],
  personal: ['Meu Espaço', 'bg-pink-400'],
  launch: ['Publicações', 'bg-violet-400'],
  agent: ['Agentes', 'bg-orange-400'],
} as const;
type Source = keyof typeof sources;
type Item = { title: string; source: Source; client?: Client; href?: string };
const key = (date: Date) => format(date, 'yyyy-MM-dd');
const control =
  'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/5 aria-pressed:bg-primary-500/15 aria-pressed:text-primary-400';
export default function CalendarView({
  clients,
  onClientClick,
}: {
  clients: Client[];
  onClientClick: (client: Client) => void;
  role?: string;
}) {
  const masked = useHubPrivacy();
  const { uid, orgId, can, isOwner } = useOrgQueryScope();
  const [date, setDate] = useState(() => new Date());
  const [view, change] = useState<keyof typeof views>('month');
  const [filters, set] = useState<Source[]>(['finance', 'production', 'holiday']);
  const allowed = (s: Source) =>
    s === 'fiscal'
      ? isOwner && !masked && can('MANAGE_FINANCE')
      : s === 'finance'
        ? can('MANAGE_FINANCE')
        : s === 'launch' || s === 'agent'
          ? can('MANAGE_SETTINGS')
          : true;
  const active = (s: Source) => allowed(s) && filters.includes(s);
  const start = view === 'week' ? startOfWeek(date) : view === 'day' ? date : startOfMonth(date);
  const end = view === 'week' ? endOfWeek(date) : view === 'day' ? date : endOfMonth(date);
  const days = eachDayOfInterval({ start, end });
  const shift = (sign: number) =>
    setDate(
      view === 'week' || view === 'day'
        ? addDays(date, sign * (view === 'week' ? 7 : 1))
        : addMonths(date, sign),
    );
  const holidays = useQuery({
    queryKey: ['holidays', start.getFullYear(), end.getFullYear()],
    enabled: active('holiday'),
    retry: false,
    staleTime: 86400000,
    queryFn: async ({ signal }) =>
      (
        await Promise.all(
          [...new Set([start.getFullYear(), end.getFullYear()])].map(async (year) => {
            const response = await fetch('https://brasilapi.com.br/api/feriados/v1/' + year, { signal });
            if (!response.ok) throw Error();
            const rows = await response.json();
            if (!Array.isArray(rows)) throw Error();
            return rows as { date: string; name: string }[];
          }),
        )
      ).flat(),
  });
  const personal = useQuery({
    queryKey: ['calendar-private', uid],
    enabled: !!uid && active('personal'),
    retry: false,
    queryFn: () => runTransaction(db, async (tx) => (await readSpace(tx, uid!)).tasks ?? []),
  });
  const launch = useQuery({
    queryKey: ['calendar-queue', orgId, uid, key(start), key(end)],
    enabled: !!orgId && active('launch'),
    retry: false,
    staleTime: 120000,
    queryFn: async ({ signal }) => {
      const data = await growthRequest<GrowthOverview>(
        orgId!,
        'overview',
        undefined,
        { from: key(start), to: key(end) },
        signal,
      );
      if (!Array.isArray(data.queue)) throw Error();
      return data.queue;
    },
  });
  const agents = useQuery({
    queryKey: ['calendar-stages', orgId, uid],
    enabled: !!orgId && active('agent'),
    retry: false,
    staleTime: 120000,
    queryFn: async () => {
      const rows = await getDocs(query(collection(db, 'organizations', orgId!, 'funnels'), limit(60)));
      return rows.docs.flatMap((doc) => {
        const nodes = doc.data().nodes;
        return !Array.isArray(nodes)
          ? []
          : nodes.flatMap((node) =>
              node?.production?.agentId && typeof node.production.due === 'string'
                ? [
                    {
                      date: node.production.due.slice(0, 10),
                      title: String(node.label || 'Etapa') + ' · ' + String(node.production.agentId),
                      href: '/funnels/' + encodeURIComponent(doc.id),
                    },
                  ]
                : [],
            );
      });
    },
  });
  const years = Array.from(new Set([start.getFullYear() - 1, start.getFullYear(), end.getFullYear()]));
  const fiscal = useQuery({
    queryKey: ['agendaFiscal188', uid, orgId, years],
    enabled: active('fiscal'),
    retry: false,
    staleTime: 120000,
    queryFn: async () => {
      const results = await Promise.all(
        years.map(async (year) => {
          const response = await authFetch('/api/system_handler?action=books58', {
            method: 'POST',
            body: JSON.stringify({ op: 'year188', month: year + '-01' }),
          });
          if (!response.ok) throw Error('Falha na agenda fiscal');
          const data = (await response.json()) as {
            rows: { key: string; events?: { name: string; date: string; paid: boolean }[] }[];
          };
          return data.rows.flatMap((row) =>
            (row.events || []).map((event) => ({ ...event, month: row.key })),
          );
        }),
      );
      return results.flat();
    },
  });
  const events = new Map<string, Item[]>();
  function add(day: string | undefined, item: Item) {
    if (day && active(item.source)) {
      const values = events.get(day) ?? [];
      values.push(item);
      events.set(day, values);
    }
  }
  fiscal.data?.forEach((item) =>
    add(item.date, {
      source: 'fiscal',
      title: item.name + (item.paid ? ' · Pago' : ' · Aberto'),
      href: '/finance?fiscal=tributos&month=' + item.month,
    }),
  );
  clients.forEach((client) => {
    add(client.nextDueDate, { source: 'finance', client, title: client.name });
    add(client.deliveryDate, { source: 'production', client, title: client.name });
  });
  holidays.data?.forEach((h) => add(h.date, { source: 'holiday', title: h.name }));
  personal.data?.forEach((t) => {
    if (!t.completed && !t.trashedAt)
      add(t.due, {
        source: 'personal',
        title: t.label,
        href: '/workspace?tab=tasks&item=' + encodeURIComponent(t.id),
      });
  });
  launch.data?.forEach((t) => {
    if (t.status !== 'cancelled' && Number.isFinite(t.scheduledAt))
      add(key(new Date(t.scheduledAt)), {
        source: 'launch',
        title: t.title,
        href: '/operation-desk?view=distribution',
      });
  });
  agents.data?.forEach((t) => add(t.date, { source: 'agent', title: t.title, href: t.href }));
  const listing = view === 'list' || view === 'week';
  const dated = listing ? days.filter((d) => events.has(key(d))) : [date];
  return (
    <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-7">
      <div className="mx-auto max-w-5xl space-y-4 pb-24">
        <header className="flex flex-wrap justify-between gap-3">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <CalendarDays className="text-primary-400" />
            Agenda
          </h2>
          <nav className="flex flex-wrap">
            {(Object.keys(views) as (keyof typeof views)[]).map((v) => (
              <button key={v} className={control} aria-pressed={v === view} onClick={() => change(v)}>
                {views[v]}
              </button>
            ))}
          </nav>
        </header>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(sources) as Source[]).filter(allowed).map((s) => (
            <button
              key={s}
              className={control}
              aria-pressed={active(s)}
              onClick={() => set(active(s) ? filters.filter((v) => v !== s) : [...filters, s])}
            >
              <span className={'size-2 rounded-full ' + sources[s][1]} />
              {sources[s][0]}
            </button>
          ))}
        </div>
        {(
          [
            ['fiscal', fiscal],
            ['holiday', holidays],
            ['personal', personal],
            ['launch', launch],
            ['agent', agents],
          ] as const
        ).map(
          ([s, q]) =>
            active(s) && (
              <p key={s} className="text-xs text-text-muted empty:hidden" role="status">
                {q.isError
                  ? sources[s][0] + ' indisponíveis.'
                  : q.isFetching
                    ? 'Consultando ' + sources[s][0] + '…'
                    : s === 'fiscal'
                      ? 'Vencimentos registrados nas competências do período e do ano anterior.'
                      : s === 'agent'
                        ? 'Prazos com agente vinculado nos primeiros 60 funis.'
                        : s === 'launch'
                          ? 'Até 100 itens da fila de publicações, no horário do dispositivo.'
                          : ''}
              </p>
            ),
        )}
        <div className="flex flex-wrap items-center gap-1">
          <button className={control} aria-label="Período anterior" onClick={() => shift(-1)}>
            <ChevronLeft size={16} />
          </button>
          <strong className="capitalize">
            {view === 'week'
              ? format(start, 'dd/MM') + ' – ' + format(end, 'dd/MM/yyyy')
              : format(date, view === 'day' ? 'dd MMM yyyy' : 'MMMM yyyy', { locale: ptBR })}
          </strong>
          <button className={control} aria-label="Próximo período" onClick={() => shift(1)}>
            <ChevronRight size={16} />
          </button>
          <button className={control} onClick={() => setDate(new Date())}>
            Hoje
          </button>
        </div>
        <div className={view === 'month' ? 'grid gap-4 lg:grid-cols-[1.3fr_1fr]' : ''}>
          {view === 'month' && (
            <section className="hub-panel grid grid-cols-7 gap-1 p-2 sm:p-4 text-center self-start">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <span className="py-2 text-text-muted text-xs" key={i}>
                  {d}
                </span>
              ))}
              {days.map((d, i) => {
                const items = events.get(key(d)) ?? [];
                return (
                  <button
                    key={key(d)}
                    style={i === 0 ? { gridColumnStart: start.getDay() + 1 } : undefined}
                    aria-label={format(d, 'dd/MM/yyyy') + ' · ' + items.length + ' eventos'}
                    aria-pressed={isSameDay(d, date)}
                    aria-current={isToday(d) ? 'date' : undefined}
                    className="flex flex-col items-center justify-center rounded-lg h-11 sm:h-16 text-sm hover:bg-white/5 aria-pressed:bg-primary-500/20 aria-pressed:ring-1 aria-pressed:ring-primary-400 aria-[current=date]:text-primary-400"
                    onClick={() => setDate(d)}
                  >
                    {d.getDate()}
                    <span className="flex gap-0.5 mt-1 h-1.5">
                      {Array.from(new Set(items.map((t) => t.source))).map((s) => (
                        <span key={s} className={'size-1 rounded-full ' + sources[s][1]} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </section>
          )}
          <section className="hub-panel min-w-0 p-4 space-y-4" aria-live="polite">
            {!dated.length && <p>Nenhum compromisso no período selecionado.</p>}
            {dated.map((d) => (
              <div key={key(d)}>
                <h3 className="font-semibold capitalize mb-2">
                  {format(d, 'EEEE, dd MMM', { locale: ptBR })}
                </h3>
                {!events.has(key(d)) && (
                  <p className="text-sm text-text-muted">Sem compromissos nas fontes selecionadas.</p>
                )}
                {events.get(key(d))?.map((e, i) => {
                  const c = e.client;
                  const content = (
                    <div className="py-3 border-t border-current/10 break-words text-left">
                      <p className="text-xs text-text-muted">
                        <span className={'inline-block mr-2 size-2 rounded-full ' + sources[e.source][1]} />
                        {sources[e.source][0]}
                      </p>
                      {e.title}
                      {c && e.source === 'finance' && (
                        <p className="text-sm">
                          <PrivateMoney value={contractedPrice(c)} /> ·{' '}
                          {c.paymentStatus === 'RECEIVED'
                            ? 'Recebido'
                            : c.paymentStatus === 'OVERDUE'
                              ? 'Em atraso'
                              : 'Previsto'}
                        </p>
                      )}
                    </div>
                  );
                  return c ? (
                    <button
                      key={i}
                      className="block w-full hover:text-primary-400"
                      onClick={() => onClientClick(c)}
                    >
                      {content}
                    </button>
                  ) : e.href ? (
                    <Link key={i} className="block hover:text-primary-400" to={e.href}>
                      {content}
                    </Link>
                  ) : (
                    <div key={i}>{content}</div>
                  );
                })}
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}

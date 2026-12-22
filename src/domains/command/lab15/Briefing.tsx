import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@auth';
import { useClients } from '@/hooks/queries/useClients';
import { useTransactions } from '@/hooks/queries/useFinance';
import { growthRequest } from '@/shared/growth/growthApi';
import type { Sale } from '../BusinessView';
import { brl, todayBR } from '../laboratory';

export default function Briefing({ orgId, uid }: { orgId: string; uid: string }) {
  const { userProfile } = useAuth();
  const [params] = useSearchParams();
  const [minimum, set] = useState(() => Number(params.get('min')) || 0);
  const [today, day] = useState(todayBR);
  useEffect(() => {
    const timer = setInterval(() => day(todayBR()), 60000);
    return () => clearInterval(timer);
  }, []);
  const midnight = Date.parse(today + 'T00:00:00-03:00');
  const from = new Date(midnight - 7 * 86400000).toISOString().slice(0, 10);
  const first = Date.parse(today.slice(0, 8) + '01T00:00:00-03:00');
  const tx = useTransactions(true, Math.min(first, midnight - 7 * 86400000));
  const received = (tx.data || []).reduce(
    (sum, t) =>
      t.status === 'PAID' &&
      t.type === 'INCOME' &&
      (t.paymentDate ?? t.date) >= first &&
      (t.paymentDate ?? t.date) <= Date.now()
        ? sum + t.amount
        : sum,
    0,
  );
  let goal = 0;
  try {
    goal =
      Number(
        JSON.parse(localStorage.getItem(JSON.stringify(['hub.goals.v1', orgId, uid, first])) || 'null')
          ?.revenue,
      ) || 0;
  } catch {
    /* no local goal */
  }
  const elapsed =
    Number(today.slice(-2)) / new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate();
  const clients = useClients();
  const report = useQuery({
    queryKey: ['business', orgId, uid, from, today],
    queryFn: ({ signal }) =>
      growthRequest<{ sales: Sale[]; partial: boolean; invalid: number }>(
        orgId,
        'business',
        undefined,
        { from, to: today },
        signal,
      ),
    staleTime: 90000,
    refetchInterval: 180000,
    retry: 1,
  });
  const sales = report.data?.sales || [];
  const revenue = (n: number) =>
    sales
      .filter((s) => s.at >= midnight - n * 86400000 && s.at < midnight + (1 - n) * 86400000)
      .reduce((a, s) => a + s.cents, 0) / 100;
  const yesterday = revenue(1),
    week = revenue(7),
    current = revenue(0);
  const dues = clients.data?.filter((c) => c.nextDueDate === today) || [];
  const deliveries = clients.data?.filter((c) => c.deliveryDate === today) || [];
  const pending =
    tx.data
      ?.filter(
        (t) =>
          (t.status === 'PENDING' || t.status === 'OVERDUE') &&
          t.date >= midnight - 7 * 86400000 &&
          t.date < midnight + 86400000,
      )
      .sort((a, b) => b.amount - a.amount) || [];
  const costs =
    tx.data
      ?.filter(
        (t) =>
          t.type === 'EXPENSE' &&
          t.date >= midnight - 7 * 86400000 &&
          t.date <= Date.now() &&
          t.amount > minimum,
      )
      .sort((a, b) => b.amount - a.amount) || [];
  const hour = new Date(Date.now() - 10800000).getUTCHours();
  return (
    <section className="space-y-5 text-sm">
      <header>
        <p className="text-primary-400">Meu dia · Brasília</p>
        <h2 className="text-2xl font-semibold">
          {hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'},{' '}
          {userProfile?.displayName?.split(' ')[0] || 'bem-vindo'}
        </h2>
      </header>
      {goal > 0 && tx.data && !tx.isError && (
        <Link to="/operations?tab=council" className="block text-primary-400">
          Meta mensal de recebimentos · {brl(received)} de {brl(goal)} ·{' '}
          {received >= goal
            ? 'Atingida'
            : received < elapsed * goal
              ? 'Abaixo do ritmo diário'
              : 'Dentro do ritmo diário'}{' '}
          →
        </Link>
      )}
      {report.data ? (
        <div className="hub-panel p-5">
          <p>Receita comercial e comissões de hoje</p>
          <strong className="text-3xl">{brl(current)}</strong>
          <p className="mt-2">
            Ontem {brl(yesterday)} · Mesmo dia da semana passada {brl(week)} · Diferença até agora{' '}
            {brl(current - week)}
          </p>
          {(report.data.partial || !!report.data.invalid) && (
            <p role="alert">Dados incompletos. Confira a qualidade antes de decidir.</p>
          )}
          <Link className="text-primary-400" to="/business?tab=vendas">
            Conferir vendas →
          </Link>
        </div>
      ) : (
        <p>{report.isError ? 'Vendas indisponíveis' : 'Consultando vendas…'}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="hub-panel space-y-3 p-5">
          <h3 className="font-semibold">Agenda de hoje</h3>
          {clients.isError || clients.isPending ? (
            <p>Agenda indisponível ou carregando</p>
          ) : (
            <>
              <p>
                {deliveries.length} entregas · {dues.length} vencimentos
              </p>
              {[...deliveries, ...dues].slice(0, 6).map((c, i) => (
                <p key={i}>
                  {c.name} · {i < deliveries.length ? 'Entrega' : 'Vencimento'}
                </p>
              ))}
            </>
          )}
          <Link className="text-primary-400" to="/calendar">
            Abrir agenda →
          </Link>
        </div>
        <div className="hub-panel space-y-3 p-5">
          <h3 className="font-semibold">Pendências desde {from} até hoje</h3>
          {tx.isError || tx.isPending ? (
            <p>Financeiro indisponível ou carregando</p>
          ) : pending.length ? (
            pending.slice(0, 6).map((t) => (
              <p key={t.id}>
                {t.type === 'EXPENSE' ? 'Pagar' : 'Receber'} · {t.description} · {brl(t.amount)}
              </p>
            ))
          ) : (
            <p>Sem pendências no intervalo.</p>
          )}
          <Link className="text-primary-400" to="/finance">
            Abrir financeiro →
          </Link>
        </div>
      </div>
      <details open={params.has('min')} className="hub-panel space-y-3 p-5">
        <summary className="cursor-pointer">Despesas desde {from}</summary>
        <label>
          Acima de R${' '}
          <input
            type="number"
            min="0"
            value={minimum}
            onChange={(e) => set(+e.target.value)}
            className="rounded-lg p-2"
          />
        </label>
        {tx.isError || tx.isPending ? (
          <p>Consulta indisponível ou carregando</p>
        ) : (
          <>
            <p>
              {costs.length} lançamentos · {brl(costs.reduce((a, t) => a + t.amount, 0))}
            </p>
            {costs.slice(0, 20).map((t) => (
              <p key={t.id}>
                {t.description} · {brl(t.amount)}
              </p>
            ))}
          </>
        )}
      </details>
      <nav className="flex flex-wrap gap-5 text-primary-400">
        <Link to="/business?tab=riscos">Riscos →</Link>
        <Link to="/business?tab=decisoes">Decisões →</Link>
        <Link to="/business?tab=qualidade">Qualidade →</Link>
        <Link to="/business?tab=simulador">Metas →</Link>
      </nav>
    </section>
  );
}

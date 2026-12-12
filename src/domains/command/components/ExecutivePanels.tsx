import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, CircleDollarSign, GitFork, Plus, TrendingUp, Megaphone, ChartNoAxesCombined } from 'lucide-react';
import { useCRM } from '@crm';
import { useOfficeRuntime } from '@nexus';
import type { MonthTotals } from '../hooks/useExecutiveCash';

export const widgetIcons = { revenue: TrendingUp, cash: CircleDollarSign, agent: Bot, links: GitFork };

function money(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function CashPanel({ revenue, totals, message, large }: {
  revenue: boolean; totals?: MonthTotals; message?: string; large: boolean;
}) {
  if (!totals) return <p role="status">{message ?? 'Carregando lançamentos…'}</p>;
  const { daily, income, expenses, balance, margin, receipts } = totals;
  const max = Math.max(1, ...daily);
  return <Link to="/finance" className="orbit-report">
    <span className="orbit-number" data-negative={!revenue && balance < 0}>{money(revenue ? income : balance)}</span>
    {revenue ? <>
      <span>{money(daily[daily.length - 1])} hoje</span>
      {large && receipts > 0 && <div className="orbit-bars" role="img" aria-label="Receita diária desde o início do mês">
        {daily.map((amount, index) => <span key={index} title={`Dia ${index + 1} · ${money(amount)}`} style={{ height: Math.max(2, amount / max * 100) + '%' }} />)}
      </div>}
      <dl>
        <div><dt>Recebimentos</dt><dd>{receipts}</dd></div>
        <div><dt>Valor médio</dt><dd>{receipts ? money(income / receipts) : '—'}</dd></div>
      </dl>
    </> : <>
      <span>Saldo realizado</span>
      <dl>
        <div><dt>Receitas</dt><dd className="orbit-positive">{money(income)}</dd></div>
        <div><dt>Despesas</dt><dd data-negative={expenses > 0}>{money(expenses)}</dd></div>
        <div><dt>Margem</dt><dd data-negative={balance < 0}>{margin === null ? '—' : margin.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 2 })}</dd></div>
      </dl>
      {large && <span>Saldo dividido pela receita bruta dos lançamentos pagos no mês.</span>}
    </>}
    <span className="orbit-cta">Ver financeiro <ArrowUpRight size={14} /></span>
  </Link>;
}

export function AgentPanel({ org, large, masked }: { org?: string; large: boolean; masked: boolean }) {
  const { snapshot, loading, error } = useOfficeRuntime(org);
  const { clients, supportRequests } = useCRM();
  const overdue = clients.some(client => client.paymentStatus === 'OVERDUE' || client.status === 'Inadimplente');
  const pending = supportRequests.some(request => request.status !== 'concluido');
  const agent = snapshot?.agents.find(item => [item.id, item.name].some(text => text.toLowerCase().replace(/\s/g, '') === 'davinci'));
  const active = snapshot?.agents.filter(item => item.status !== 'offline');
  const status = loading ? 'Verificando conexão…' : error ? 'Status indisponível'
    : !agent ? 'Sem sinal do Davinci' : ({
      working: 'Em tarefa', review: 'Em revisão', idle: 'Disponível', break: 'Em pausa', offline: 'Offline', blocked: 'Bloqueado',
    })[agent.status];
  return <div className="orbit-agent">
    <div className="orbit-row"><strong>Davinci</strong><span className={!error && agent && ['working', 'idle'].includes(agent.status) ? 'orbit-positive' : ''}>{status}</span></div>
    {active && !error && !masked && <p>{active.length} de {snapshot?.agents.length} agentes conectados</p>}
    {large && !masked && !error && agent && agent.status !== 'offline' && <p>{agent.task}</p>}
    {overdue && <Link className="orbit-cta" to="/billing">Ver clientes em atraso <ArrowUpRight size={14} /></Link>}
    {pending && <Link className="orbit-cta" to="/support">Atendimentos pendentes <ArrowUpRight size={14} /></Link>}
    <Link className="orbit-cta" to="/workspace/office">Abrir Hub Office <ArrowUpRight size={14} /></Link>
    <Link className="orbit-cta" to="/operations">Central de Operações <ArrowUpRight size={14} /></Link>
  </div>;
}

export function QuickLinks({ large }: { large: boolean }) {
  const links = [
    { to: '/offers', label: 'Laboratório de Ofertas', icon: Plus },
    { to: '/funnels', label: 'Arquiteto de Funis', icon: GitFork },
    { to: '/hub-ads', label: 'Criativos e HubAds', icon: Megaphone },
    { to: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  ];
  return <nav aria-label="Atalhos de produção">
    {links.map(({ to, label, icon: Icon }) => <Link key={to} to={to}><Icon size={15} />{label}<ArrowUpRight size={14} /></Link>)}
    {large && <><Link to="/growth">Crescimento <ArrowUpRight size={14} /></Link><Link to="/settings">Configurações e tema <ArrowUpRight size={14} /></Link></>}
  </nav>;
}

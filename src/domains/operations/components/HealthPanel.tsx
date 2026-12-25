import { Shield } from '../shield/Shield';
import { SessionHealth } from './SessionHealth';
import { Link } from 'react-router-dom';
import { Activity, Cable, DatabaseBackup, Download, ListChecks, Server } from 'lucide-react';
import { Button } from '@shared/design-system';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Overview } from '@/shared/operations/contracts';
import { formatDate, formatMoney, providerMeta } from '../operationsMeta';
import { gatewayIsFresh } from '../operationsSync';
import { Status } from './OperationsElements';

function budgetLine(spent: number, reserved: number, limit: number) {
  const available = limit - spent - reserved;
  return { spent, reserved, limit, available, warning: available <= limit * .2 };
}

export default function HealthPanel({ data, stale, orgId }: { data: Overview; stale: boolean; orgId?: string }) {
  const { usage, policy, runtime, connections, executions, agents } = data;
  const masked = useHubPrivacy();
  const show = (value: string | number) => masked ? '****' : value;
  const fresh = !stale && Boolean(runtime && runtime.lastSeenAtMs <= Date.now()) && gatewayIsFresh(runtime);
  const host = runtime?.host;
  const enabled = connections.filter(item => item.enabled);
  const connectionErrors = enabled.filter(item => item.status === 'error');
  const waiting = executions.filter(item => item.status === 'queued' || item.status === 'awaiting_connection');
  const running = executions.filter(item => item.status === 'running');
  const services = Object.entries(runtime?.services || {});
  const pendingServices = ['hermes','postgres','akita','backup','evolution','telegram','stt'].filter(name=>!runtime?.services?.[name]);
  const backup = (fresh ? services : []).find(([name]) => /^(backup|backups)$/i.test(name))?.[1];
  const healthSummary = [
    { label: 'Gateway da VPS', value: fresh ? 'Sinal recente' : runtime ? 'Sinal antigo' : 'Aguardando conexão', note: 'Último sinal · ' + show(formatDate(runtime?.lastSeenAtMs)), icon: Server, tone: fresh ? 'success' : 'warning' },
    { label: 'Conexões habilitadas', value: show(enabled.length), note: connectionErrors.length ? show(connectionErrors.length) + ' com erro informado' : 'Consulte a verificação de cada provedor abaixo', icon: Cable, tone: connectionErrors.length ? 'critical' : 'neutral' },
    { label: 'Na fila carregada', value: show(waiting.length), note: show(running.length) + ' em execução · amostra dos últimos 50 pedidos', icon: ListChecks, tone: waiting.length ? 'warning' : 'neutral' },
    { label: 'Monitoramento de backup', value: backup ? backup.status === 'ready' ? 'Disponível' : backup.status === 'error' ? 'Erro informado' : 'Sem confirmação' : 'Não informado', note: backup?.note ? String(show(backup.note)) : 'A VPS ainda não informou o resultado dos backups', icon: DatabaseBackup, tone: backup?.status === 'error' ? 'critical' : 'neutral' },
  ];
  const [year, month, day] = usage.day.split('-').map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const projected = Math.round(usage.monthlySpentCents / day * days);
  const budgets = [
    { label: 'Hoje', ...budgetLine(usage.dailySpentCents, usage.dailyReservedCents, policy.dailyBudgetCents) },
    { label: 'Mês', ...budgetLine(usage.monthlySpentCents, usage.monthlyReservedCents, policy.monthlyBudgetCents) },
  ];
  const recent = executions.filter(item => new Date(item.createdAtMs).toISOString().slice(0,10) === usage.day);
  const errors = executions.filter(item => item.status === 'failed');
  const alerts = [
    stale && 'Falha na atualização. O relatório mostra a última leitura disponível.',
    !fresh && 'Gateway sem sinal recente. Verifique a conexão da VPS.',
    fresh && host?.cpuPercent !== undefined && host.cpuPercent >= 85 && 'Uso elevado de CPU na última leitura.',
    policy.paused && 'Novas execuções estão pausadas.',
    ...connections.filter(item => item.enabled && item.status === 'error').map(item => providerMeta[item.id].name + ' requer atenção.'),
    ...budgets.filter(item => item.warning).map(item => item.label + (item.available <= 0 ? ' · Sem saldo para novas reservas.' : ' · Restam até 20% do limite.')),
    projected > policy.monthlyBudgetCents && 'A projeção ultrapassa o orçamento mensal.',
  ].filter((item): item is string => Boolean(item));
  const agentName = (id: string) => agents.find(agent => agent.id === id)?.name || id;
  const summary = [
    ['Pedidos do dia', recent.length],
    ['Concluídos', recent.filter(item => item.status === 'completed').length],
    ['Para revisão', recent.filter(item => item.status === 'awaiting_review').length],
    ['Falhas', recent.filter(item => item.status === 'failed').length],
  ] as const;
  const coverage = 'Pedidos criados no dia UTC entre as 50 execuções mais recentes. Consumo de todos os agentes, incluindo estimativas por reserva quando não há custo informado.';
  const resources = [
    ['CPU', host?.cpuPercent === undefined ? undefined : host.cpuPercent.toFixed(1) + '%'],
    ['Memória em uso', host?.memoryUsedMB === undefined ? undefined : Math.round(host.memoryUsedMB) + ' MB'],
    ['Disco em uso', host?.diskUsedMB === undefined ? undefined : Math.round(host.diskUsedMB) + ' MB'],
    ['Tempo ligado', host?.uptimeSeconds === undefined ? undefined : Math.floor(host.uptimeSeconds / 60) + ' min'],
  ];
  function download() {
    if (masked || document.documentElement.dataset.hubPrivacy === 'active') return;
    const text = [
      'Hub Central · Operações · ' + usage.day + ' UTC', coverage, '',
      ...summary.map(([label, value]) => label + ' · ' + value),
      ...budgets.map(b => b.label + ' · gasto ' + formatMoney(b.spent) + ' · reservado ' + formatMoney(b.reserved) + ' · limite ' + formatMoney(b.limit)),
      'Projeção mensal · ' + formatMoney(projected), '',
      'Último sinal da VPS · ' + formatDate(runtime?.lastSeenAtMs),
      ...resources.map(([label, value]) => label + ' · ' + (value ?? 'Não informado')),
      ...alerts, '', 'Falhas recentes',
      ...errors.map(item => [formatDate(item.updatedAtMs), agentName(item.agentId), item.errorCode || 'Sem código', item.id].join(' · ')),
    ].join('\n');
    const href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.download = 'hub-operacoes-' + usage.day + '.txt';
    link.href = href;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return <>
    <section className="ops-overview-intro">
      <div><h2>Saúde da infraestrutura</h2><p>Relatório diário · {show(usage.day)} UTC</p></div>
      <Button type="button" variant="secondary" disabled={masked} onClick={download} className="gap-2"><Download size={16}/> Baixar relatório</Button>
    </section>
    <div className="hub-metric-grid my-5" aria-label="Resumo da saúde operacional">
      {healthSummary.map(({ label, value, note, icon: Icon, tone }) => <div className="hub-metric-tile" data-hub-metric-tone={tone} key={label}>
        <Icon size={19} data-hub-metric-icon aria-hidden="true"/>
        <span data-hub-metric-label>{label}</span><strong data-hub-metric-value data-hub-metric-tone={tone}>{value}</strong>
        <span data-hub-metric-note>{note}</span>
      </div>)}
    </div>
    <SessionHealth masked={masked}/>
    {orgId && !masked && <Shield runtime={fresh ? runtime : null} orgId={orgId} events={data.events || []} expires={data.server?.expiresSoon} stale={stale}/>}
    <div className="ops-actions flex-wrap" aria-label="Atalhos de diagnóstico">
      <a className="ops-text-button" href="#health-connections">Ver conexões</a>
      <a className="ops-text-button" href="#health-failures">Revisar falhas</a>
      <Link className="ops-text-button" to="/business?tab=distribuicao">Sincronização de canais</Link>
    </div>
    {alerts.length > 0 && <ul className="ops-feedback ops-feedback-error flex-col !items-start" role="status">
      {alerts.map(alert => <li key={alert}>{alert}</li>)}
    </ul>}
    <section className="ops-divider">
      <h3>Atividade dos agentes</h3>
      <dl className="ops-activity-summary">{summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{show(value)}</dd></div>)}</dl>
      <p className="ops-note">{coverage}</p>
      <ul className="ops-recent-list">{budgets.map(b => <li key={b.label}>
        <div><strong>{b.label} · {show(formatMoney(b.spent))} utilizados de {show(formatMoney(b.limit))}</strong>
          <small>{show(formatMoney(b.reserved))} reservados · {show(formatMoney(Math.max(0,b.available)))} livres</small></div>
        {!masked && b.limit > 0 && <progress className="max-w-[30%] accent-primary-400" aria-label={b.label + ' · consumo e reservas'} value={Math.min(b.limit, b.spent + b.reserved)} max={b.limit}/>}
      </li>)}</ul>
      <p className="ops-note">Projeção mensal de {show(formatMoney(projected))} pela média dos dias corridos, incluindo o dia em andamento. Exclui reservas abertas e contas dos provedores de infraestrutura.</p>
    </section>
    <section className="ops-divider" id="health-connections">
      <h3>VPS · {fresh ? 'Sinal recente' : 'Sem sinal recente'}</h3>
      <p className="ops-note">Último sinal · {show(formatDate(runtime?.lastSeenAtMs))}</p>
      <dl className="ops-facts">{resources.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ? show(value) : 'Não informado'}</dd></div>)}</dl>
      <h4>Conexões habilitadas</h4>
      {enabled.length === 0 && <p className="ops-note">Nenhuma conexão habilitada. Configure os provedores na aba Conexões e verifique a comunicação antes de iniciar os agentes.</p>}
      <ul className="ops-recent-list">{enabled.map(c => <li key={c.id}><div><strong>{providerMeta[c.id].name}</strong>
        <small>{show(formatDate(c.lastCheckedAtMs))}</small></div><Status value={c.status}/></li>)}</ul>
      <p className="ops-note">Consulte as cotas e faturas diretamente nos provedores. A central ainda não recebe essas medições.</p>
      <div className="ops-actions flex-wrap">
        <a className="ops-text-button" href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer">Firestore ↗</a>
        <a className="ops-text-button" href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare D1 e R2 ↗</a>
        <a className="ops-text-button" href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel ↗</a>
      </div>
    </section>
    <section className="ops-divider">
      <h3 className="flex items-center gap-2"><Activity size={17} aria-hidden="true"/> Serviços informados pela VPS</h3>
      <p className="ops-note">{fresh ? 'Estado recebido no último sinal do gateway.' : 'Sem sinal recente. Os estados abaixo podem estar desatualizados.'}</p>
      {services.length ? <ul className="ops-recent-list">{services.map(([name, service]) => <li key={name}>
        <div><strong>{name}</strong><small>{service.note ? show(service.note) : 'Sem observação adicional'}{service.version ? ' · versão ' + show(service.version) : ''}</small></div>
        <Status value={service.status === 'ready' ? 'connected' : service.status === 'unavailable' ? 'awaiting_server' : service.status === 'unknown' ? 'not_configured' : 'error'}/>
      </li>)}</ul> : <p className="ops-note">Aguardando telemetria dos serviços. O consumo de APIs e o histórico de backups só poderão ser confirmados quando os provedores enviarem essas informações.</p>}
    </section>
    {pendingServices.length>0 && <details className="ops-divider"><summary className="cursor-pointer">Serviços sem telemetria</summary>
      <p className="ops-note">{pendingServices.join(' · ')}</p>
      <p className="ops-note">Aguardando sinal específico de cada serviço. Uma credencial salva não confirma disponibilidade.</p>
    </details>}
    <section className="ops-divider" id="health-failures" ><h3>Falhas nas últimas execuções</h3>
      {errors.length === 0 ? <p className="ops-note">Nenhuma falha entre os pedidos carregados.</p> :
        <ul className="ops-recent-list">{errors.map(item => <li key={item.id}>
          <div><strong>{agentName(item.agentId)} · {item.errorCode || 'Falha sem código'}</strong>
            <small>{show(formatDate(item.updatedAtMs))} · {item.actualCostCents === undefined ? 'Sem custo informado' : (item.costEstimated ? 'Estimativa de ' : '') + show(formatMoney(item.actualCostCents))}</small></div>
          <Link className="ops-text-button" to={'/operations?executionId=' + encodeURIComponent(item.id)}>Revisar pedido</Link>
        </li>)}</ul>}
    </section>
  </>;
}

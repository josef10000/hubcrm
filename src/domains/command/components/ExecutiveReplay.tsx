import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { GlobeSale, GlobeSaleRegion } from '../hooks/useGlobeSales';
import { brDay, currency, type Intelligence } from '@/shared/intelligence';
import { growthRequest } from '@/shared/growth/growthApi';
import { replayDay } from './executiveReplayModel';

const time = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', timeStyle: 'short' });
const ratios = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

function CommercialReport({ org, day }: { org: string; day: string }) {
  const [compare, setCompare] = useState(false);
  const [mode, setMode] = useState<'Receita'|'Sessões'|'Conversão'>('Receita');
  const request = (period: 'today' | 'daily') => ({
    queryKey: ['executive-replay', org, day, period],
    queryFn: ({signal}: {signal: AbortSignal}) => growthRequest<Intelligence>(org, 'intelligence', undefined, { window: period }, signal),
    refetchOnWindowFocus: false, staleTime: 90_000, retry: false,
  });
  const today = useQuery(request('today'));
  const yesterday = useQuery({...request('daily'), enabled: compare});
  if (today.isPending) return <p role="status">Consultando atividade…</p>;
  if (!today.data || today.data.from !== day) return <p role="status">Atividade comercial indisponível.</p>;
  const {metrics, signals, activity, partial, readAt} = today.data;
  const alerts = signals.filter(s => s.priority === 'attention');
  const completed = activity.filter(event => event.module === 'Agentes' && event.status === 'completed').length;
  return <div className="space-y-2 border-t border-current/10 pt-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>Todos os canais · {time.format(readAt)}</strong>
      <button type="button" aria-expanded={compare} onClick={() => setCompare(!compare)}>{compare ? 'Ocultar ontem' : 'Comparar com ontem'}</button></div>
    {partial.length > 0 && <p>Leitura parcial · {partial.join(' · ')}</p>}
    <div role="group" aria-label="Indicador comercial" className="flex flex-wrap gap-1">
      {(['Receita','Sessões','Conversão'] as const).map(label => <button type="button" key={label} onClick={() => setMode(label)} aria-pressed={mode === label}>{label}</button>)}
    </div>
    <p>{mode === 'Receita' ? currency(metrics.cents)+' · '+metrics.orders+' vendas' : mode === 'Sessões' ?
      metrics.sessions+' sessões · '+metrics.checkouts+' checkouts iniciados' :
      'Pedidos digitais por 100 sessões · '+(metrics.sessions ? ratios.format(metrics.digital * 100 / metrics.sessions) : 'Sem base')+' (totais agregados)'}</p>
    <p>{completed} execuções concluídas</p>
    {compare && <div className="space-y-1">
      <p>Hoje até a consulta · {metrics.orders} vendas · {currency(metrics.cents)}</p>
      {yesterday.isPending ? <p>Consultando ontem…</p> : yesterday.data && yesterday.data.to === brDay(Date.parse(day+'T00:00:00-03:00') - 1) ?
        <p>Ontem completo · {yesterday.data.metrics.orders} vendas · {currency(yesterday.data.metrics.cents)} · {yesterday.data.metrics.sessions} sessões {yesterday.data.partial.length > 0 && '· Leitura parcial'}</p> :
        <p>Ontem indisponível.</p>}
    </div>}
    {alerts.slice(0, 2).map(alert => <Link className="block text-primary-400" key={alert.title} to={alert.link}>{alert.title} · {alert.action} →</Link>)}
    <Link className="inline-block text-primary-400" to="/business?tab=historico">Abrir linha do tempo →</Link>
  </div>;
}

interface Props {
  sales: GlobeSale[];
  day: string;
  org?: string;
  loading: boolean;
  unavailable: boolean;
  show: (region: GlobeSaleRegion) => void;
  sound: boolean;
  toggleSound: () => void;
}

export default function ExecutiveReplay({sales, day, org, loading, unavailable, show, sound, toggleSound}: Props) {
  const { frames, hours, best, regions, cents } = useMemo(() => replayDay(sales, day), [sales, day]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = frames.length - 1;
  const index = Math.min(step, last);
  const frame = frames[index];
  const done = index >= last;
  const sale = frame?.sale;
  const peak = Math.max(...hours, 1);
  const [pulse, setPulse] = useState(0);
  const lat = frame?.location?.lat, lon = frame?.location?.lon;
  useEffect(() => {
    if (lat != null && lon != null) show({ lat, lon });
  }, [show, lat, lon, sale?.id, pulse]);
  useEffect(() => {
    if (!playing) return;
    if (done) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setStep(n => n + 1), 2300 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, done, speed, step]);
  useEffect(() => {
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);
  function seek(next: number) { setPlaying(false); setStep(next); }
  return <section className="hub-panel orbit-replay" aria-label="Hub Replay">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold">Hoje em Brasília</h2>
      <button type="button" aria-pressed={sound} onClick={toggleSound}>
        {sound ? <Volume2 size={15}/> : <VolumeX size={15}/>} Som de novas vendas
      </button>
    </div>
    {loading ? <p role="status">Consultando vendas…</p> : unavailable ? <p role="status">Vendas indisponíveis.</p> :
      !frame ? <p>Nenhuma venda confirmada no globo hoje.</p> : <>
      <div>
        <p className="text-text-muted">Vendas do globo · {frames.length} pedidos</p>
        <strong className="orbit-number">{currency(cents)}</strong>
        <p>{regions} regiões identificadas{best && <> · Mais vendido no checkout por nome · {best[0]} ({best[1]})</>}</p>
      </div>
      <div>
        <div className="orbit-bars" role="img" aria-label={hours.map((n,h) => n ? h+'h, '+n+' vendas' : '').filter(Boolean).join('. ')}>
          {hours.map((count, h) => <span key={h} title={h+'h · '+count+' vendas'} style={{height: count ? (count / peak * 100)+'%' : '2px', opacity: h === frame.hour ? 1 : count ? .5 : .13}}/>)}
        </div>
        <div className="flex justify-between text-xs text-text-muted"><span>00h</span><span>12h</span><span>23h</span></div>
      </div>
      <div>
        <strong>{time.format(frame.sale.paidAt)} · {frame.sale.productName} · {currency(Math.round(frame.sale.amount * 100))}</strong>
        <p>{frame.sale.channel} · {frame.sale.regionName || (frame.location ? 'Região no mapa' : 'Sem localização')}{!frame.location && frame.sale.regionName && ' · Sem coordenadas'}</p>
        <p className="text-text-muted">Pedido {index + 1} de {frames.length} · Acumulado {currency(frame.cents)}</p>
      </div>
      <input aria-label="Escolher venda" className="w-full accent-primary-400" type="range" min={0} max={last} value={index} disabled={!last} onChange={e => seek(Number(e.target.value))}/>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Venda anterior" disabled={!index} onClick={() => seek(index-1)}><SkipBack size={15}/></button>
        <button type="button" className="text-primary-400" onClick={() => {
          if (!playing) { if (done) setStep(0); setPulse(value => value+1); }
          if (last) setPlaying(!playing);
        }}>
          {playing ? <Pause size={15}/> : done ? <RotateCcw size={15}/> : <Play size={15}/>}
          {playing ? 'Pausar' : done ? 'Repetir' : 'Reproduzir'}
        </button>
        <button type="button" aria-label="Próxima venda" disabled={done} onClick={() => seek(index+1)}><SkipForward size={15}/></button>
        {[1, 2, 4].map(value => <button key={value} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</button>)}
      </div>
      <p className="text-xs text-text-muted">Rotas ilustrativas a partir de Brasília aparecem no modo Operação para pedidos com coordenadas.</p>
    </>}
    {org && <CommercialReport org={org} day={day}/>}
  </section>;
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, CheckCircle2, CircleHelp, Clock3, ExternalLink, GitFork, Globe, RefreshCw, Server, XCircle } from 'lucide-react';
import ScreenLayout from '../layouts/ScreenLayout';
import { useCRM } from '@crm';
import { useClients } from '@/hooks/queries/useClients';
import { funnelService } from '@/services/funnelService';
import { FunnelBlueprint } from '@/types';
import { HubSelect } from '@/shared/components/HubSelect';

interface EndpointHealth {
  id: string;
  name: string;
  url: string;
  source: 'http' | 'stored';
  status: 'ONLINE' | 'OFFLINE' | 'STALE' | 'UNMONITORED' | 'CHECKING';
  latencyMs?: number;
  lastChecked?: number;
  statusCode?: number | null;
  error?: string | null;
}
const MAX_STALE_MS = 30 * 60 * 1000;

export default function StatusScreenView() {
  const navigate = useNavigate();
  const { effectiveOrgId, offers = [] } = useCRM();
  const { data: clientsData = [] } = useClients();
  const [endpoints, setEndpoints] = useState<EndpointHealth[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [userFunnels, setUserFunnels] = useState<FunnelBlueprint[]>([]);
  const [selectedFunnelId, setSelectedFunnelId] = useState(() => localStorage.getItem('hubcrm_active_screen_funnel_id') || '');
  const [loadingFunnels, setLoadingFunnels] = useState(true);

  useEffect(() => {
    if (!effectiveOrgId) { setUserFunnels([]); setLoadingFunnels(false); return; }
    let active = true;
    setLoadingFunnels(true);
    funnelService.getFunnels(effectiveOrgId).then(funnels => {
      if (!active) return;
      setUserFunnels(funnels);
      setSelectedFunnelId(current => funnels.some(funnel => funnel.id === current) ? current : funnels[0]?.id || '');
    }).catch(error => console.error('[StatusScreen] Erro ao carregar funis:', error)).finally(() => { if (active) setLoadingFunnels(false); });
    return () => { active = false; };
  }, [effectiveOrgId]);

  const activeFunnel = userFunnels.find(funnel => funnel.id === selectedFunnelId) || userFunnels[0] || null;
  const definitions = useMemo(() => {
    const origin = window.location.origin;
    const items: EndpointHealth[] = [];
    if (effectiveOrgId) {
      items.push({ id: 'main-checkout', name: 'Checkout da organização', url: `${origin}/checkout/${encodeURIComponent(effectiveOrgId)}`, source: 'http', status: 'CHECKING' });
      offers.forEach(offer => items.push({ id: `offer-${offer.id}`, name: `Checkout · ${offer.name}`, url: `${origin}/checkout/${encodeURIComponent(effectiveOrgId)}?offerId=${encodeURIComponent(offer.id)}`, source: 'http', status: 'CHECKING' }));
    }
    clientsData.forEach(client => {
      const record = client as typeof client & { isMonitored?: boolean; monitoring?: { status?: string; latency?: number; lastChecked?: number; statusCode?: number | null; error?: string | null } };
      if (!record.isMonitored || !client.siteLink) return;
      const monitor = record.monitoring || {};
      const checked = Number(monitor.lastChecked) || 0;
      const status = checked && Date.now() - checked > MAX_STALE_MS ? 'STALE' : monitor.status === 'up' ? 'ONLINE' : monitor.status === 'down' ? 'OFFLINE' : 'UNMONITORED';
      items.push({ id: `site-${client.id}`, name: `Site monitorado · ${client.name}`, url: client.siteLink, source: 'stored', status, latencyMs: Number(monitor.latency) || undefined, lastChecked: checked || undefined, statusCode: monitor.statusCode, error: monitor.error });
    });
    return items;
  }, [effectiveOrgId, offers, clientsData]);

  const checkHealth = useCallback(async () => {
    setIsChecking(true);
    const internal = definitions.filter(endpoint => endpoint.source === 'http');
    const results = await Promise.all(internal.map(async endpoint => {
      const started = performance.now();
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch(endpoint.url, { method: 'GET', signal: controller.signal, cache: 'no-store', redirect: 'follow' });
        return { ...endpoint, status: response.ok ? 'ONLINE' as const : 'OFFLINE' as const, statusCode: response.status, latencyMs: Math.round(performance.now() - started), lastChecked: Date.now(), error: response.ok ? null : `HTTP ${response.status}` };
      } catch (error) {
        return { ...endpoint, status: 'OFFLINE' as const, latencyMs: Math.round(performance.now() - started), lastChecked: Date.now(), error: error instanceof Error ? error.message : 'Falha na requisição' };
      } finally { window.clearTimeout(timeout); }
    }));
    const byId = new Map(results.map(result => [result.id, result]));
    setEndpoints(definitions.map(endpoint => endpoint.source === 'http' ? byId.get(endpoint.id) || endpoint : endpoint));
    setIsChecking(false);
  }, [definitions]);

  useEffect(() => {
    setEndpoints(definitions);
    if (!definitions.some(endpoint => endpoint.source === 'http')) return;
    void checkHealth();
    const interval = window.setInterval(() => void checkHealth(), 60_000);
    return () => window.clearInterval(interval);
  }, [definitions, checkHealth]);

  const measured = endpoints.filter(endpoint => endpoint.source === 'http' && endpoint.lastChecked && typeof endpoint.latencyMs === 'number');
  const averageLatency = measured.length ? Math.round(measured.reduce((sum, endpoint) => sum + (endpoint.latencyMs || 0), 0) / measured.length) : null;
  const onlineCount = endpoints.filter(endpoint => endpoint.status === 'ONLINE').length;
  const statusInfo = (status: EndpointHealth['status']) => {
    if (status === 'ONLINE') return { label: 'Respondendo', Icon: CheckCircle2, color: 'text-emerald-300' };
    if (status === 'OFFLINE') return { label: 'Falha / HTTP não OK', Icon: XCircle, color: 'text-rose-300' };
    if (status === 'STALE') return { label: 'Medição antiga', Icon: Clock3, color: 'text-amber-300' };
    if (status === 'CHECKING') return { label: 'Verificando', Icon: RefreshCw, color: 'text-cyan-300' };
    return { label: 'Sem medição', Icon: CircleHelp, color: 'text-gray-400' };
  };

  return (
    <ScreenLayout screenNumber={3} title="STATUS DE CHECKOUTS & SITES" subtitle="Estado baseado em respostas HTTP e medições persistidas pelo monitor do Hub" badgeColor="text-indigo-400 bg-indigo-500/10 border-indigo-500/30" headerExtra={<div className="flex items-center gap-4"><div className="text-xs text-gray-400">HTTP: <b className="text-emerald-300">{onlineCount}</b> de {endpoints.filter(item => item.source === 'http').length} respondendo</div><div className="text-xs text-gray-400">Latência média medida: <b className="text-cyan-300">{averageLatency === null ? '—' : `${averageLatency} ms`}</b></div><button onClick={() => void checkHealth()} disabled={isChecking} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-200"><RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />Verificar</button></div>}>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-white/10 bg-[#080e1c]/90 p-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4"><div><h2 className="flex items-center gap-2 text-sm font-black uppercase text-white"><Globe className="h-4 w-4 text-indigo-300" /> Rotas e sites</h2><p className="mt-1 text-[11px] text-gray-400">Checkout usa resposta HTTP real. Sites externos usam a última medição gravada pelo monitor.</p></div><span className="text-xs text-gray-400">{endpoints.length} itens</span></div>
          <div className="max-h-[65vh] space-y-3 overflow-y-auto pt-4 custom-scrollbar">
            {endpoints.length === 0 ? <div className="flex min-h-48 flex-col items-center justify-center text-center text-gray-400"><Server className="mb-3 h-8 w-8" /><p className="text-sm">Nenhuma rota ou site monitorado.</p><p className="mt-1 text-xs">Adicione ofertas ou configure sites no módulo de monitoramento.</p></div> : endpoints.map(endpoint => {
              const { label, Icon, color } = statusInfo(endpoint.status);
              return <article key={endpoint.id} className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-white/[0.02] p-4"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-white">{endpoint.name}</h3><p className="mt-1 truncate text-[10px] text-gray-500">{endpoint.url}</p><p className="mt-1 text-[10px] text-gray-500">{endpoint.source === 'stored' ? `Medição do monitor ${endpoint.lastChecked ? new Date(endpoint.lastChecked).toLocaleString('pt-BR') : 'indisponível'}` : endpoint.lastChecked ? `Checado ${new Date(endpoint.lastChecked).toLocaleTimeString('pt-BR')}` : 'Aguardando verificação'}{endpoint.error ? ` · ${endpoint.error}` : ''}</p></div><div className="flex shrink-0 items-center gap-3"><div className={`text-right text-xs font-bold ${color}`}><Icon className="ml-auto mb-1 h-4 w-4" />{label}<p className="mt-1 font-mono text-[10px] text-gray-400">{endpoint.latencyMs === undefined ? '—' : `${endpoint.latencyMs} ms`}{endpoint.statusCode ? ` · ${endpoint.statusCode}` : ''}</p></div><a href={endpoint.url} target="_blank" rel="noreferrer" className="rounded-lg bg-white/5 p-2 text-gray-400 hover:text-white" aria-label={`Abrir ${endpoint.name}`}><ExternalLink className="h-3.5 w-3.5" /></a></div></article>;
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#080e1c]/90 p-6 shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4"><div><h2 className="flex items-center gap-2 text-sm font-black uppercase text-white"><GitFork className="h-4 w-4 text-indigo-300" /> Funil configurado</h2><p className="mt-1 text-[11px] text-gray-400">Blueprint salvo no Hub; esta tela não mostra conversões ou visitas reais.</p></div>{userFunnels.length > 0 && <HubSelect value={activeFunnel?.id || ''} onChange={event => { setSelectedFunnelId(event.target.value); localStorage.setItem('hubcrm_active_screen_funnel_id', event.target.value); }} className="max-w-48 rounded-xl border border-white/10 bg-[#080d18] px-3 py-2 text-xs text-white">{userFunnels.map(funnel => <option key={funnel.id} value={funnel.id}>{funnel.title}</option>)}</HubSelect>}</div>
          {loadingFunnels ? <div className="flex min-h-48 items-center justify-center text-sm text-gray-400"><Activity className="mr-2 h-4 w-4 animate-spin" />Carregando configuração…</div> : !activeFunnel ? <div className="flex min-h-48 flex-col items-center justify-center text-center"><GitFork className="mb-3 h-8 w-8 text-gray-500" /><p className="text-sm text-gray-300">Nenhum funil cadastrado</p><button onClick={() => navigate('/funnels')} className="mt-3 rounded-xl bg-indigo-500/20 px-3 py-2 text-xs text-indigo-200">Abrir arquiteto de funis</button></div> : <><div className="mt-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4"><p className="font-semibold text-white">{activeFunnel.title}</p><p className="mt-1 text-xs text-gray-400">{activeFunnel.nodes?.length || 0} etapas cadastradas · configuração, sem telemetria de execução</p></div><div className="mt-3 max-h-[48vh] space-y-2 overflow-y-auto custom-scrollbar">{(activeFunnel.nodes || []).map((node, index) => <div key={node.id} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-3"><div className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 font-mono text-xs text-indigo-300">{index + 1}</span><div><p className="text-xs font-semibold text-gray-100">{node.label}</p><p className="text-[10px] text-gray-500">{node.type} · status cadastrado: {node.status || 'não informado'}</p></div></div></div>)}</div></>}
        </section>
      </div>
    </ScreenLayout>
  );
}

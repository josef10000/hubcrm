import { useState, useEffect, useCallback, useRef } from 'react';
export const services = { film: 'Jellyfin', music: 'Navidrome', book: 'Audiobookshelf' };
export type Kind = keyof typeof services;
export type Job = { id: string; title: string; bytes?: number; status: string; detail?: string };
export type Health = {
  diagnostics?: { host: string | null; backup: string | null; valid: boolean; expiry: string | null };
  month?: { files: number; volume: number };
  available: number;
  total: number;
  services: { kind: Kind; state: string }[];
};
type Metrics = {
  ram: number;
  cpu: number;
  sessions: number | null;
  playing: number | null;
  rx: number | null;
  tx: number | null;
};
const bridge = String(import.meta.env.VITE_MEDIA_ORIGIN || '');
export function configured() {
  try {
    const u = new URL(bridge),
      parts = location.hostname.split('.');
    return (
      u.protocol === 'https:' &&
      u.origin === bridge &&
      u.hostname !== location.hostname &&
      parts.length >= 3 &&
      u.hostname.endsWith('.' + parts.slice(1).join('.'))
    );
  } catch {
    return false;
  }
}
export function useBridge() {
  const [connected, setConnected] = useState(false);
  const [health, setHealth] = useState<Health>();
  const [metrics, setMetrics] = useState<Metrics>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, warn] = useState('');
  const [updated, stamp] = useState('');
  const session = useRef('');
  const active = useRef(new AbortController());
  const disconnect = useCallback(() => {
    const key = session.current;
    session.current = '';
    active.current.abort();
    active.current = new AbortController();
    if (key)
      void fetch(bridge + '/end', {
        method: 'POST',
        credentials: 'include',
        redirect: 'error',
        headers: { 'X-Hub-Session': key },
        keepalive: true,
      }).catch(() => {});
    setConnected(false);
    setHealth(undefined);
    setMetrics(undefined);
    setJobs([]);
    stamp('');
    warn('');
  }, []);
  const call = useCallback(
    async (path: string, method = 'GET', body?: string | File) => {
      if (!configured() || !session.current) throw Error('Conecte a VPS em Infraestrutura.');
      const key = session.current;
      const res = await fetch(bridge + path, {
        method,
        body,
        redirect: 'error',
        credentials: 'include',
        signal:
          body instanceof File
            ? active.current.signal
            : AbortSignal.any([active.current.signal, AbortSignal.timeout(45000)]),
        headers: { 'X-Hub-Session': key },
      });
      if (key !== session.current) throw Error('Sessão encerrada.');
      if (res.status === 401) {
        disconnect();
        warn('Sessão expirada. Pareie novamente.');
        throw Error('Sessão expirada.');
      }
      if (!res.ok)
        throw Error((await res.json().catch(() => ({}))).error || 'Não foi possível concluir a operação.');
      return res.status === 204 ? {} : res.json();
    },
    [disconnect],
  );
  const poll = useCallback(async () => {
    const key = session.current;
    if (!key) return;
    const result = await Promise.allSettled([call('/health'), call('/monitor'), call('/jobs')]);
    if (key !== session.current) return;
    const [h, m, j] = result;
    setHealth(h.status === 'fulfilled' ? h.value : undefined);
    setMetrics(m.status === 'fulfilled' ? m.value : undefined);
    setJobs(j.status === 'fulfilled' ? j.value.jobs : []);
    warn(
      result.some((v) => v.status === 'rejected') ? 'Dados incompletos. Verifique a ponte e os serviços.' : '',
    );
    stamp(new Date().toLocaleTimeString('pt-BR'));
  }, [call]);
  useEffect(() => () => disconnect(), [disconnect]);
  useEffect(() => {
    if (!connected) return;
    void poll();
    const timer = setInterval(() => {
      if (!document.hidden) void poll();
    }, 60000);
    return () => clearInterval(timer);
  }, [connected, poll]);
  async function pair(code: string) {
    if (!configured()) return;
    try {
      const response = await fetch(bridge + '/pair', {
        method: 'POST',
        headers: { 'X-Hub-Pair': code.trim() },
        credentials: 'include',
        redirect: 'error',
        signal: AbortSignal.any([active.current.signal, AbortSignal.timeout(15000)]),
      });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!data.session) throw Error();
      session.current = data.session;
      setConnected(true);
      warn('');
    } catch {
      warn('Falha no pareamento. Verifique o código, a origem HTTPS e o prazo de cinco minutos.');
    }
  }
  return { connected, health, metrics, jobs, error, updated, call, pair, poll, disconnect };
}
export type Bridge = ReturnType<typeof useBridge>;

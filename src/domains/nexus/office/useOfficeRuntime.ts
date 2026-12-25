import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { AgentStatus, OfficeAgent } from './officeModel';

export interface OfficeRuntimeEvent {
  id: string;
  occurredAt: number;
  title: string;
  detail?: string;
  agentId?: string;
}

export interface OfficeRuntimeSnapshot {
  mode: 'live';
  updatedAt: number;
  agents: OfficeAgent[];
  events: OfficeRuntimeEvent[];
}

type RuntimeState = { loading: boolean; snapshot: OfficeRuntimeSnapshot | null; error: boolean };
const validStatuses = new Set<AgentStatus>(['idle', 'working', 'review', 'break', 'blocked', 'offline']);
const fallbackColors = ['#45c5d8', '#54bb82', '#cc83d8', '#d7a44c', '#ec806e', '#668ce0'];

function safeDate(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') {
    try { const time = value.toMillis(); return Number.isFinite(time) ? time : 0; } catch { return 0; }
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function boundedText(value: unknown, fallback: string, max = 120) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback;
}

export function parseOfficeRuntime(raw: Record<string, unknown>): OfficeRuntimeSnapshot | null {
  if (raw.mode !== 'live' || !Array.isArray(raw.agents)) return null;
  const agents = raw.agents.slice(0, 80).flatMap((entry, index): OfficeAgent[] => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    const id = boundedText(item.id, '', 80);
    if (!id) return [];
    const lastSeenAt = safeDate(item.lastSeenAt ?? raw.updatedAt);
    const requestedStatus = validStatuses.has(item.status as AgentStatus) ? item.status as AgentStatus : 'offline';
    const status = Date.now() - lastSeenAt > 120_000 ? 'offline' : requestedStatus;
    const look = typeof item.look === 'number' && Number.isFinite(item.look) ? item.look : index;
    return [{
      id,
      name: boundedText(item.name, `Agente ${index + 1}`, 36),
      role: boundedText(item.role, 'Agente conectado', 48),
      task: boundedText(item.task, status === 'working' ? 'Executando uma tarefa' : 'Aguardando atividade', 120),
      floorId: boundedText(item.floorId, 'floor-main', 100),
      areaId: boundedText(item.areaId, 'ops', 100),
      color: /^#[0-9a-f]{6}$/i.test(String(item.color ?? '')) ? String(item.color) : fallbackColors[index % fallbackColors.length],
      look,
      status,
      update: boundedText(item.update, `Atividade recebida do agente · visto ${new Date(lastSeenAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, 180),
      walking: item.walking === true,
      lastSeenAt,
      ...(typeof item.stepId==='string' && /^[a-f0-9-]{36}$/i.test(item.stepId) ? {stepId:item.stepId} : {}),
      ...(typeof item.taskPath==='string' && /^\/(?!\/)[a-z]/i.test(item.taskPath) && !item.taskPath.includes('\\') ? {taskPath:item.taskPath.slice(0,500)} : {}),
      ...(typeof item.artifactPath==='string' && /^\/(?!\/)[a-z]/i.test(item.artifactPath) && !item.artifactPath.includes('\\') ? {artifactPath:item.artifactPath.slice(0,500)} : {}),
    }];
  });
  const events = Array.isArray(raw.events) ? raw.events.slice(0, 40).flatMap((entry, index): OfficeRuntimeEvent[] => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    const title = boundedText(item.title, '', 100);
    const occurredAt = safeDate(item.occurredAt);
    if (!title || occurredAt <= 0 || occurredAt > Date.now()) return [];
    return [{ id: boundedText(item.id, `event-${index}-${occurredAt}`, 100), occurredAt, title, detail: boundedText(item.detail, '', 180) || undefined, agentId: boundedText(item.agentId, '', 80) || undefined }];
  }) : [];
  const publication = raw.lastPublicationAt;
  if (typeof publication === 'number' && Number.isSafeInteger(publication) && publication > 0)
    events.unshift({id:'publication-'+publication, occurredAt:publication, title:'Publicação confirmada'});
  return { mode: 'live', updatedAt: safeDate(raw.updatedAt), agents, events };
}

// Heartbeats report current work, not completion. Keep only transitions observed
// between two consecutive, fresh snapshots in this session.
export function withOfficeTransitions(previous: OfficeRuntimeSnapshot | null, next: OfficeRuntimeSnapshot, now: number) {
  if (!previous || previous.updatedAt > next.updatedAt || previous.updatedAt <= 0
    || next.updatedAt > now || now - previous.updatedAt >= 120_000) return next;
  const prior = new Map(previous.agents.map(agent => [agent.id, agent]));
  const changes: OfficeRuntimeEvent[] = [];
  for (const agent of next.agents) {
    const before = prior.get(agent.id);
    if (!before || before.status === 'offline' || !agent.taskPath || next.updatedAt === previous.updatedAt) continue;
    const switched = agent.taskPath !== before.taskPath;
    const changed = switched || agent.status !== before.status;
    const label = changed && agent.status === 'working' ? 'Em execução'
      : changed && agent.status === 'review' ? 'Aguardando revisão'
      : changed && agent.status === 'blocked' ? 'Tarefa bloqueada'
      : agent.status !== 'offline' && agent.artifactPath && (switched || agent.artifactPath !== before.artifactPath)
        ? 'Entrega vinculada' : '';
    if (label && !next.events.some(event => event.agentId === agent.id && event.occurredAt > previous.updatedAt)) {
      changes.push({ id: `observed-${agent.id}-${next.updatedAt}`, agentId: agent.id, occurredAt: next.updatedAt,
        title: `${agent.name} · ${label}` });
    }
  }
  const recent = previous.events.filter(event => event.id.startsWith('observed-') && now - event.occurredAt < 120_000);
  return { ...next, events: [...changes, ...next.events, ...recent].sort((a,b) => b.occurredAt - a.occurredAt).slice(0,40) };
}

// Keep a lost live feed distinct from an office that has never been connected.
function lostFeed(previous: RuntimeState): RuntimeState {
  const snapshot = previous.snapshot;
  if (!snapshot) return { loading: false, snapshot: null, error: true };
  return { loading: false, error: true, snapshot: {
    ...snapshot,
    agents: snapshot.agents.map(agent => ({
      ...agent, status: 'offline', walking: false, update: 'Conexão com os agentes interrompida',
    })),
  }};
}

/** Reads the service-owned runtime document; the browser never writes agent activity. */
export function useOfficeRuntime(orgId: string | null | undefined) {
  const [state, setState] = useState<RuntimeState>({ loading: Boolean(orgId), snapshot: null, error: false });
  useEffect(() => {
    if (!orgId) {
      setState({ loading: false, snapshot: null, error: false });
      return;
    }
    setState({ loading: true, snapshot: null, error: false });
    return onSnapshot(doc(db, 'organizations', orgId, 'agent_office', 'runtime'), snapshot => {
      const data = snapshot.exists() ? parseOfficeRuntime(snapshot.data()) : null;
      const now = Date.now();
      setState(previous => !data && previous.snapshot
        ? lostFeed(previous) : { loading: false, snapshot: data && !previous.error ? withOfficeTransitions(previous.snapshot, data, now) : data, error: false });
    }, () => setState(lostFeed));
  }, [orgId]);
  useEffect(() => {
    const timer = window.setInterval(() => setState(previous => {
      if (!previous.snapshot) return previous;
      const agents = previous.snapshot.agents.map(agent => agent.status !== 'offline' && agent.lastSeenAt != null && Date.now() - agent.lastSeenAt > 120_000
        ? { ...agent, status: 'offline' as const, walking: false, update: 'Sem sinal do runtime há mais de 2 minutos' }
        : agent);
      return { ...previous, snapshot: { ...previous.snapshot, agents } };
    }), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return state;
}

import { describe, expect, it } from 'vitest';
import { pilotSchema, type ToolName } from './contracts';
import { allowsTool, insideWindow, pilotGate } from './pilot';

const pilot = pilotSchema.parse({ level: 3, start: '22:00', end: '06:00', taskLimitCents: 100, reviewTools: ['idea.create'] });
const agent = { enabled: true, pilot, updatedAtMs: 100, tools: ['idea.create'] as ToolName[] };
const midnight = Date.parse('2026-10-01T03:00:00Z');

describe('autonomia dos agentes', () => {
  it('respeita o horário de Brasília, inclusive em turnos noturnos', () => {
    expect(insideWindow(pilot, midnight)).toBe(true);
    expect(insideWindow(pilot, midnight + 6 * 3600000)).toBe(false);
    expect(insideWindow(pilot, midnight - 2 * 3600000)).toBe(true);
    expect(insideWindow({ ...pilot, start: '06:00' }, midnight)).toBe(true);
    expect(insideWindow({ ...pilot, start: '03:00' }, midnight)).toBe(false);
  });

  it('invalida a autorização ao alterar o perfil e exige aprovação para agentes antigos', () => {
    expect(pilotGate(agent, {}, midnight)).toBe('approval');
    expect(pilotGate({ ...agent, pilot: undefined }, {}, midnight)).toBe('approval');
    const attempt = { authorizedAtMs: midnight, authorizedVersion: 100 };
    expect(pilotGate(agent, attempt, midnight)).toBe('open');
    expect(pilotGate({ ...agent, updatedAtMs: 101 }, attempt, midnight)).toBe('approval');
    expect(pilotGate({ ...agent, pilot: { ...pilot, taskLimitCents: 0 } }, attempt, midnight)).toBe('blocked');
    expect(pilotGate(agent, attempt, midnight + 7 * 3600000)).toBe('hours');
  });

  it('reserva delegação ao supervisor e limita consultores à leitura', () => {
    expect(allowsTool(3, 'agent.delegate')).toBe(false);
    expect(allowsTool(4, 'agent.delegate')).toBe(true);
    expect(allowsTool(1, 'coding.workspace')).toBe(false);
    expect(allowsTool(1, 'execution.read')).toBe(true);
    expect(allowsTool(0, 'execution.read')).toBe(false);
  });
});

it('sempre exige autorização para pedidos privados do Telegram, mesmo no piloto autônomo',()=>{
  const autonomous = {...agent,tools:[]};
  expect(pilotGate(autonomous,{source:'hub'},midnight)).toBe('open');
  expect(pilotGate(autonomous,{source:'telegram'},midnight)).toBe('approval');
  expect(pilotGate(autonomous,{source:'telegram',authorizedAtMs:midnight,authorizedVersion:100},midnight)).toBe('open');
});

it('requires explicit approval for contextual reads even when autonomy is enabled', () => {
  const reader = { ...agent, tools: ['product.read'] as ToolName[] };
  const context = { contextProductId: 'offer-1' };
  expect(pilotGate(reader, {}, midnight)).toBe('open');
  expect(pilotGate(reader, context, midnight)).toBe('approval');
  const approved = { ...context, authorizedVersion: 100, authorizedAtMs: midnight };
  expect(pilotGate(reader, approved, midnight)).toBe('open');
  expect(pilotGate(agent, approved, midnight)).toBe('blocked');
  expect(pilotGate({ ...reader, updatedAtMs: 101 }, approved, midnight)).toBe('approval');
});

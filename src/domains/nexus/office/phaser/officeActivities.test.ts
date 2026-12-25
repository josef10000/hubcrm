import { describe, expect, it } from 'vitest';
import { officeActivity } from './officeActivities';
import { parseOfficeRuntime, withOfficeTransitions } from '../useOfficeRuntime';

describe('office activity stages', () => {
  it('prepares coffee before drinking it after arrival', () => {
    expect(officeActivity('Pausa para café',0).pose).toBe('use');
    expect(officeActivity('Pausa para café',5000).pose).toBe('drink');
  });
  it('lets players wait while a different player takes a shot', () => {
    expect(officeActivity('Observando a jogada',1000).pose).toBe('stand');
    expect(officeActivity('Preparando a tacada',1000).pose).toBe('play');
  });
  it('accepts internal task destinations and discards external destinations', () => {
    const snapshot=parseOfficeRuntime({mode:'live',agents:[{id:'agent',name:'Agente',lastSeenAt:Date.now(),taskPath:'/products/123',artifactPath:'//untrusted.test'}]});
    expect(snapshot?.agents[0].taskPath).toBe('/products/123');
    expect(snapshot?.agents[0].artifactPath).toBeUndefined();
  });
});

it('alternates observation with writing and allows pauses between sips', () => {
  expect(officeActivity('No quadro de ideias', 0).pose).toBe('stand');
  expect(officeActivity('No quadro de ideias', 4000).pose).toBe('use');
  expect(officeActivity('No quadro de ideias', 10000).pose).toBe('stand');
  expect(officeActivity('Pausa para café', 11000).pose).toBe('stand');
  expect(officeActivity('Pausa para café', 18000).pose).toBe('drink');
  expect(officeActivity('Ouvindo · ambiente', 0).pose).toBe('stand');
  expect(officeActivity('Conversando · ambiente', 3900).pose).toBe('talk');
});

it('shows an observed review once and never infers a successful task from idle', () => {
  const now = Date.now();
  const snapshot = (status: string, updatedAt: number) => parseOfficeRuntime({mode:'live',updatedAt,
    agents:[{ id:'d', name:'Davinci', status, taskPath:'/operations?executionId=x' }]})!;
  const start = snapshot('working', now-100);
  const review = snapshot('review', now-50);
  expect(withOfficeTransitions(null, start, now).events).toEqual([]);
  const event = withOfficeTransitions(start, review, now);
  expect(event.events[0].title).toContain('revisão');
  expect(withOfficeTransitions(event, snapshot('review', now), now).events).toEqual(event.events);
  expect(withOfficeTransitions(start, snapshot('idle', now), now).events).toEqual([]);
  expect(withOfficeTransitions(start, review, now + 150_000).events).toEqual([]);
});

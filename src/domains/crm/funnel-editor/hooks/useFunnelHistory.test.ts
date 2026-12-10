import { describe, expect, it } from 'vitest';
import type { FunnelBlueprint } from '@/types';
import { funnelHistoryReducer, initialFunnelHistory } from './useFunnelHistory';

const document = (title: string): FunnelBlueprint => ({
  id: 'funnel', title, category: 'custom', status: 'draft', orgId: 'org',
  nodes: [], connections: [], createdAt: 1, updatedAt: 1,
});

describe('funnel editing history', () => {
  it('undoes a complete drag gesture and redoes its final position', () => {
    const start = document('Before');
    let state = initialFunnelHistory(start);
    state = funnelHistoryReducer(state, { type: 'begin' });
    for (const title of ['Move 1', 'Move 2', 'Move 3']) state = funnelHistoryReducer(state, { type: 'set', value: previous => ({ ...previous!, title }) });
    state = funnelHistoryReducer(state, { type: 'end' });
    expect(state.past).toEqual([start]);
    state = funnelHistoryReducer(state, { type: 'undo' });
    expect(state.present).toBe(start);
    state = funnelHistoryReducer(state, { type: 'redo' });
    expect(state.present?.title).toBe('Move 3');
  });

  it('drops a group that returns the document to its original contents', () => {
    const start = document('A');
    let state = initialFunnelHistory(start);
    state = funnelHistoryReducer(state, { type: 'begin' });
    state = funnelHistoryReducer(state, { type: 'set', value: { ...start, title: 'Temporary' } });
    state = funnelHistoryReducer(state, { type: 'set', value: { ...start } });
    state = funnelHistoryReducer(state, { type: 'end' });
    expect(state.past).toEqual([]);
    expect(state.present).toBe(start);
  });

  it('keeps different gestures separate and discards the old future after a new edit', () => {
    let state = initialFunnelHistory(document('A'));
    for (const title of ['B', 'C']) state = funnelHistoryReducer(state, { type: 'set', value: document(title) });
    state = funnelHistoryReducer(state, { type: 'undo' });
    expect(state.present?.title).toBe('B');
    state = funnelHistoryReducer(state, { type: 'set', value: document('D') });
    expect(state.future).toEqual([]);
    expect(funnelHistoryReducer(state, { type: 'redo' }).present?.title).toBe('D');
  });

  it('resets all editing history when another document loads', () => {
    let state = initialFunnelHistory(document('Org A'));
    state = funnelHistoryReducer(state, { type: 'set', value: document('Edited') });
    state = funnelHistoryReducer(state, { type: 'reset', value: { ...document('Org B'), orgId: 'other' } });
    expect(state.past).toEqual([]);
    expect(state.future).toEqual([]);
    expect(state.revision).toBe(0);
    expect(funnelHistoryReducer(state, { type: 'undo' }).present?.orgId).toBe('other');
  });

  it('limits history while preserving the most recent document and no-op updates', () => {
    let state = initialFunnelHistory(document('0'));
    for (let i = 1; i <= 125; i++) state = funnelHistoryReducer(state, { type: 'set', value: document(String(i)) });
    expect(state.past).toHaveLength(100);
    expect(state.past[0]?.title).toBe('25');
    expect(funnelHistoryReducer(state, { type: 'set', value: previous => previous })).toBe(state);
  });

  it('restores references, connections and routing as part of the document', () => {
    const start = { ...document('A'), routingStyle: 'bezier' as const, nodes: [{ id: 'one', type: 'offer' as const, subType: 'front_end' as const, label: 'Product', x: 0, y: 0, dataBinding: { source: 'offers' as const, id: 'real-product' } }] };
    let state = initialFunnelHistory(start);
    state = funnelHistoryReducer(state, { type: 'set', value: { ...start, routingStyle: 'orthogonal', nodes: [], connections: [] } });
    state = funnelHistoryReducer(state, { type: 'undo' });
    expect(state.present).toBe(start);
    expect(state.present?.nodes[0].dataBinding?.id).toBe('real-product');
    expect(state.present?.routingStyle).toBe('bezier');
  });
});

import { describe, expect, it } from 'vitest';
import { readWorkspace, valid, visit } from './workspaceSession';

describe('workspace session destinations', () => {
  it('recovers from malformed local persistence', () => {
    expect(readWorkspace('invalid').tabs).toEqual([]);
    expect(readWorkspace('{"tabs":{}}').tabs).toEqual([]);
    expect(readWorkspace(null).expanded).toBe(false);
  });
  it('rejects external destinations and keeps Studio in its separate app', () => {
    for (const path of ['https://evil.example', '//evil.example', '/ideas-studio', '/unknown', '/products?token=private', '/login']) expect(valid(path)).toBe(false);
    const restored = readWorkspace(JSON.stringify({ tabs: ['/products', '//evil.example'], favorites: ['/business?tab=distribuicao', '/ideas-studio'], last: 'https://evil.example', expanded: true }));
    expect(restored).toEqual({ tabs: ['/products'], favorites: ['/business?tab=distribuicao'], last: '/', expanded: true });
  });
  it('detaches named screens without nested links or private query values', () => {
    expect(valid('/mail?tab=Vis%C3%A3o+geral')).toBe(true);
    expect(valid('/chat?view=name@example.com')).toBe(false);
    expect(valid('/products?tab=https%3A%2F%2Fexternal.example')).toBe(false);
  });
  it('bounds session size and retains manual ordering', () => {
    const tabs = Array.from({ length: 20 }, (_, i) => `/business?tab=${i}`);
    expect(readWorkspace(JSON.stringify({ tabs, favorites: tabs })).tabs).toEqual(tabs.slice(0, 12));
    expect(readWorkspace(JSON.stringify({ tabs: ['/products', '/finance'] })).tabs).toEqual(['/products', '/finance']);
  });
});

describe('workspace history', () => {
  it('drops forward navigation after a branch and avoids crossing an unknown session', () => {
    const initial = visit({ keys: [], index: -1 }, 'a', 'POP');
    const next = visit(initial, 'b', 'PUSH');
    const back = visit(next, 'a', 'POP');
    expect(back).toEqual({ keys: ['a', 'b'], index: 0 });
    expect(visit(back, 'c', 'PUSH')).toEqual({ keys: ['a', 'c'], index: 1 });
    expect(visit(back, 'x', 'POP')).toEqual({ keys: ['x'], index: 0 });
    expect(visit(back, 'd', 'REPLACE')).toEqual({ keys: ['d', 'b'], index: 0 });
  });
});

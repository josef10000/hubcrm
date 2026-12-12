import { describe, expect, it } from 'vitest';
import { readWorkspace, valid } from './workspaceSession';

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
  it('bounds session size and retains manual ordering', () => {
    const tabs = Array.from({ length: 20 }, (_, i) => `/business?tab=${i}`);
    expect(readWorkspace(JSON.stringify({ tabs, favorites: tabs })).tabs).toEqual(tabs.slice(0, 12));
    expect(readWorkspace(JSON.stringify({ tabs: ['/products', '/finance'] })).tabs).toEqual(['/products', '/finance']);
  });
});

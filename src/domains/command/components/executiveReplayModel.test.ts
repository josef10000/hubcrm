import { describe, expect, it } from 'vitest';
import { replayDay } from './executiveReplayModel';

describe('Hub Replay', () => {
  it('respects the Brasilia day, aggregates cents and does not invent geography or product sales for bundles', () => {
    const day = '2026-12-14';
    const start = Date.parse(day+'T00:00:00-03:00');
    const record = { id:'one', paidAt:start, amount:.1, productName:'Livro', channel:'Site' };
    const rows = [
      { ...record, id:'physical:combo', productName:'Copo', amount:.2, paidAt:start+86_399_999, regionName:'Recife', regionLat:-8, regionLon:-34 },
      { ...record, id:'yesterday', paidAt:start-1 },
      { ...record, id:'tomorrow', paidAt:start+86_400_000 },
      record,
    ];
    const result = replayDay(rows, day);
    expect(result.frames.map(f => f.sale.id)).toEqual(['one','physical:combo']);
    expect(result.frames.map(f => f.cents)).toEqual([10,30]);
    expect(result.frames[0].location).toBeUndefined();
    expect(result.frames[1].location).toEqual({lat:-8,lon:-34});
    expect(result.hours[0]).toBe(1);
    expect(result.hours[23]).toBe(1);
    expect(result.best).toEqual(['Livro',1]);
    expect(result.regions).toBe(1);
    expect(rows[0].id).toBe('physical:combo');
  });
});

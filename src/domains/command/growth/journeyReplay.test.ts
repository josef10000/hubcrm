import { describe, expect, it } from 'vitest';
import { gapLabel, journeySteps } from './journeyReplay';
import type { JourneyEvent } from '@/shared/growth/contracts';
const event = (id: string, occurredAt: number) => ({ id, occurredAt }) as JourneyEvent;
describe('journey replay', () => {
  it('interleaves confirmed payments with observed contacts in actual time order', () => {
    const steps = journeySteps([event('later', 300000), event('first', 60000)], [
      { id: 'one', status: 'paid', paidAt: 180000, productName: 'Livro', amount: 2000 },
      { id: 'pending', status: 'pending', paidAt: 100000, productName: 'Outro', amount: 1000 },
    ]);
    expect(steps.map(step => step.id)).toEqual(['event-first', 'sale-one', 'event-later']);
    expect(gapLabel(120000)).toBe('2 min');
  });
});

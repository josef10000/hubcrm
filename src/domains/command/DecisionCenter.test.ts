import { describe, expect, it } from 'vitest';
import { buildDecisionFindings, decisionOutcome, decisionContext } from './DecisionCenter';
import type { ApprovalRequest, LaunchPlan } from './operations/operationModel';

describe('decision center', () => {
  it('shows only pending approvals, incomplete plans and actual data issues in priority order', () => {
    const approvals = [
      { id: 'a', title: 'Revisar campanha', status: 'pending' },
      { id: 'b', title: 'Decisão anterior', status: 'approved' },
    ] as ApprovalRequest[];
    const plans = [{ id: 'p', title: 'Lançamento A', steps: [{ id: '1', title: 'Página', done: false, path: '/funnels' }] }] as LaunchPlan[];
    const result = buildDecisionFindings(approvals, plans, [{ id: 'x', name: 'Produto X', missing: ['checkout'] }], [{ channel: 'Sem origem', status: 'paid', estimated: false }], { invalid: 0, duplicates: 0, partial: false });
    expect(result.map(item => item.id)).toEqual(['approval-a', 'launch-p', 'product-x', 'missing-source']);
    expect(result[0].href).toBe('/operation-desk?review=a');
  });
});

it('uses only confirmed post-decision payments for the linked offer', () => {
  const request = { status: 'approved', productId: 'p', decidedAt: 100 } as ApprovalRequest;
  const sale = { origin: 'Digital', productId: 'p', at: 101, cents: 230, estimated: false, channel: 'web', status: 'paid' };
  expect(decisionOutcome(request, [sale, { ...sale, status: 'refunded' }, { ...sale, estimated: true },
    { ...sale, productId: 'q' }, { ...sale, at: 100 }, { ...sale, origin: 'Físico' }]))
    .toEqual({ paid: 1, cents: 230, refunds: 1 });
  expect(decisionOutcome({ ...request, productId: undefined }, [sale])).toBeNull();
  expect(decisionOutcome(request, [])).toBeNull();
  const [finding] = buildDecisionFindings([], [], [], [{ ...sale, status: 'refunded' }]);
  expect(decisionContext(finding).upside).toContain('devolução');
});

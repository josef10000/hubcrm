import { it, expect } from 'vitest';
import { eligibleForDavinci, visibleTo } from './knowledge';
it('does not treat an omitted access list as a public grant when another restricts the audience', () => {
  const doc = { allowedUserIds: ['u'], agentRead: true };
  expect(visibleTo(doc, 'v')).toBe(false);
  expect(visibleTo(doc, 'u')).toBe(true);
  expect(visibleTo(doc, 'v', '', true)).toBe(true);
  expect(eligibleForDavinci(doc)).toBe(false);
  expect(eligibleForDavinci({})).toBe(false);
  expect(eligibleForDavinci({ agentRead: true })).toBe(true);
});

import { expect, it } from 'vitest';
import { conversationTree } from './branches19';
const root = { id: 'a', name: 'A', orgId: 'org' };
const child = { ...root, id: 'b', branch: { source: 'a' } };
it('opens the full available branch from a child without crossing organizations', () => {
  const chats = [
    child,
    root,
    { ...child, id: 'c', branch: { source: 'b' } },
    { ...child, id: 'd', orgId: 'outside' },
  ];
  expect(conversationTree(child, chats).map(({ chat, depth }) => [chat.id, depth])).toEqual([
    ['a', 0],
    ['b', 1],
    ['c', 2],
  ]);
});
it('stops on broken references and cycles', () => {
  const parent = { ...root, branch: { source: 'b' } };
  expect(conversationTree(child, [child])).toHaveLength(1);
  expect(conversationTree(child, [child, parent])).toHaveLength(2);
});

import type { Chat } from '@/types/chat.types';
type BranchChat = Pick<Chat, 'orgId' | 'id' | 'name'> & { branch?: { source?: string } };
export function conversationTree(active: BranchChat, chats: BranchChat[]) {
  const scope = chats.filter((item) => item.orgId === active.orgId);
  const byId = new Map(scope.map((c) => [c.id, c]));
  const children = new Map<string, BranchChat[]>();
  for (const c of scope) {
    const source = c.branch?.source;
    if (!source) continue;
    const list = children.get(source) || [];
    list.push(c);
    children.set(source, list);
  }
  const seen = new Set<string>();
  let root = active;
  while (root.branch?.source && !seen.has(root.id)) {
    const parent = byId.get(root.branch.source);
    if (!parent) break;
    seen.add(root.id);
    root = parent;
  }
  seen.clear();
  const result: { chat: BranchChat; depth: number }[] = [];
  const stack = [{ chat: root, depth: 0 }];
  while (stack.length) {
    const item = stack.pop()!;
    if (seen.has(item.chat.id)) continue;
    seen.add(item.chat.id);
    result.push(item);
    for (const child of children.get(item.chat.id) || []) stack.push({ chat: child, depth: item.depth + 1 });
  }
  return result;
}

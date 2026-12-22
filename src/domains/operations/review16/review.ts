import { approved, expired, normalize, type Memory, type Scope } from '@/shared/memory/library';

export function review(rows: Memory[], scope: Scope, agentId: string, now: number) {
  const active = rows.filter((r) => r.state !== 'Lixeira' && r.state !== 'Rejeitada');
  const subjects = new Map<string, string[]>();
  const texts = new Map<string, string[]>();
  const subject = (m: Memory) => JSON.stringify([normalize(m.subject), normalize(m.title)]);
  for (const r of active) {
    const key = subject(r),
      text = normalize(r.body);
    if (!subjects.has(key)) subjects.set(key, []);
    if (!texts.has(text)) texts.set(text, []);
    subjects.get(key)!.push(r.title);
    texts.get(text)!.push(r.title);
  }
  const today = new Date(now).toISOString().slice(0, 10);
  const memories = approved(rows, agentId, now).filter((m) => !m.expires || m.expires >= today);
  const included = new Set(memories.map((m) => m.body));
  const all = active.map((record) => {
    const shared = record.category !== 'Pessoal' && record.agents.includes(agentId);
    const duplicate = texts.get(normalize(record.body))!;
    const diverges = subjects.get(subject(record))!.length > 1;
    const conflicts =
      duplicate.length > 1
        ? 'Conteúdo repetido · ' + duplicate.slice(0, 3).join(' / ')
        : diverges
          ? 'Versões divergentes do mesmo assunto e título'
          : '';
    const stale = expired(record, now) || (!!record.expires && record.expires < today);
    const available = shared && included.has(record.body);
    return { record, shared, available, stale, conflicts };
  });
  const payload = JSON.stringify({ version: 1, ...scope, agentId, memories });
  const bytes = new TextEncoder().encode(payload).byteLength;
  const valid =
    /^[\w-]{1,80}$/.test(agentId) &&
    /^[\w-]{1,80}$/.test(scope.orgId) &&
    /^[\w-]{1,128}$/.test(scope.userId) &&
    memories.length <= 100 &&
    bytes <= 16000;
  return { all, payload, memories, valid, bytes };
}

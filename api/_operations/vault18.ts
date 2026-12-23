import {infrastructureRef} from './resolver181.js';
import { exportPortable, importPortable } from './portable181.js';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Transaction } from 'firebase-admin/firestore';
import { db } from '../_utils/firebase.js';
import { digest, encryptionReady, matchesSecret, newLease, openSecret, sealSecret } from './security.js';
import { agentRef, configRef } from './store.js';
import { OperationsError, parseInput } from './errors.js';
import { root18, checkProof } from './access18.js';
import { reservation, invoke, testCredential } from './providers18.js';
import {
  available18,
  providers18,
  types18,
  type Vault18,
  type Item18,
  type Key18,
  type Config18,
  type Event18,
  type Provider18,
} from '../../src/shared/operations/secrets18.js';

const id = () => randomUUID().replaceAll('-', '');
const name = z.string().trim().min(2).max(72);
const principal = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,80}$/)
  .refine((s) => !(s in Object.prototype) && !/^__.*__$/.test(s));
const budget = z.number().int().min(0).max(1e11);
const date = z.number().int().min(0).max(8640000000000000);
const capability = z.enum(['models', 'chat', 'repos', 'verify', 'projects']);
const capabilities = z.array(capability).min(1).max(5);
const config = z.object({
  name,
  project: z.string().trim().max(72),
  environment: z.enum(['production', 'test']),
  provider: z.enum(Object.keys(providers18) as [Provider18, ...Provider18[]]),
  kind: z.enum(types18),
  budgetMicros: budget,
  expiresAt: date,
  grants: z.array(z.object({ agentId: principal, capabilities, budgetMicros: budget })).max(20),
});
const secret = z
  .string()
  .min(8)
  .max(16000)
  .refine(
    (s) =>
      s.trim().length >= 8 && Buffer.byteLength(s) <= 30000 && Buffer.byteLength(JSON.stringify(s)) <= 60000,
  );
const issue = z.object({ agentId: principal, capabilities, name, expiresAt: date });
type State = {
  locked: boolean;
  month: string;
  items: Item18[];
  keys: (Key18 & { hash: string })[];
  events: Event18[];
};
const month = () => new Date().toISOString().slice(0, 7);
function fail(message = 'Acesso negado ou permissão expirada.', status = 403): never {
  throw new OperationsError(status, 'vault_denied', message);
}
function storage(org: string, item: Item18) {
  return JSON.stringify(['vault18', org, item.id, item.provider, item.kind, item.environment]);
}
function ref(org: string, item: Item18) {
  return root18(org).collection('items').doc(item.id);
}
function supported(item: Config18) {
  return ['API Key', 'Bearer', 'OAuth'].includes(item.kind) ? available18(item.provider) : [];
}
async function active(tx: Transaction, org: string, agent: string) {
  if (agent !== 'external' && (await tx.get(agentRef(org, agent))).data()?.enabled !== true)
    fail('Escolha um agente ativo.');
}
async function validate(tx: Transaction, org: string, c: Config18) {
  if (new Set(c.grants.map((g) => g.agentId)).size !== c.grants.length)
    fail('Use uma permissão por agente.', 400);
  for (const g of c.grants) {
    if (g.capabilities.some((cap) => !supported(c).includes(cap))) fail();
    await active(tx, org, g.agentId);
  }
}
async function read(tx: Transaction, org: string): Promise<State> {
  const state = (await tx.get(root18(org))).data() as State | undefined;
  if (!state) return { locked: false, month: month(), items: [], keys: [], events: [] };
  if (state.month !== month()) {
    state.month = month();
    for (const i of state.items) {
      i.usedMicros = 0;
      i.grantsUsage = {};
      i.calls = 0;
    }
    for (const k of state.keys) {
      k.usedMicros = 0;
      k.calls = 0;
    }
  }
  return state;
}
function save(
  tx: Transaction,
  org: string,
  s: State,
  action: string,
  actor: string,
  itemId = '',
  status = 'ok',
  costMicros = 0,
) {
  const event: Event18 = { at: Date.now(), action, actor, itemId, status, costMicros };
  s.events = [event, ...s.events.slice(0, 119)];
  if (Buffer.byteLength(JSON.stringify(s)) > 750000) fail('Reduza a quantidade de permissões.', 409);
  tx.set(root18(org), s);
  tx.create(root18(org).collection('audit').doc(), event);
}
function view(s: State): Vault18 {
  return {
    ...s,
    ready: encryptionReady(),
    keys: s.keys.map(({ hash, ...key }) => {
      void hash;
      return key;
    }),
  };
}
function usable(i: Item18) {
  if (!i.enabled || (i.expiresAt && i.expiresAt <= Date.now())) fail();
}
async function decrypt(tx: Transaction, org: string, i: Item18) {
  return openSecret((await tx.get(ref(org, i))).data()?.sealed || '', storage(org, i));
}
export async function manage(
  org: string,
  uid: string,
  time: number,
  proof: string,
  b: Record<string, unknown>,
): Promise<Vault18> {
  const action = parseInput(
    z.enum([
      'list',
      'lock',
      'unlock',
      'create',
      'restore',
      'portable-export',
      'portable-restore',
      'issue',
      'update',
      'enable',
      'disable',
      'test',
      'delete',
      'backup',
      'rotate',
      'revoke',
    ]),
    b.action,
  );
  const result = await db.runTransaction(async (tx) => {
    await checkProof(tx, org, uid, time, proof);
    const s = await read(tx, org);
    if (action === 'list') return { view: view(s) };
    const now = Date.now();
    const out: { token?: string; backup?: string } = {};
    let itemId = '';
    if (action === 'lock' || action === 'unlock') {
      s.locked = action === 'lock';
      tx.set(infrastructureRef(),{locked:s.locked},{merge:true});
      if (s.locked) for (const key of s.keys) key.revoked = true;
      tx.set(
        configRef(org),
        { secretsEmergency: s.locked, ...(s.locked ? { policy: { paused: true }, stoppedAtMs: now } : {}) },
        { merge: true },
      );
    } else if (action === 'revoke') {
      const k = s.keys.find((k) => k.id === b.id);
      if (!k) fail();
      k.revoked = true;
      itemId = k.itemId;
    } else {
      if (s.locked) fail('O cofre está em pausa de emergência.');
      const restoring = action === 'restore' || action === 'portable-restore';
      if (action === 'create' || restoring) {
        if (s.items.length >= 80) fail('Limite de 80 credenciais atingido.', 409);
        const data =
          action === 'portable-restore'
            ? await importPortable(b.backup, b.passphrase)
            : restoring
              ? JSON.parse(openSecret(parseInput(z.string().max(95000), b.backup), 'backup18:' + org))
              : b;
        const c = parseInput(config, data.config);
        if (restoring) c.grants = [];
        await validate(tx, org, c);
        const item: Item18 = {
          ...c,
          id: id(),
          version: 1,
          enabled: !restoring,
          createdAt: now,
          updatedAt: now,
          lastUsed: 0,
          usedMicros: 0,
          calls: 0,
          grantsUsage: {},
          testedAt: 0,
          valid: false,
        };
        itemId = item.id;
        tx.create(ref(org, item), { sealed: sealSecret(parseInput(secret, data.secret), storage(org, item)) });
        s.items.unshift(item);
      } else {
        const i = s.items.find((i) => i.id === b.id);
        if (!i || i.version !== b.version) fail('Os dados mudaram. Reabra o cofre.', 409);
        itemId = i.id;
        if (action === 'issue') {
          usable(i);
          const a = parseInput(issue, b);
          const g = i.grants.find((g) => g.agentId === a.agentId);
          if (!g || a.capabilities.some((c) => !g.capabilities.includes(c))) fail();
          await active(tx, org, a.agentId);
          if (
            a.expiresAt < now + 60000 ||
            a.expiresAt > now + 365 * 86400000 ||
            (i.expiresAt && a.expiresAt > i.expiresAt)
          )
            fail('Confira a validade da chave e da credencial.', 400);
          if (s.keys.length >= 200) s.keys = s.keys.filter((k) => !k.revoked && k.expiresAt > now);
          if (s.keys.length >= 200) fail('Limite de 200 chaves ativas atingido.', 409);
          const keyId = id();
          out.token = 'hubv1.' + keyId + '.' + newLease();
          s.keys.unshift({
            ...a,
            itemId,
            id: keyId,
            hash: digest(out.token),
            createdAt: now,
            lastUsed: 0,
            calls: 0,
            usedMicros: 0,
            revoked: false,
          });
        } else if (action === 'test') {
          usable(i);
          if (!supported(i).length) fail();
          return { test: await decrypt(tx, org, i), provider: i.provider };
        } else if (action === 'backup' || action === 'portable-export') {
          const payload = JSON.stringify({
            config: { ...config.parse(i), grants: [] },
            secret: await decrypt(tx, org, i),
          });
          out.backup =
            action === 'backup'
              ? sealSecret(payload, 'backup18:' + org)
              : await exportPortable(payload, b.passphrase);
        } else {
          if (action === 'delete') {
            tx.delete(ref(org, i));
            s.items = s.items.filter((item) => item !== i);
          }
          if (action === 'update') {
            const c = parseInput(config, b.config);
            if (i.provider !== c.provider || i.kind !== c.kind || i.environment !== c.environment) fail();
            await validate(tx, org, c);
            Object.assign(i, c);
          }
          if (action === 'rotate') {
            tx.set(ref(org, i), { sealed: sealSecret(parseInput(secret, b.secret), storage(org, i)) });
            i.testedAt = 0;
            i.valid = false;
          }
          if (action === 'enable' || action === 'disable') i.enabled = action === 'enable';
          i.version++;
          i.updatedAt = now;
          for (const k of s.keys) if (k.itemId === i.id) k.revoked = true;
        }
      }
    }
    save(tx, org, s, action, uid, itemId);
    return { view: { ...view(s), ...out } };
  });
  if (result.view) return result.view;
  const valid = await testCredential(result.provider, result.test).catch(() => false);
  return db.runTransaction(async (tx) => {
    await checkProof(tx, org, uid, time, proof);
    const s = await read(tx, org);
    const i = s.items.find((i) => i.id === b.id);
    if (s.locked || !i || i.version !== b.version) fail();
    i.testedAt = Date.now();
    i.valid = valid;
    save(tx, org, s, action, uid, i.id, valid ? 'ok' : 'error');
    return view(s);
  });
}
export async function executeVirtual(org: string, header: string, b: Record<string, unknown>) {
  const m = /^Bearer (hubv1\.([a-f0-9]{32})\.[A-Za-z0-9_-]{43})$/.exec(header);
  if (!m) fail();
  const cap = parseInput(capability, b.capability);
  const ticket = await db.runTransaction(async (tx) => {
    const s = await read(tx, org);
    const k = s.keys.find((k) => k.id === m[2]);
    if (
      s.locked ||
      !k ||
      !matchesSecret(m[1], k.hash) ||
      k.revoked ||
      k.expiresAt <= Date.now() ||
      !k.capabilities.includes(cap)
    )
      fail();
    const i = s.items.find((i) => i.id === k.itemId);
    const g = i?.grants.find((g) => g.agentId === k.agentId);
    if (!i || !g || !g.capabilities.includes(cap) || !supported(i).includes(cap)) fail();
    usable(i);
    await active(tx, org, k.agentId);
    if ((await tx.get(configRef(org))).data()?.policy?.paused) fail();
    const hold = reservation(i.provider, cap, b.input);
    const used = i.grantsUsage[k.agentId] || 0;
    if (hold > 0 && (i.usedMicros + hold > i.budgetMicros || used + hold > g.budgetMicros))
      fail('Limite mensal atingido.', 429);
    const value = await decrypt(tx, org, i);
    k.lastUsed = i.lastUsed = Date.now();
    i.calls++;
    k.calls++;
    k.usedMicros += hold;
    i.usedMicros += hold;
    i.grantsUsage[k.agentId] = used + hold;
    save(tx, org, s, cap, k.agentId, i.id, 'reserved', hold);
    return { provider: i.provider, value, hold, month: s.month, agent: k.agentId, item: i.id };
  });
  const response = await invoke(ticket.provider, cap, ticket.value, b.input).catch(() => null);
  const cost = response?.costMicros ?? ticket.hold;
  await db.runTransaction(async (tx) => {
    const s = await read(tx, org);
    const k = s.keys.find((k) => k.id === m[2]);
    const i = s.items.find((i) => i.id === ticket.item);
    if (s.month === ticket.month) {
      const delta = cost - ticket.hold;
      if (k) k.usedMicros += delta;
      if (i) {
        i.usedMicros += delta;
        i.grantsUsage[ticket.agent] += delta;
      }
    }
    save(tx, org, s, cap, ticket.agent, ticket.item, response ? 'ok' : 'error', cost);
  });
  if (!response) fail('O provedor não confirmou a operação.', 502);
  return response;
}

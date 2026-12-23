import { db } from '../_utils/firebase.js';
import { OperationsError } from './errors.js';
import { digest, encryptionReady, matchesSecret, openSecret, sealSecret } from './security.js';
import {
  services181,
  type Service181,
  type Row181,
  type Overview181,
} from '../../src/shared/operations/migration181.js';
import { checkProof, root18 } from './access18.js';

type Slot = { sealed: string; hash: string; expires: number };
export type Entry181 = {
  version: number;
  mode: Row181['mode'];
  blocked: boolean;
  candidate?: Slot;
  active?: Slot;
  tested: number;
  valid: boolean;
  created: number;
};
type Data = {
  locked?: boolean;
  entries?: Partial<Record<Service181, Entry181>>;
  history?: Overview181['history'];
};
const ids = Object.keys(services181) as Service181[];
export function infrastructureRef() {
  return db
    .collection('operationsSecrets')
    .doc(process.env.VERCEL_ENV === 'production' ? 'infrastructure181' : 'infrastructure181_dev');
}
const context = (id: Service181) => 'infrastructure181/' + id;
export function env181(id: Service181) {
  const names = services181[id].keys;
  if (id === 'r2')
    return names.every((k) => process.env[k]) ? JSON.stringify(names.map((k) => process.env[k])) : '';
  return names.map((k) => process.env[k]).find(Boolean) || '';
}
function deny(message = 'Serviço indisponível. Confira a migração no Hub Secrets.'): never {
  throw new OperationsError(409, 'migration_pending', message);
}
function slot(id: Service181, value: string, expires = 0): Slot {
  if (!value || value.length > 16000) deny('Valor ausente ou muito longo.');
  const sealed = sealSecret(value, context(id));
  if (openSecret(sealed, context(id)) !== value) deny();
  return { sealed, hash: digest(value), expires };
}
export function resolve181(id: Service181, entry: Entry181 | undefined, locked: boolean, env: string) {
  if (locked || entry?.blocked) deny('Integração pausada no Hub Secrets.');
  if (!entry || entry.mode === 'environment') return { value: env, fallback: false };
  const current = entry.active;
  if (!current || (current.expires && current.expires <= Date.now())) deny();
  try {
    const value = openSecret(current.sealed, context(id));
    if (matchesSecret(value, current.hash)) return { value, fallback: false };
  } catch {
    /* Only the identical approved value is eligible for technical fallback. */
  }
  if (entry.mode === 'dual' && env && matchesSecret(env, current.hash)) return { value: env, fallback: true };
  return deny();
}
function log(data: Data, id: string, action: string) {
  data.history = [{ id, action, at: Date.now() }, ...(data.history || []).slice(0, 59)];
}
const usageRef = (id: Service181) => infrastructureRef().collection('usage').doc(id);
async function usage(id: Service181, source: string, fallback: boolean) {
  const { FieldValue } = await import('firebase-admin/firestore');
  await usageRef(id).set(
    { lastUse: Date.now(), uses: FieldValue.increment(1), source, fallback },
    { merge: true },
  );
}
async function prepare() {
  const ref = infrastructureRef();
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    const data: Data = snapshot.data() || {};
    if (data.entries || data.locked || !encryptionReady()) return data;
    data.entries = {};
    for (const id of ids) {
      const value = env181(id);
      if (!value || id === 'd1' || id === 'hubcrm' || value.length > 16000) continue;
      data.entries[id] = {
        version: 1,
        created: Date.now(),
        candidate: slot(id, value),
        mode: 'environment',
        tested: 0,
        valid: false,
        blocked: false,
      };
      log(data, id, 'Cópia cifrada • origem preservada');
    }
    tx.set(ref, data);
    return data;
  });
}
export async function serviceSecret(id: Service181) {
  const env = env181(id);
  if (!encryptionReady() && process.env.VERCEL_ENV !== 'production') return env;
  const snapshot = await infrastructureRef().get();
  const data: Data = snapshot.data() || {};
  const entry = data.entries?.[id];
  const result = resolve181(id, entry, !!data.locked, env);
  if (result.value && entry)
    await usage(
      id,
      result.fallback ? 'Reserva' : entry.mode === 'environment' ? 'Vercel' : 'Hub Secrets',
      result.fallback,
    ).catch(() => undefined);
  return result.value;
}
function blank(): Entry181 {
  return { version: 0, mode: 'environment', created: Date.now(), tested: 0, valid: false, blocked: false };
}
async function overview(data: Data): Promise<Overview181> {
  const used = await infrastructureRef().collection('usage').get();
  const present = (names: string[]) => names.filter((n) => !!process.env[n]);
  return {
    locked: !!data.locked,
    history: data.history || [],
    protected: present([
      'HUB_OPERATIONS_ENCRYPTION_KEY',
      'FIREBASE_SERVICE_ACCOUNT',
      'UPSTASH_REDIS_REST_TOKEN',
      'UPSTASH_REDIS_REST_URL',
      'CRON_SECRET',
      'FINANCE_CRON_SECRET',
      'ASAAS_WEBHOOK_TOKEN',
    ]),
    config: present([
      'HUB_JOURNEY_D1_DATABASE_ID',
      'HUB_JOURNEY_D1_FROM_DAY',
      'HUB_JOURNEY_D1_ACCOUNT_ID',
      'R2_PUBLIC_DOMAIN',
      'R2_ACCOUNT_ID',
      'R2_BUCKET_NAME',
    ]),
    unused: present(['cloudinaryapi', 'UPTIMEROBOT_API_KEY', 'REDIS_URL']),
    publicNames: present(['VITE_AXIOM_TOKEN', 'VITE_AXIOM_DATASET', 'VITE_GIPHY_API_KEY']),
    rows: ids.map((id) => {
      const e = data.entries?.[id] || blank();
      const u = used.docs.find((d) => d.id === id)?.data();
      const value = env181(id);
      return {
        id,
        version: e.version,
        created: e.version ? e.created : 0,
        mode: e.mode,
        blocked: e.blocked,
        present: !!value,
        active: !!e.active,
        candidate: !!e.candidate,
        matches: !!(e.active && value && matchesSecret(value, e.active.hash)),
        tested: e.tested,
        valid: e.valid,
        expires: e.active?.expires || 0,
        nextExpires: e.candidate?.expires || 0,
        lastUse: u?.lastUse || 0,
        uses: u?.uses || 0,
        source: u?.source || '',
        fallback: !!u?.fallback,
      };
    }),
  };
}
export async function migration181(
  org: string,
  uid: string,
  time: number,
  proof: string,
  b: Record<string, unknown>,
) {
  const ref = infrastructureRef();
  async function load(tx: FirebaseFirestore.Transaction) {
    await checkProof(tx, org, uid, time, proof);
    const locked = (await tx.get(root18(org))).data()?.locked;
    const data: Data = (await tx.get(ref)).data() || {};
    if (locked || data.locked || !encryptionReady()) deny('Libere o cofre antes de acessar a infraestrutura.');
    return data;
  }
  const action = b.action;
  if (action === 'initial') {
    await db.runTransaction(load);
    await initialMigration181();
    return overview(await db.runTransaction(load));
  }
  if (action === 'inventory') {
    const data = await db.runTransaction(load);
    return overview(data.entries ? data : await prepare());
  }
  const id = ids.find((i) => i === b.id);
  if (!id) deny('Integração desconhecida.');
  function current(data: Data) {
    const e = data.entries?.[id!] || blank();
    if (e.version !== b.version) deny('O registro mudou. Atualize a lista.');
    return e;
  }
  let valid = false;
  if (action === 'verify') {
    const data = await db.runTransaction(load);
    const e = current(data);
    if (e.blocked) deny();
    const target = e.candidate || e.active;
    if (!target || (target.expires && target.expires <= Date.now())) deny('Cadastre uma chave válida.');
    const { probe181 } = await import('./probes181.js');
    valid = await probe181(id, openSecret(target.sealed, context(id))).catch(() => false);
  }
  const result = await db.runTransaction(async (tx) => {
    const data = await load(tx);
    const e = current(data);
    const env = env181(id);
    let label = '';
    if (action === 'pause' || action === 'resume') {
      e.blocked = action === 'pause';
      label = e.blocked ? 'Pausada' : 'Retomada';
    } else if (e.blocked) deny('Retome o serviço antes de alterá-lo.');
    else if (action === 'import' || action === 'rotate') {
      let value = env;
      if (action === 'rotate') {
        const first = typeof b.value === 'string' ? b.value.trim() : '';
        if (first.length < 8 || /[\r\n]/.test(first)) deny('Confira o valor informado.');
        if (id === 'r2') {
          if (typeof b.second !== 'string' || b.second.trim().length < 8)
            deny('Informe o par de credenciais do R2.');
          value = JSON.stringify([first, b.second.trim()]);
        } else value = first;
      }
      if (id === 'hubcrm' && value === env) deny('Cadastre uma chave de clima nova pelo botão Trocar.');
      if (id === 'd1' && value === env && process.env.CodexD1Vercel === env)
        deny('Use uma chave D1 nova pelo botão Trocar.');
      const expires = Number(b.expires || 0);
      if (
        !Number.isSafeInteger(expires) ||
        (expires !== 0 && (expires < Date.now() || expires > 8640000000000000))
      )
        deny('Confira a validade.');
      e.candidate = slot(id, value, expires);
      e.tested = 0;
      e.valid = false;
      label = action === 'import' ? 'Cópia da Vercel' : 'Troca preparada';
    } else if (action === 'verify') {
      e.valid = valid;
      e.tested = Date.now();
      label = valid ? 'Teste aprovado' : 'Teste não confirmado';
    } else if (action === 'activate') {
      if (
        !e.candidate ||
        !e.valid ||
        e.tested < Date.now() - 900000 ||
        (e.candidate.expires && e.candidate.expires <= Date.now())
      )
        deny('Teste a nova chave nos últimos 15 minutos.');
      e.active = e.candidate;
      delete e.candidate;
      e.mode = env && matchesSecret(env, e.active.hash) ? 'dual' : 'vault';
      label = 'Hub Secrets ativado';
    } else if (action === 'finish' && e.mode === 'dual' && e.valid && !e.candidate) {
      e.mode = 'vault';
      label = 'Reserva desativada';
    } else if (
      action === 'rollback' &&
      e.active &&
      env &&
      matchesSecret(env, e.active.hash) &&
      (!e.active.expires || e.active.expires > Date.now())
    ) {
      e.mode = 'environment';
      e.candidate = e.active;
      delete e.active;
      e.tested = 0;
      e.valid = false;
      label = 'Retorno à Vercel';
    } else deny('Ação indisponível para esta credencial.');
    e.version++;
    data.entries ??= {};
    data.entries[id] = e;
    log(data, id, label);
    tx.set(ref, data);
    tx.create(ref.collection('audit').doc(), { actor: uid, id, action, at: Date.now(), label });
    return data;
  });
  return overview(result);
}

// Only pristine initial copies are eligible. An operator change wins over any in-flight probe.
export async function initialMigration181() {
  const before = await prepare();
  if (before.locked) return;
  const candidates = ids.filter((id) => {
    const e = before.entries?.[id];
    return (
      id !== 'd1' &&
      id !== 'hubcrm' &&
      e?.version === 1 &&
      !e.blocked &&
      !e.tested &&
      !e.candidate?.expires &&
      !e.active &&
      e.mode === 'environment' &&
      e.candidate &&
      matchesSecret(env181(id), e.candidate.hash)
    );
  });
  if (!candidates.length) return;
  const { probe181 } = await import('./probes181.js');
  const results = await Promise.all(
    candidates.map(async (id) => {
      const c = before.entries![id]!.candidate!;
      try {
        return { id, valid: await probe181(id, openSecret(c.sealed, context(id))) };
      } catch {
        return { id, valid: false };
      }
    }),
  );
  const ref = infrastructureRef();
  await db.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data() as Data | undefined;
    if (!data || data.locked) return;
    for (const { id, valid } of results) {
      const e = data.entries?.[id];
      if (
        !e ||
        !e.candidate ||
        e.version !== 1 ||
        e.blocked ||
        e.candidate.sealed !== before.entries![id]!.candidate!.sealed ||
        !matchesSecret(env181(id), e.candidate.hash)
      )
        continue;
      e.valid = valid;
      e.tested = Date.now();
      e.version++;
      if (valid) {
        e.mode = 'dual';
        e.active = e.candidate;
        delete e.candidate;
      }
      log(data, id, valid ? 'Leitura aprovada • Hub + reserva' : 'Teste inconclusivo • Vercel mantida');
      tx.create(ref.collection('audit').doc(), { id, action: 'initial', valid, at: e.tested });
    }
    tx.set(ref, data);
  });
}

import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { OperationsError } from './errors.js';

// The version fixes purpose and KDF parameters. Never use parameters from a file.
const prefix = 'hub-portable-v1';
const context = Buffer.from(prefix + '/credential');
function invalid(): never {
  throw new OperationsError(400, 'invalid_portable_backup', 'Confira o arquivo e a senha do backup portátil.');
}
function derive(passphrase: unknown, salt: Buffer): Promise<Buffer> {
  if (
    typeof passphrase !== 'string' ||
    passphrase.trim().length < 20 ||
    passphrase.length > 256 ||
    new Set(passphrase).size < 8
  )
    invalid();
  return new Promise((resolve, reject) => {
    scrypt(passphrase, salt, 32, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

export async function exportPortable(payload: string, passphrase: unknown): Promise<string> {
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const key = await derive(passphrase, salt);
  try {
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    cipher.setAAD(context);
    const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
    return prefix + '.' + Buffer.concat([salt, nonce, cipher.getAuthTag(), encrypted]).toString('base64url');
  } finally {
    key.fill(0);
  }
}

export async function importPortable(backup: unknown, passphrase: unknown): Promise<Record<string, unknown>> {
  if (typeof backup !== 'string' || backup.length > 95000 || !backup.startsWith(prefix + '.')) invalid();
  const data = backup.slice(prefix.length + 1);
  const bytes = Buffer.from(data, 'base64url');
  if (bytes.length <= 44 || bytes.toString('base64url') !== data) invalid();
  const key = await derive(passphrase, bytes.subarray(0, 16));
  try {
    const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(16, 28));
    cipher.setAAD(context);
    cipher.setAuthTag(bytes.subarray(28, 44));
    const obj = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(44)), cipher.final()]).toString('utf8'));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) invalid();
    return obj;
  } catch {
    return invalid();
  } finally {
    key.fill(0);
  }
}

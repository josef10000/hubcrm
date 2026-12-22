import { X509Certificate } from 'node:crypto';
import { stat, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Only public certificate files placed here by the administrator's renewal hook.
export async function diagnostics(state, env) {
  const host = env.MEDIA_HOST;
  const backup = await stat(join(state, 'backup-verified')).catch(() => null);
  const result = {
    backup: backup?.isFile() ? backup.mtime.toISOString() : null,
    host: host || null,
    expiry: null,
    valid: false,
  };
  if (!host) return result;
  try {
    const certificate = new X509Certificate(await readFile(join(state, 'public.pem')));
    result.expiry = new Date(certificate.validTo).toISOString();
    result.valid =
      !!certificate.checkHost(host) &&
      Date.now() >= Date.parse(certificate.validFrom) &&
      Date.now() < Date.parse(certificate.validTo);
  } catch {
    /* certificate not supplied */
  }
  return result;
}

import crypto from 'crypto';

/**
 * Gera um token de segurança aleatório de 64 caracteres.
 * Usado para links públicos seguros de checkout.
 */
export function generatePublicToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

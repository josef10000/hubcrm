import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getFirebaseAdmin } from './firebase.js';
import { Redis } from '@upstash/redis';
import { SUPER_ADMIN_EMAIL } from '../../shared/constants.js';
import { isLegacyClientProfile } from '../../shared/access.js';

// ── Rate Limiting (via Upstash Redis Serverless) ────────────────────────────
const RATE_LIMIT_MAX = 30; // máximo de requisições permitidas
const RATE_LIMIT_WINDOW_SEC = 60; // janela de tempo de 1 minuto

// Inicializa a conexão com o banco de dados que a Vercel integrou
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

export async function checkRateLimit(ip: string): Promise<boolean> {
  // Se estiver rodando no computador local sem o .env atualizado, permite passar para não travar seus testes
  if (!process.env.UPSTASH_REDIS_REST_URL) {
    console.warn('[Upstash] Variáveis do Redis não encontradas. Rate limit ignorado no ambiente local.');
    return true;
  }

  try {
    const key = `ratelimit:${ip}`;
    
    // Incrementa o contador de acessos desse IP na nuvem
    const currentCount = await redis.incr(key);

    // Se for o primeiro acesso, programa a chave para se auto-destruir em 60 segundos
    if (currentCount === 1) {
      await redis.expire(key, RATE_LIMIT_WINDOW_SEC);
    }

    // Se passou do limite, bloqueia
    if (currentCount > RATE_LIMIT_MAX) {
      return false; 
    }

    return true; 
  } catch (error) {
    console.error('[Upstash] Erro no rate limit:', error);
    // Se o banco Upstash cair por algum motivo externo, permitimos o acesso para o CRM não travar
    return true; 
  }
}

// ── Auth Middleware ─────────────────────────────────────────────────────────
export interface AuthenticatedRequest extends VercelRequest {
  uid?: string;
  verifiedEmail?: string;
  verifiedLogin?: {time:number; provider:string};
}

type AuthOptions = { requireOwner?: boolean; requireRecentPassword?: boolean };

/**
 * Verifies Firebase ID token from Authorization header.
 * Returns the decoded UID or sends an error response and returns null.
 */
export async function verifyAuth(
  req: AuthenticatedRequest,
  res: VercelResponse,
  options: AuthOptions = {},
): Promise<string | null> {
  const authHeader = req.headers.authorization;
  const idToken = typeof authHeader === 'string' ? /^Bearer (\S+)$/i.exec(authHeader)?.[1] : undefined;
  if (!idToken) {
    res.status(401).json({ error: 'Token de autenticação não fornecido ou inválido' });
    return null;
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const realIp = req.headers['x-real-ip'];
  const ip = (typeof forwardedFor === 'string' ? forwardedFor.split(',')[0]?.trim() : '')
    || (typeof realIp === 'string' ? realIp : '') || req.socket?.remoteAddress || 'unknown';

  // Consulta o Upstash (usando await, pois agora é uma chamada de rede)
  if (!(await checkRateLimit(ip))) {
    res.status(429).json({ error: 'Muitas requisições. Tente novamente em 1 minuto.' });
    return null;
  }

  try {
    const firebaseAdmin = getFirebaseAdmin();
    const decoded = await firebaseAdmin.auth().verifyIdToken(idToken, true);
    if (options.requireRecentPassword) {
      const age = Math.floor(Date.now() / 1000) - decoded.auth_time;
      if (!Number.isFinite(age) || age < -30 || age > 120 || decoded.firebase?.sign_in_provider !== 'password') {
        res.status(403).json({ error: 'Confirme a senha novamente para continuar.' });
        return null;
      }
    }
    const isOwner = decoded.email === SUPER_ADMIN_EMAIL && decoded.email_verified === true;
    if (options.requireOwner && !isOwner) {
      res.status(403).json({ error: 'Apenas a conta verificada do proprietário pode executar esta operação.' });
      return null;
    }

    // Client portal accounts are retired. Do not let old customer tokens reach
    // authenticated APIs, including Asaas endpoints that rely on this guard.
    const profileSnapshot = await firebaseAdmin.firestore().collection('profiles').doc(decoded.uid).get();
    const profile = profileSnapshot.data();
    if (isLegacyClientProfile(profile)) {
      res.status(403).json({ error: 'O acesso de clientes ao sistema foi desativado.' });
      return null;
    }

    if ((profile?.email === SUPER_ADMIN_EMAIL && !isOwner) ||
      (!isOwner && (typeof profile?.orgId !== 'string' || !profile.orgId || profile.orgId === 'pending'))) {
      res.status(403).json({ error: 'Sua conta não tem acesso ao Hub Central.' });
      return null;
    }

    req.uid = decoded.uid;
    req.verifiedEmail = decoded.email_verified ? decoded.email : undefined;
    req.verifiedLogin = {time:decoded.auth_time,provider:decoded.firebase?.sign_in_provider || ""};
    return decoded.uid;
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    console.error('[AuthMiddleware] Verification failed:', code || message);
    
    // Explicitly handle initialization errors to return 500 instead of crashing Vercel
    if (message === 'FIREBASE_SERVICE_ACCOUNT_MISSING' ||
        message === 'FIREBASE_SERVICE_ACCOUNT_PARSE_ERROR' ||
        message.includes('initialization error')) {
      res.status(500).json({ 
        error: 'Erro de configuração no servidor de autenticação',
        details: 'O serviço de autenticação não pôde ser inicializado. Verifique as variáveis de ambiente.'
      });
      return null;
    }
    
    // Auth token errors
    let userMessage = 'Token de autenticação expirado ou inválido';
    if (code === 'auth/id-token-expired' || code === 'auth/id-token-revoked') userMessage = 'Sua sessão expirou. Recarregue a página.';
    if (code === 'auth/argument-error') userMessage = 'Erro técnico na autenticação.';
    
    res.status(401).json({ 
      error: userMessage,
    });
    return null;
  }
}

/** Asaas uses the owner's gateway account, including endpoints that accept provider IDs. */
export function verifyHubOwner(req: AuthenticatedRequest, res: VercelResponse) {
  return verifyAuth(req, res, { requireOwner: true });
}

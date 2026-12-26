import type { VercelRequest, VercelResponse } from '@vercel/node';
import { timingSafeEqual } from 'node:crypto';
import { runDailyCron } from './_cron/daily_cron.js';
import { runFinanceEngine } from './_cron/finance_engine.js';
import { runProcessScheduler } from './_cron/process_scheduler.js';
import { runFinanceReconciler } from './_cron/finance_reconciler.js';
import { runMediaCleaner } from './_cron/media_cleaner.js';

const routes = new Map([
  ['daily', runDailyCron],
  ['finance', runFinanceEngine],
  ['scheduler', runProcessScheduler],
  ['reconciler', runFinanceReconciler],
  ['cleaner', runMediaCleaner],
]);

function matchesSecret(actual: unknown, expected: string | undefined) {
  if (typeof actual !== 'string' || !expected) return false;
  const credential = Buffer.from(actual);
  const secret = Buffer.from(expected);
  return credential.length === secret.length && timingSafeEqual(credential, secret);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { action } = req.query;
  const run = typeof action === 'string' ? routes.get(action) : undefined;
  if (!run) return res.status(400).json({ error: 'Invalid cron action' });

  const secret = action === 'finance' ? process.env.FINANCE_CRON_SECRET : process.env.CRON_SECRET;
  const scheduledToken = action === 'daily' || action === 'scheduler' ? req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1] : undefined;
  const credential = scheduledToken ?? req.query.secret;
  if (!matchesSecret(credential, secret)) return res.status(401).json({ error: 'Unauthorized' });
  if (action==='daily' && process.env.VERCEL_ENV==='production') {
    try {
      const {initialMigration181}=await import('./_operations/resolver181.js')
      await initialMigration181()
    } catch {
      console.warn('[Hub Secrets] Migração inicial pendente. A rotina diária continuará.')
    }
  }
  return run(req, res);
}

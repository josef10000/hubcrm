import type { Route } from '@playwright/test';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getApps, initializeApp } from 'firebase-admin/app';
import { randomBytes } from 'node:crypto';
import { workspaceProjectId } from './environment';
export async function vaultAuth(route: Route) {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST || !process.env.FIRESTORE_EMULATOR_HOST)
    throw Error('Exige emuladores locais');
  if (!getApps().length) initializeApp({ projectId: workspaceProjectId });
  process.env.UPSTASH_REDIS_REST_URL = '';
  process.env.UPSTASH_REDIS_REST_TOKEN = '';
  process.env.HUB_OPERATIONS_ENCRYPTION_KEY ??= randomBytes(32).toString('base64');
  const { handleOperations } = await import('../../api/_handlers/operations');
  const r = route.request();
  const req = {
    method: r.method(),
    headers: await r.allHeaders(),
    body: r.postDataJSON(),
    query: Object.fromEntries(new URL(r.url()).searchParams),
  } as VercelRequest;
  let status = 200;
  const res = {
    setHeader() {},
    status(s: number) {
      status = s;
      return this;
    },
    json(json: unknown) {
      return route.fulfill({ status, json });
    },
  };
  await handleOperations(req, res as unknown as VercelResponse);
}

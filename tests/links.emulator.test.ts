import { randomUUID } from 'node:crypto';
import { expect, test } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { admin, db } from '../api/_utils/firebase';
import { linksAction, resolveLink } from '../api/_growth/links';
import { linkInput, type HubLink } from '../src/shared/hubLinks';

async function resolve(slug: string, method = 'GET', purpose = '', agent = 'Mozilla/5.0') {
  const headers: Record<string, string> = {};
  let status = 0;
  const response = {
    setHeader(key: string, value: string) {
      headers[key] = value;
    },
    status(value: number) {
      status = value;
      return this;
    },
    end() {
      return this;
    },
  } as unknown as VercelResponse;
  await resolveLink(
    {
      method,
      query: { slug },
      headers: { 'user-agent': agent, 'sec-purpose': purpose },
    } as unknown as VercelRequest,
    response,
  );
  return { status, headers };
}

function input(saved: HubLink, patch: Record<string, unknown>) {
  return {
    ...Object.fromEntries(Object.keys(linkInput.shape).map((k) => [k, saved[k as keyof HubLink]])),
    ...patch,
  };
}

test('Hub Links scopes edits, resolves UTMs, counts concurrent requests and respects pause and expiry', async () => {
  expect(process.env.FIRESTORE_EMULATOR_HOST).toMatch(/^(localhost|127\.0\.0\.1):\d+$/);
  const app = admin.initializeApp({ projectId: 'demo-hubcrm-rules' });
  try {
    const org = randomUUID(),
      other = randomUUID(),
      uid = randomUUID();
    const created = (await linksAction(org, uid, 'links-save', {
      title: 'TikTok teste',
      destination: 'https://example.org/produto?original=1#oferta',
      source: 'tiktok',
      publicationId: 'pub_42',
    })) as HubLink;
    expect(created.id).toMatch(/^[A-Za-z0-9_-]{16}$/);
    const second = (await linksAction(other, uid, 'links-save', {
      title: 'Outra organização',
      destination: 'https://example.org/outro',
    })) as HubLink;
    expect(second.id).not.toBe(created.id);
    // A global slug cannot be re-used to edit another organization's destination.
    await expect(
      linksAction(other, uid, 'links-save', input(created, { destination: 'https://example.org/forjado' })),
    ).rejects.toMatchObject({ status: 403 });
    await expect(linksAction(org, uid, 'links-save', input(created, { revision: 0 }))).rejects.toMatchObject({
      status: 409,
    });
    const publicHead = await resolve(created.id, 'HEAD');
    expect(publicHead.status).toBe(302);
    expect(publicHead.headers['Cache-Control']).toBe('no-store');
    const url = new URL(publicHead.headers.Location);
    expect(url.searchParams.get('utm_source')).toBe('tiktok');
    expect(url.searchParams.get('utm_content')).toBe('pub_42');
    expect(url.searchParams.get('original')).toBe('1');
    expect(url.hash).toBe('#oferta');
    await resolve(created.id, 'GET', 'prefetch');
    await resolve(created.id, 'GET', '', 'TelegramBot');
    expect((await db.collection('hubLinks').doc(created.id).get()).get('clicks')).toBe(0);
    await Promise.all([resolve(created.id), resolve(created.id)]);
    const ref = db.collection('hubLinks').doc(created.id);
    const local = db.collection('organizations').doc(org).collection('hubLinks').doc(created.id);
    expect((await ref.get()).get('clicks')).toBe(2);
    expect((await local.get()).get('clicks')).toBe(2);
    const paused = (await linksAction(org, uid, 'links-save', input(created, { enabled: false }))) as HubLink;
    expect((await resolve(created.id)).status).toBe(404);
    expect((await ref.get()).get('clicks')).toBe(2);
    const expired = (await linksAction(
      org,
      uid,
      'links-save',
      input(paused, { enabled: true, expiresAt: Date.now() - 1000 }),
    )) as HubLink;
    expect((await resolve(created.id)).status).toBe(404);
    await linksAction(org, uid, 'links-save', input(expired, { expiresAt: 0 }));
    expect((await resolve(created.id)).status).toBe(302);
    const own = (await linksAction(org, uid, 'links-list', undefined)) as unknown as { links: HubLink[] };
    expect(own.links.map((link) => link.id)).toEqual([created.id]);
    expect((await resolve('invalid')).status).toBe(404);
    expect((await resolve(randomUUID().slice(0, 16))).status).toBe(404);
  } finally {
    await app.delete();
  }
});

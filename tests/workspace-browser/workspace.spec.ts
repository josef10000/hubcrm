import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { authEmulator, firestoreEmulator, workspaceProjectId } from './environment';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mPk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const emulatorPaths = `${firestoreEmulator.origin}/v1/projects/${workspaceProjectId}/databases/(default)/documents`;
const adminHeaders = { authorization: 'Bearer owner' };

function stringValue(value: string) {
  return { stringValue: value };
}

async function seedWorkspace(api: APIRequestContext) {
  const orgId = `org-${randomUUID()}`;
  const email = `canvas-${orgId}@example.test`;
  const password = 'local-test-password';
  const account = await api.post(`${authEmulator.origin}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    data: { email, password, returnSecureToken: true },
  });
  await expect(account).toBeOK();
  const body = await account.json() as { localId: string };
  const uid = body.localId;
  const permissions = ['MANAGE_SETTINGS', 'MANAGE_FINANCE', 'MANAGE_CLIENTS', 'MANAGE_LEADS', 'MANAGE_TEAM', 'MANAGE_SUPPORT', 'MANAGE_WIKI', 'VIEW_REPORTS'];

  async function put(path: string, fields: Record<string, unknown>) {
    await expect(await api.patch(`${emulatorPaths}/${path}`, {
      headers: adminHeaders,
      data: { fields },
    })).toBeOK();
  }

  await Promise.all([
    put(`profiles/${uid}`, {
      uid: stringValue(uid), email: stringValue(email), orgId: stringValue(orgId),
      role: stringValue('ROLE_ADMIN'), displayName: stringValue('Usuário de teste'),
      permissions: { arrayValue: { values: permissions.map(stringValue) } },
    }),
    put(`organizations/${orgId}`, { name: stringValue('Organização de teste') }),
    put(`organizations/${orgId}/settings/preferences`, { operatingMode: stringValue('solo') }),
    put(`organizations/${orgId}/canvases/sample`, {
      title: stringValue('Quadro de teste'), document: stringValue('{}'), createdBy: stringValue(uid),
      isPublic: { booleanValue: false },
    }),
    put(`organizations/${orgId}/canvases/other`, {
      title: stringValue('Segundo quadro'), document: stringValue('{}'), createdBy: stringValue(uid),
      isPublic: { booleanValue: false },
    }),
  ]);
  return { orgId, email, password };
}

test('loads protected workspace routes and opens only authorized Canvas documents', async ({ page, request, baseURL }) => {
  const { orgId, email, password } = await seedWorkspace(request);
  const pageErrors: Error[] = [];
  const failedRequests: string[] = [];
  const resourceUrls: string[] = [];
  page.on('pageerror', error => pageErrors.push(error));
  page.on('requestfailed', request => failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? ''}`));
  page.on('request', asset => resourceUrls.push(asset.url()));

  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL && url.pathname.startsWith('/api/')) {
      return route.fulfill({ json: {} });
    }
    if (url.hostname === 'cdn.tldraw.com' && url.pathname.endsWith('.json')) {
      return route.fulfill({ status: 200, json: {} });
    }
    if (url.hostname === 'cdn.tldraw.com' && /\.(woff2?|ttf)$/.test(url.pathname)) {
      return route.fulfill({ status: 200, body: '', contentType: 'font/woff2' });
    }
    if (url.origin === baseURL && url.pathname.startsWith('/_vercel/')) {
      return route.fulfill({ status: 204, body: '' });
    }
    if ([baseURL, authEmulator.origin, firestoreEmulator.origin].includes(url.origin)) return route.continue();
    if (route.request().resourceType() === 'image') {
      return route.fulfill({ body: png, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } });
    }
    return route.abort();
  });

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Entrar Agora' })).toBeVisible();
  expect(resourceUrls.some(url => /CanvasSurface-|InteractiveSalesGlobe-|ClientModal-|OfferModal-|RadioPlayer-/.test(url))).toBe(false);

  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Entrar Agora' }).click();
  await expect(page.getByText('Visão Executiva', { exact: true })).toBeVisible();
  await expect(page.locator('canvas').first()).toBeVisible();
  expect(resourceUrls.some(url => url.includes('InteractiveSalesGlobe-'))).toBe(true);

  await page.goto('/canvas/inexistente');
  await expect(page).toHaveURL('/canvas');
  expect(resourceUrls.some(url => url.includes('CanvasSurface-'))).toBe(false);

  await page.goto('/canvas/sample');
  await expect(page.getByRole('heading', { name: 'Quadro de teste' })).toBeVisible();
  await expect(page.locator('.tl-container')).toBeVisible();
  await expect(page.getByText('Salvo', { exact: true })).toBeVisible();

  await page.getByTestId('tools.draw').click();
  const surface = await page.locator('.tl-canvas').boundingBox();
  expect(surface).not.toBeNull();
  if (!surface) throw new Error('Área de desenho indisponível');
  await page.mouse.move(surface.x + surface.width / 2, surface.y + surface.height / 2);
  await page.mouse.down();
  await page.mouse.move(surface.x + surface.width / 2 + 75, surface.y + surface.height / 2 - 50, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => {
    const records = await request.get(`${emulatorPaths}/organizations/${orgId}/canvases/sample/records`, { headers: adminHeaders });
    await expect(records).toBeOK();
    const data = await records.json() as { documents?: Array<{ fields?: { typeName?: { stringValue?: string } } }> };
    return data.documents?.some(doc => doc.fields?.typeName?.stringValue === 'shape');
  }).toBe(true);

  await page.goto('/canvas/other');
  await expect(page.getByRole('heading', { name: 'Segundo quadro' })).toBeVisible();
  await expect(page.locator('.tl-container')).toBeVisible();
  await expect(page.locator('.tl-shape')).toHaveCount(0);
  expect(pageErrors, `${failedRequests.join('\n')}\n${pageErrors.map(error => error.stack).join('\n\n')}`).toEqual([]);
});

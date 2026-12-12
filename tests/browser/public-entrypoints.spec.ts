import { expect, test } from '@playwright/test';

const publicOffer = {
  id: 'produto',
  name: 'Guia de operações',
  type: 'SINGLE',
  price: 49,
  active: true,
};

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', async route => {
    if (route.request().url().startsWith(baseURL + '/')) {
      await route.fallback();
    } else {
      await route.abort();
    }
  });
});

test('redirects old portal links to the Hub login', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await page.goto('/portal/legado');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: /google/i })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('shows an unavailable offer instead of selecting another product', async ({ page }) => {
  await page.route('**/api/public_checkout_metadata?*', route =>
    route.fulfill({ json: { settings: {}, offers: [publicOffer] } }));

  await page.goto('/checkout/org-demo?offerId=inativa');
  await expect(page.getByRole('heading', { name: 'Oferta indisponível' })).toBeVisible();
  await expect(page.getByRole('button', { name: /gerar pix/i })).toHaveCount(0);
});

test('loads a public offer, creates a Pix request once and confirms it', async ({ page }) => {
  const statusToken = 'a'.repeat(64);
  const pageErrors: Error[] = [];
  let requests = 0;
  page.on('pageerror', error => pageErrors.push(error));
  await page.route('**/api/public_checkout_metadata?*', route =>
    route.fulfill({ json: { settings: {}, offers: [publicOffer] } }));
  await page.route('**/api/public_checkout', async route => {
    requests += 1;
    expect(route.request().postDataJSON()).toMatchObject({
      orgId: 'org-demo', clientData: { offerId: publicOffer.id }, paymentMethod: 'PIX',
    });
    await route.fulfill({
      json: {
        clientId: 'cliente-demo', paymentId: 'pay_demo', statusToken, amount: 49,
        pixData: { encodedImage: '', payload: 'pix-de-teste' },
      },
    });
  });
  await page.route('**/api/checkout_handler?action=checkout_status', async route => {
    expect(route.request().postDataJSON()).toEqual({
      orgId: 'org-demo', clientId: 'cliente-demo', paymentId: 'pay_demo', token: statusToken,
    });
    await route.fulfill({ json: { status: 'CONFIRMED' } });
  });

  await page.goto('/checkout/org-demo?offerId=produto');
  await expect(page.getByRole('heading', { name: publicOffer.name })).toBeVisible();
  await page.getByPlaceholder('Ex: João da Silva').fill('Comprador Teste');
  await page.getByPlaceholder('seuemail@empresa.com').fill('comprador@example.test');
  await page.getByPlaceholder('(11) 99999-9999').fill('11999998888');
  await page.getByPlaceholder('000.000.000-00 ou 00.000.000/0001-00').fill('52998224725');
  await page.getByRole('button', { name: 'Gerar PIX Instantâneo' }).click();
  await expect(page.getByRole('button', { name: 'Aguardando confirmação' })).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Pagamento Confirmado!' })).toBeVisible({ timeout: 10_000 });
  expect(requests).toBe(1);
  expect(pageErrors).toEqual([]);
});

test('opens a public proposal with only its projected data', async ({ page }) => {
  await page.route('**/api/public_proposal?*', route => route.fulfill({
    json: { proposal: {
      id: 'proposta-demo', status: 'viewed', title: 'Proposta de teste', leadName: 'Comprador Teste',
      items: [{ id: 'item-demo', name: 'Produto', price: 49, quantity: 1, isOptional: false, isSelected: true }],
    } },
  }));

  await page.goto('/p/proposta-demo');
  await expect(page.getByRole('heading', { name: 'Proposta de teste' })).toBeVisible();
  await expect(page.getByRole('button', { name: /aprovar proposta/i })).toBeVisible();
});

test('Journey keeps a stable experiment assignment only after consent', async ({page}) => {
  await page.route('**/ab-test',route=>route.fulfill({contentType:'text/html',body:'<html><body></body></html>'}));
  await page.route('**/ab-events',route=>route.fulfill({json:{}}));
  await page.goto('/ab-test');
  await page.addScriptTag({url:'/assets/hub-journey.js'});
  const groups=await page.evaluate(()=>{
    const sdk=(window as unknown as {HubJourney:{init:(options:object)=>void;revoke:()=>void}}).HubJourney;
    const settings={endpoint:location.origin+'/ab-events',experiment:['a1','b1']};
    const variant=()=>document.documentElement.dataset.hubVariant;
    sdk.init(settings);
    const before=variant();
    sdk.init({...settings,consent:true});
    const first=variant();
    sdk.init({...settings,consent:true});
    const second=variant();
    sdk.revoke();
    return {before,first,second,after:variant()};
  });
  expect(groups.before).toBeUndefined();
  expect(['a','b']).toContain(groups.first);
  expect(groups.first).toBe(groups.second);
  expect(groups.after).toBeUndefined();
});

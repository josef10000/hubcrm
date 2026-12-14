import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { authEmulator, firestoreEmulator, workspaceProjectId } from './environment';

test('product context links an opportunity to the correct product and funnel', async ({page,request,baseURL}) => {
  const orgId = randomUUID();
  const email = orgId + '@example.test';
  const password = 'local-test-password';
  const account = await request.post(authEmulator.origin + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
    data: {email,password,returnSecureToken:true},
  });
  await expect(account).toBeOK();
  const {localId:uid} = await account.json();
  const str = (stringValue:string) => ({stringValue});
  const root = 'organizations/' + orgId;
  const put = async (path:string,fields:Record<string,unknown>) => {
    const response = await request.patch(firestoreEmulator.origin+'/v1/projects/'+workspaceProjectId+'/databases/(default)/documents/'+path,
      {headers:{authorization:'Bearer owner'},data:{fields}});
    await expect(response).toBeOK();
  };
  await Promise.all([
    put('profiles/'+uid,{uid:str(uid),email:str(email),orgId:str(orgId),role:str('ROLE_ADMIN'),displayName:str('Teste'),
      permissions:{arrayValue:{values:['MANAGE_SETTINGS','MANAGE_CLIENTS','MANAGE_LEADS','MANAGE_FINANCE'].map(str)}}}),
    put(root,{name:str('Teste')}),
    put(root+'/settings/preferences',{operatingMode:str('solo')}),
    put(root+'/offers/item',{name:str('Curso de café'),type:str('SINGLE'),price:{doubleValue:25},active:{booleanValue:true},createdAt:{integerValue:'1'}}),
    put(root+'/funnels/demo',{title:str('Funil de café'),nodes:{arrayValue:{values:[{mapValue:{fields:{offerId:str('item')}}}]}}}),
  ]);
  await page.route('**/api/**',route => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) return route.continue();
    const json = url.searchParams.get('op') === 'overview' ? {
      products:[],queue:[],orders:[],partial:false,to:'2026-01-30',daily:[{productId:'item',steps:{checkout_started:15}}],
    } : {};
    return route.fulfill({json});
  });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:'Entrar Agora'}).click();
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.goto('/products');
  await page.getByRole('link',{name:'Central de oportunidades'}).click();
  await expect(page.getByText(/Confira o pagamento/)).toBeVisible();
  await page.getByRole('link',{name:'Curso de café →'}).click();
  await expect(page.getByRole('link',{name:/Funil de café/})).toHaveAttribute('href','/funnels/demo');
});

import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Locator } from '@playwright/test';
import { authEmulator, firestoreEmulator, workspaceProjectId } from './environment';


async function visit19(page:import('@playwright/test').Page,area:string,screen:string){
  const nav=page.getByRole('navigation',{name:area,exact:true})
  await nav.getByRole('button',{name:'Navegar em '+area,exact:true}).click()
  const popup=nav.getByRole('dialog')
  await expect(popup).toBeVisible()
  expect(await popup.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
  await popup.getByRole('button',{name:screen,exact:true}).click()
  await expect(popup).toHaveCount(0)
  await expect(nav.locator('.x19-page')).toContainText(screen)
}

async function selectHubOption(control: Locator, choice: string | { label: string }) {
  await control.click();
  await expect(control).toHaveAttribute('aria-expanded', 'true');
  const popupId = await control.getAttribute('aria-controls');
  if (!popupId) throw new Error('O dropdown Hub não abriu o painel de opções.');
  const popup = control.page().locator(`[role="listbox"][id="${popupId}"]`);
  const option = typeof choice === 'string'
    ? popup.locator(`[role="option"][data-option-value="${choice}"]`)
    : popup.getByRole('option', {name: choice.label, exact: true});
  await option.click();
}

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mPk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const emulatorPaths = `${firestoreEmulator.origin}/v1/projects/${workspaceProjectId}/databases/(default)/documents`;
const adminHeaders = { authorization: 'Bearer owner' };

function stringValue(value: string) {
  return { stringValue: value };
}

async function seedWorkspace(api: APIRequestContext, owner = false) {
  const orgId = `org-${randomUUID()}`;
  const email = owner ? 'jfs102019@hotmail.com' : `canvas-${orgId}@example.test`;
  const password = 'local-test-password';
  let account = await api.post(`${authEmulator.origin}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    data: { email, password, returnSecureToken: true },
  });
  if(owner && account.status()===400 && (await account.json()).error?.message==='EMAIL_EXISTS'){
    account=await api.post(`${authEmulator.origin}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,{data:{email,password,returnSecureToken:true}});
  }
  await expect(account).toBeOK();
  const body = await account.json() as { localId: string };
  const uid = body.localId;
  if (owner) {
    await expect(await api.post(`${authEmulator.origin}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key`, {
      headers: adminHeaders, data: { localId: uid, emailVerified: true },
    })).toBeOK();
  }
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
    put(`organizations/${orgId}/funnels/modular-test`, { title: stringValue('Funil de regressão'), orgId: stringValue(orgId), status: stringValue('draft'), category: stringValue('custom'), nodes: { arrayValue: { values: [] } }, connections: { arrayValue: { values: [] } } }),
    put(`organizations/${orgId}/offers/sample-product`, { name: stringValue('Produto de teste'), type: stringValue('SINGLE'), price: { doubleValue: 10 }, active: { booleanValue: true }, createdAt: { integerValue: '1' } }),
    put(`organizations/${orgId}/canvases/sample`, {
      title: stringValue('Quadro de teste'), document: stringValue('{}'), createdBy: stringValue(uid),
      isPublic: { booleanValue: false },
    }),
    put(`organizations/${orgId}/canvases/other`, {
      title: stringValue('Segundo quadro'), document: stringValue('{}'), createdBy: stringValue(uid),
      isPublic: { booleanValue: false },
    }),
  ]);
  return { orgId, uid, email, password };
}

test('loads protected workspace routes and opens only authorized Canvas documents', async ({ page, request, baseURL }) => {
  test.setTimeout(180_000);
  const { orgId, uid, email, password } = await seedWorkspace(request);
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
  await expect(page.getByRole('button', { name: /^Entrar$/ })).toBeVisible();
  expect(resourceUrls.some(url => /CanvasSurface-|InteractiveSalesGlobe-|ClientModal-|OfferModal-|RadioPlayer-/.test(url))).toBe(false);

  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await expect(page.getByText('Visão Geral', { exact: true })).toHaveCount(0);
  await expect(page.locator('canvas').first()).toBeVisible();
  expect(resourceUrls.some(url => url.includes('InteractiveSalesGlobe-'))).toBe(true);

  await expect(page.getByRole('link', { name: 'Negócios' })).toHaveCount(0);
  await page.goto('/business');
  await expect(page.getByText('Consolidação disponível para o proprietário da organização.')).toBeVisible();
  expect(resourceUrls.some(url => url.includes('op=business'))).toBe(false);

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
  for (const retiredPath of ['/people', '/team', '/contracts', '/ouvidoria', '/compliance-admin', '/morning', '/referrals']) {
    await page.goto(retiredPath);
    await expect(page).toHaveURL('/');
  }
  await page.goto('/calendar');
  await expect(page.getByRole('button', {name: 'People', exact: true})).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Financeiro', exact: true})).toBeVisible();
  await page.goto(`/profile/${uid}`);
  await expect(page).toHaveURL('/settings');
  await page.goto('/workspace');
  await page.getByRole('navigation',{name:'Meu Espaço'}).getByRole('link',{name:'Biblioteca',exact:true}).click();
  await page.getByRole('button', {name:'Adicionar livro',exact:true}).click();
  await selectHubOption(page.getByRole('combobox',{name:'Formato',exact:true}),'physical');
  await page.getByLabel('Título',{exact:true}).fill('Livro modular');
  await page.getByRole('button', {name:'Salvar livro',exact:true}).click();
  await expect(page.getByRole('button', {name:'Salvar livro',exact:true})).toHaveCount(0);
  await page.getByRole('button', {name:'Detalhes de Livro modular',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Livro modular',exact:true,level:3})).toBeVisible();
  await page.getByRole('button', {name:'Abrir leitura',exact:true}).click();
  await expect(page.getByRole('button', {name: /Marcar página/})).toBeVisible();
  await page.getByRole('button', {name:'Voltar à biblioteca',exact:true}).click();

  await page.goto('/projects');
  await visit19(page,'Projetos','Templates');
  await page.getByRole('button', {name:'Novo Template',exact:true}).click();
  await page.getByPlaceholder('Ex: Clínicas, Advocacia, Varejo').fill('Template modular');
  await page.getByPlaceholder('Cole o código HTML/CSS/JS do site completo aqui (copiado do Gemini Canvas, por exemplo)...').fill('<main>Template de regressão</main>');
  await page.getByRole('button', {name:'Cadastrar Template',exact:true}).click();
  // A lista recebe o snapshot otimista antes do servidor. O editor fecha após a gravação.
  await expect(page.getByRole('button', {name:'Cadastrar Template',exact:true})).toHaveCount(0);
  await expect(page.getByRole('heading', {name:'Landing Page — Template modular',exact:true})).toBeVisible();
  await page.reload();
  await visit19(page,'Projetos','Templates');
  await expect(page.getByRole('heading', {name:'Landing Page — Template modular',exact:true})).toBeVisible();

  await page.goto('/funnels/modular-test');
  await page.locator('input[value="Funil de regressão"]').fill('Funil refatorado');
  await page.getByRole('button', {name:'Salvar Funil',exact:true}).click();
  await expect(page.getByText('Funil salvo com sucesso!', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Histórico',exact:true}).click();
  await expect(page.getByRole('dialog').getByText('Funil refatorado', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Fechar histórico'}).click();
  await page.reload();
  await expect(page.locator('input[value="Funil refatorado"]')).toBeVisible();

  await page.goto('/operation-desk');
  await expect(page.getByRole('heading', {name:'Lançamentos e aprovações'})).toBeVisible();
  await page.getByLabel('Título', {exact:true}).fill('Lançamento de teste');
  await selectHubOption(page.getByRole('combobox', { name: 'Produto', exact: true }), 'sample-product');
  await page.getByRole('button', {name:'Criar',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Lançamento de teste'})).toBeVisible();
  await expect(page.getByRole('checkbox').first()).toBeEnabled();
  await page.getByRole('checkbox').first().click();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByText('1/7 etapas concluídas')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await page.getByRole('button', {name:/Aprovações \(/}).click();
  await page.getByLabel('Título', {exact:true}).fill('Revisar página');
  await page.getByLabel('Conteúdo para revisão').fill('Página preparada para revisão humana.');
  await page.getByRole('button', {name:'Criar',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Revisar página'})).toBeVisible();
  await expect(page.getByRole('button', {name:'Aprovar',exact:true})).toBeEnabled();
  await page.getByRole('button', {name:'Aprovar',exact:true}).click();
  await selectHubOption(page.getByRole('combobox', { name: 'Filtrar decisões', exact: true }), 'approved');
  await expect(page.getByRole('heading', {name:'Revisar página'})).toBeVisible();
  await expect(page.getByRole('button', {name:'Aprovar',exact:true})).toHaveCount(0);

  // Visual contracts: full central graph, independently scrolling inspector, and normal Hub Chat.
  for (const viewport of [{width:1440,height:900}, {width:1280,height:720}]) {
    await page.setViewportSize(viewport);
    await page.goto('/ideas-studio');
    const graph = page.locator('.ideas-studio-graph-panel');
    await expect(graph.locator('canvas')).toBeVisible();
    const workspace = await page.locator('.ideas-studio-workspace').boundingBox();
    const bounds = await graph.boundingBox();
    expect(bounds!.width).toBeGreaterThan(workspace!.width * .65);
    expect(bounds!.height).toBeGreaterThan(300);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
    await page.screenshot({path:`test-results/studio-${viewport.width}.png`});
  }
  await page.getByRole('button', {name:'Expandir gráfico',exact:true}).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  const expandedGraph = await page.locator('.ideas-studio-graph-panel').boundingBox();
  expect(expandedGraph!.width).toBeGreaterThan(1278);
  await page.getByRole('button', {name:'Sair da tela cheia',exact:true}).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await page.goto('/workspace/office');
  await expect(page.locator('.office-room').first()).toBeVisible();
  await page.screenshot({path:'test-results/office-layout.png'});
  await page.getByRole('button',{name:'Agentes do escritório',exact:true}).click();
  await page.getByRole('button', { name: /Conversar diretamente com/ }).click();
  await expect(page).toHaveURL(/\/chat\?agentId=/);
  await expect(page.getByText('Agente · conversa direta', {exact:true})).toBeVisible();
  await expect(page.getByText('Contexto do Escritório', {exact:true})).toHaveCount(0);
  await expect(page.getByPlaceholder('Escreva uma mensagem...')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/chat-agent-layout.png'});
  await expect(page.locator('.hub-chat-identity img[src^="data:image/png"]')).toBeVisible();
  const composer = page.getByPlaceholder('Escreva uma mensagem...');
  const dock = page.getByTestId('navigation-dock');
  await composer.hover();
  await expect(dock).toHaveAttribute('data-hidden','true');
  await composer.focus();
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 1);
  await expect(dock).toHaveAttribute('data-hidden','true');
  await composer.blur();
  await page.mouse.move(viewport.width / 2, 30);
  await page.mouse.move(viewport.width / 2, viewport.height - 1);
  await expect(dock).toHaveAttribute('data-hidden','false');
  await page.locator('[data-chat-composer]').hover({position:{x:20,y:20}});
  await expect(dock).toHaveAttribute('data-hidden','true');

  await page.getByPlaceholder('Escreva uma mensagem...').fill('Mensagem de regressão modular');
  await page.getByPlaceholder('Escreva uma mensagem...').press('Enter');
  await expect(page.getByText('Mensagem de regressão modular', {exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Ferramentas da mensagem'}).click();
  await page.getByTitle('Templates Rápidos', {exact:true}).click();
  await expect(page.getByText('Templates de Resposta', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:/Boas-vindas/}).click();
  await expect(page.getByPlaceholder('Escreva uma mensagem...')).not.toBeEmpty();
  await page.getByPlaceholder('Escreva uma mensagem...').fill('');
  await page.getByTitle('Gravar Mensagem de Voz', {exact:true}).click();
  await expect(page.getByTitle('Cancelar gravação', {exact:true})).toBeVisible();
  await page.getByTitle('Cancelar gravação', {exact:true}).click();
  await expect(page.getByTitle('Gravar Mensagem de Voz', {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Tarefas Rápidas',exact:true}).click();
  await expect(page.getByPlaceholder('Nova tarefa rápida...')).toBeVisible();
  await page.getByRole('button', {name:'Fechar tarefas rápidas',exact:true}).click();

  await page.evaluate(() => localStorage.setItem('hubcrm-theme','branco-elite'));
  await page.reload();
  await expect(composer).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  await expect(page.getByText('Mensagem de regressão modular', {exact:true}).first()).toHaveCSS('color','rgb(255, 255, 255)');
  await page.screenshot({path:'test-results/chat-light.png'});

  await page.setViewportSize({width:390,height:844});
  await expect(composer).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/chat-mobile.png'});
  await page.getByRole('button', {name:'Voltar às conversas',exact:true}).click();
  await expect(page.getByPlaceholder('Buscar conversas...')).toBeVisible();
  await expect(composer).toBeHidden();

  await page.evaluate(() => localStorage.setItem('hubcrm-theme','orange'));
  await page.goto('/ideas-studio');
  await expect(page.locator('.ideas-studio-graph-panel canvas')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  await page.screenshot({path:'test-results/studio-mobile.png'});
  await page.getByRole('button', {name:/Guardar ideia/}).click();
  const ideaDialog = page.getByRole('dialog');
  await expect(ideaDialog).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await ideaDialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(ideaDialog).toHaveCount(0);

  expect(pageErrors, `${failedRequests.join('\n')}\n${pageErrors.map(error => error.stack).join('\n\n')}`).toEqual([]);
});

test('shows truthful VPS setup and protects credential entry in the operations center', async ({
  page,
  request,
  baseURL,
}) => {
  const { email, password } = await seedWorkspace(request);
  const connections = [
    'vps',
    'hermes',
    'opencode-go',
    'evolution',
    'auxiliary',
    'github',
    'vercel',
    'n8n',
    'telegram',
  ].map((id) => ({
    id,
    label: id,
    url: '',
    enabled: false,
    model: '',
    instance: '',
    allowedNumbers: [],
    autoReply: false,
    status: 'not_configured',
    note: 'Aguardando configuração.',
    credentialConfigured: false,
  }));
  const overview = {
    connections,
    agents: [],
    executions: [],
    policy: {
      monthlyBudgetCents: 2000,
      dailyBudgetCents: 500,
      perTaskBudgetCents: 100,
      maxConcurrent: 1,
      maxTaskMinutes: 15,
      requireReview: true,
      paused: false,
    },
    usage: {
      month: '2026-12',
      day: '2026-12-02',
      monthlySpentCents: 0,
      monthlyReservedCents: 0,
      dailySpentCents: 0,
      dailyReservedCents: 0,
    },
    server: { encryptionReady: false, allowedHostsConfigured: false, contractVersion: '1' },
    officeAgents: [],
    runtime: null,
    events: [],
  };
  await page.route('**/api/system_handler**', async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('op') === 'events-status') return route.fulfill({ json: {state:'disabled'} });
    if (url.searchParams.get('action') === 'operations' && url.searchParams.get('op') === 'overview')
      return route.fulfill({ json: overview });
    return route.fulfill({ json: {} });
  });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/operations');
  await expect(page.getByRole('heading', { name: 'Central de IA', exact: true })).toBeVisible();
  await expect(page.getByText('Prepare sua operação para conectar')).toBeVisible();
  await expect(page.getByText('Aguardando servidor', { exact: true })).toHaveCount(0);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const popup = page.locator('.ops-pop182');
  const mobileTab = async (group: string, name: string) => {
    await button('Navegar pelas áreas').click();
    const area = popup.locator('details').filter({ has: page.locator('summary', { hasText: group }) });
    if (!(await area.evaluate((e) => e.hasAttribute('open')))) await area.locator('summary').click();
    await area.getByRole('button', { name, exact: true }).click();
    await expect(popup).toHaveCount(0);
  };
  const fits = async () => {
    for (const loc of [page.locator('.ops-center'), page.locator('.on182-nav'), page.locator('.ops-content')]) {
      expect(await loc.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    }
  };
  await fits();
  await page.screenshot({ path: 'test-results/overview182-mobile.png' });
  await mobileTab('Infraestrutura', 'Homologação');
  await page.locator('summary', {hasText:'Hub Events e Hub Data'}).click();
  await button('Verificar fila').click();
  await expect(page.getByText(/A ponte ainda não foi configurada/)).toBeVisible();
  await expect(button('Reprocessar falhas')).toHaveCount(0);
  await fits();
  await mobileTab('Infraestrutura', 'Conexões');
  const gallery = page.getByRole('region', { name: 'Conexões disponíveis' });
  const gateway = gallery.getByRole('button', { name: 'VPS e gateway', exact: true });
  await expect(gateway).toBeVisible();
  await fits();
  await page.screenshot({ path: 'test-results/connections182-mobile.png' });
  await gateway.click();
  const editor = page.locator('.oc-drawer .ops-detail');
  await expect(editor).toBeVisible();
  await expect(page.locator('.oc-drawer header .ops-status').first()).toHaveAttribute(
    'data-state',
    'not_configured',
  );
  await expect(button('Cadastrar chave')).toBeDisabled();
  await expect(
    page.getByText('A proteção de credenciais precisa ser configurada no servidor antes de cadastrar chaves.'),
  ).toBeVisible();
  expect(await editor.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 820, height: 820 });
  await fits();
  await button('Infraestrutura').click();
  await button('Fixar Conexões').click();
  await page.keyboard.press('Escape');
  await button('Favoritos e recentes').click();
  await expect(popup.getByRole('button', { name: 'Conexões', exact: true })).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(popup).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 740 });
  await page.goto('/operations?tab=connections');
  await expect(gateway).toBeVisible();
  await page.screenshot({ path: 'test-results/connections182.png' });
  await button('Buscar na central').click();
  await popup.locator('input').fill('vps e gateway');
  await popup.getByRole('button', { name: 'VPS e gateway', exact: true }).click();
  await expect(editor).toBeVisible();
  await page.screenshot({ path: 'test-results/drawer182.png' });
  const workspace = page.locator('[data-hub-scroll-area]');
  const before = await page.locator('.ops-content').evaluate((el) => el.scrollTop);
  await editor.hover();
  await page.mouse.wheel(0, 1600);
  await expect.poll(() => editor.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await page.locator('.ops-content').evaluate((el) => el.scrollTop)).toBe(before);
  expect(await workspace.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await button('Fechar conexão').click();
  await button('Operação').click();
  await popup.getByRole('button', { name: 'Visão geral', exact: true }).click();
  await page.screenshot({ path: 'test-results/overview182.png' });
  await button('Mais ações').click();
  await button('Pausar todos os agentes').click();
  await expect(button('Confirmar pausa')).toBeVisible();
  await button('Cancelar').click();
  await button('Mais ações').click();
  await popup.getByRole('button', { name: 'Modo foco' }).click();
  await expect(page.locator('.on182-nav')).toHaveCount(0);
  await button('Sair do foco').click();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [group, names] of Object.entries({
    Operação: ['Oportunidades', 'Execuções', 'Conselho e metas'],
    Agentes: ['Agentes', 'Conhecimento', 'Laboratório de agentes'],
    Governança: ['Saúde e custos', 'Consumo e políticas'],
    Infraestrutura: ['Homologação', 'Cofre', 'Instalação'],
  })) {
    for (const name of names) {
      await test.step(name, async () => {
        await mobileTab(group, name);
        await expect(page.locator('.ops-content')).not.toBeEmpty();
        await fits();
      });
    }
  }
  await expect(page.getByRole('heading', { name: 'Instalação e ativação' })).toBeVisible();
  await expect(page.getByText('Aguardando servidor', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
  for (const [name, title] of [
    ['Modelos e custos', 'Modelos e custos'],
    ['Equipe e habilidades', 'Coordenação e habilidades'],
    ['Missões', 'Missões e rotinas'],
  ]) {
    await mobileTab(
      name === 'Missões' ? 'Operação' : name === 'Modelos e custos' ? 'Governança' : 'Agentes',
      name,
    );
    await fits();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: 'Nova missão' }).click();
  await page.getByPlaceholder('Lançar um produto digital').fill('Revisar campanha de teste');
  await page.getByRole('button', { name: 'Salvar missão local' }).click();
  await page.reload();
  await expect(page.getByText('Revisar campanha de teste', { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/mission-mobile.png' });
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto('/wiki?view=memory');
  await page.getByRole('button', { name: 'Nova memória' }).click();
  await page.getByLabel('Título', { exact: true }).fill('Campanha de teste');
  await page
    .getByLabel('Observação, decisão ou hipótese')
    .fill('Conferir as vendas por origem antes da próxima campanha.');
  await page.getByRole('button', { name: 'Salvar para análise' }).click();
  await page.reload();
  await expect(page.getByText('Campanha de teste', { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/knowledge-desktop.png' });
});

test('opens and saves investments from the personal finance patrimony action', async ({ page, request, baseURL }) => {
  test.setTimeout(90_000);
  const { uid, email, password } = await seedWorkspace(request);
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  let quoteRequests = 0;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/system_handler' && url.searchParams.get('action') === 'market-quote') { quoteRequests++; return route.fulfill({ json: { results: [{ ticker: 'PETR4', name: 'Petrobras de teste', priceCents: 6000, changePercent: quoteRequests === 1 ? 1 : null, updatedAt: new Date().toISOString() }] } }); }
    if (url.origin === baseURL || ['127.0.0.1', 'localhost'].includes(url.hostname)) return route.continue();
    return route.abort();
  });
  await page.goto('/personal-finance');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await visit19(page,'Patrimônio','Investimentos');
  await expect(page.getByRole('heading', { name: 'Patrimônio e investimentos', exact: true })).toBeVisible();
  await page.screenshot({path:'test-results/finance-investments.png'});
  await page.getByRole('button', { name: 'Adicionar patrimônio', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Adicionar ao patrimônio', exact: true })).toBeVisible();
  const dialog = page.getByRole('dialog', { name: 'Adicionar ao patrimônio', exact: true });
  await expect(dialog).toBeVisible();
  await page.mouse.move(640,719);
  await expect(page.getByTestId('navigation-dock')).toHaveAttribute('data-hidden','true');
  await expect(dialog.getByLabel('Buscar investimento pelo nome ou ticker', { exact: true })).toBeFocused();
  await expect(dialog.getByLabel('Buscar investimento pelo nome ou ticker', { exact: true })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Adicionar patrimônio', exact: true }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Buscar investimento pelo nome ou ticker', { exact: true }).fill('H');
  await expect(dialog.getByRole('option', { name: /HGLG11/ })).toBeVisible();
  expect(quoteRequests).toBe(0);
  await dialog.getByLabel('Buscar investimento pelo nome ou ticker', { exact: true }).fill('Petrobras');
  await dialog.getByRole('option', { name: /PETR4 · PETROBRAS/ }).click();
  await expect(dialog.getByText('Valor da posição:')).toBeVisible();
  await expect.poll(() => quoteRequests).toBe(1);
  await dialog.getByLabel('Quantidade', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Adicionar ao patrimônio', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Atualizar cotações', exact: true })).toBeVisible();
  await page.reload();
  await visit19(page,'Patrimônio','Relatórios');
  await page.getByRole('navigation', {name:'Relatórios de finanças pessoais'}).getByRole('button', {name:'Patrimônio',exact:true}).click();
  await expect(page.getByText('Petrobras de teste', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Editar', exact: true }).first().click();
  const editDialog = page.getByRole('dialog', { name: 'Editar bem ou investimento', exact: true });
  await expect(editDialog.getByLabel('Quantidade', { exact: true })).toHaveValue('2');
  await editDialog.getByRole('button', { name: 'Fechar cadastro de patrimônio' }).click();
  await expect(editDialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Atualizar cotações', exact: true }).click();
  await expect(page.getByText('1 cotação atualizada.', { exact: true })).toBeVisible();
  const records = await request.get(`${emulatorPaths}/personalFinance/${uid}/assets`, { headers: adminHeaders });
  await expect(records).toBeOK();
  const saved = await records.json() as { documents?: Array<{fields?: { ticker?: {stringValue?: string}; quoteChangePercent?: unknown }}> };
  expect(saved.documents?.some(asset => asset.fields?.ticker?.stringValue === 'PETR4')).toBe(true);
  expect(saved.documents?.[0].fields?.quoteChangePercent).toBeUndefined();
  expect(errors).toEqual([]);
});

test('removes all personal entry kinds and reopens paid invoices atomically', async ({ page, request, baseURL }) => {
  test.setTimeout(90_000);
  const { uid, email, password } = await seedWorkspace(request);
  const month = new Date().toISOString().slice(0, 7);
  const date = month + '-01';
  const root = `personalFinance/${uid}`;
  const field = (value: unknown): unknown => typeof value === 'string' ? { stringValue: value }
    : typeof value === 'boolean' ? { booleanValue: value } : { integerValue: String(value) };
  async function put(path: string, data: Record<string, unknown>) {
    await expect(await request.patch(`${emulatorPaths}/${root}/${path}`, { headers: adminHeaders,
      data: { fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, field(value)])) },
    })).toBeOK();
  }
  for (const id of ['a', 'b']) {
    await put(`accounts/${id}`, { name: `Conta ${id}`, bank: '', initialBalanceCents: 100000, ledgerRevision: 0, archived: false });
    await put(`cards/${id}`, { name: `Cartão ${id}`, bank: '', archived: false, limitCents: 100000, closingDay: 20, dueDay: 25 });
    await put(`invoices/${id}-${month}`, { cardId: id, month, dueDate: month + '-25', totalCents: 1000, paidDate: date, paymentAccountId: 'a' });
    await put(`entries/payment-${id}-${month}`, { kind: 'invoicePayment', description: `Pagamento ${id}`, date, amountCents: 1000, status: 'paid', bankAccountId: 'a', cardId: id, invoiceMonth: month, invoiceDueDate: month + '-25' });
    await put(`entries/purchase-${id}`, { kind: 'purchase', description: `Compra ${id}`, date, amountCents: 1000, cardId: id, invoiceMonth: month, invoiceDueDate: month + '-25', groupId: `group-${id}`, installment: 1, installmentCount: 1 });
  }
  for (const kind of ['income', 'expense', 'transfer', 'adjustment']) await put(`entries/${kind}`, {
    kind, description: `Teste ${kind}`, date, amountCents: 1000, bankAccountId: 'a', status: 'paid', ...(kind === 'transfer' ? { targetBankAccountId: 'b' } : {}),
  });
  await put('cards/c', { name: 'Cartão c', bank: '', archived: false, limitCents: 100000, closingDay: 20, dueDay: 25 });
  await put(`invoices/c-${month}`, { cardId: 'c', month, dueDate: month + '-25', totalCents: 0 });
  await put('entries/purchase-c', { kind: 'purchase', description: 'Compra c', date, amountCents: 1000, cardId: 'c', invoiceMonth: month, invoiceDueDate: month + '-25', groupId: 'group-c', installment: 1, installmentCount: 1 });
  await put('entries/credit', { kind: 'cardCredit', description: 'Teste crédito', date, amountCents: 1000, cardId: 'c', invoiceMonth: month, invoiceDueDate: month + '-25' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL || ['127.0.0.1', 'localhost'].includes(url.hostname)) return route.continue();
    return route.abort();
  });
  await page.goto('/personal-finance');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await visit19(page,'Patrimônio','Extrato');
  for (const description of ['Teste income', 'Teste expense', 'Teste transfer', 'Teste adjustment', 'Compra c', 'Teste crédito', 'Pagamento a', 'Compra a', 'Compra b']) {
    await page.getByRole('button', { name: `Enviar ${description} à lixeira`, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mover para a lixeira', exact: true });
    await dialog.getByRole('button', { name: 'Mover para lixeira', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: `Enviar ${description} à lixeira`, exact: true })).toHaveCount(0);
  }
  for (const id of ['a', 'b']) {
    const invoice = await request.get(`${emulatorPaths}/${root}/invoices/${id}-${month}`, { headers: adminHeaders });
    const value = await invoice.json();
    expect(value.fields.paidDate).toBeUndefined();
    expect(value.fields.totalCents.integerValue).toBe('0');
    const payment = await request.get(`${emulatorPaths}/${root}/entries/payment-${id}-${month}`, { headers: adminHeaders });
    expect((await payment.json()).fields.deletedAt.stringValue).toBeTruthy();
  }
});

test('keeps wallet issuer, model, appearance and pointer motion consistent after saving', async ({ page, request, baseURL, browser }) => {
  test.setTimeout(120_000);
  const { uid, email, password } = await seedWorkspace(request);
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === baseURL || ['127.0.0.1', 'localhost'].includes(url.hostname) ? route.continue() : route.abort();
  });
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/personal-finance');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', {name:/^Entrar$/}).click();
  await visit19(page,'Patrimônio','Carteira');
  await page.getByRole('button', {name:'Nova conta',exact:true}).click();
  const accountDialog = page.getByRole('dialog', {name:'Nova conta',exact:true});
  await selectHubOption(accountDialog.getByRole('combobox', { name: 'Banco da conta', exact: true }), 'nubank');
  await expect(accountDialog.locator('[name="bank"]')).toHaveCount(1);
  await expect(accountDialog.locator('select[name="accountProductId"]')).toHaveValue('nubank-digital');
  await expect(accountDialog.getByLabel('Tipo de conta', {exact:true})).toHaveValue('Conta digital');
  await expect(accountDialog.getByLabel('Cor da carteira', {exact:true})).toHaveValue('#820ad1');
  await accountDialog.getByLabel('Nome da conta', {exact:true}).fill('Conta do teste');
  await accountDialog.getByLabel('Saldo inicial (R$)', {exact:true}).fill('1.000,00');
  await accountDialog.getByRole('button', {name:'Salvar',exact:true}).click();
  await expect(accountDialog).toHaveCount(0);

  await page.getByRole('button', {name:'Novo cartão',exact:true}).click();
  const cardDialog = page.getByRole('dialog', {name:'Novo cartão',exact:true});
  await selectHubOption(cardDialog.getByRole('combobox', { name: 'Banco emissor', exact: true }), 'inter');
  await selectHubOption(cardDialog.getByRole('combobox', { name: 'Modelo do cartão', exact: true }), 'inter-gold');
  await expect(cardDialog.getByLabel('Cor da carteira', {exact:true})).toHaveValue('#ff7a00');
  await selectHubOption(cardDialog.getByRole('combobox', { name: 'Modelo do cartão', exact: true }), 'inter-prime');
  await expect(cardDialog.getByLabel('Bandeira', {exact:true})).toHaveValue('Mastercard');
  await expect(cardDialog.getByLabel('Cor da carteira', {exact:true})).toHaveValue('#373737');
  const virtualCard = cardDialog.getByRole('checkbox', { name: 'Cartão virtual' });
  await virtualCard.check();
  await expect(cardDialog.locator('[data-card-edition="inter-prime"] .credit-card-chip')).toHaveCount(0);
  await virtualCard.uncheck();
  await expect(cardDialog.locator('[data-card-edition="inter-prime"] .credit-card-chip')).toHaveCount(1);
  await expect(cardDialog.locator('option[value="nubank-roxinho"]')).toHaveCount(0);
  await expect(cardDialog.getByRole('img', {name:'Referência oficial de Inter Prime',exact:true})).toBeVisible();
  await expect.poll(() => cardDialog.getByRole('img', {name:'Referência oficial de Inter Prime',exact:true})
    .evaluate(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
  await page.screenshot({path:'test-results/wallet-create-desktop.png'});
  await cardDialog.getByLabel('Nome do cartão', {exact:true}).fill('Cartão principal');
  await cardDialog.getByLabel('Quatro últimos dígitos', {exact:true}).fill('1234');
  await cardDialog.getByLabel('Limite (R$)', {exact:true}).fill('5.000,00');
  await cardDialog.getByLabel('Dia de fechamento', {exact:true}).fill('10');
  await cardDialog.getByLabel('Dia de vencimento', {exact:true}).fill('20');
  await selectHubOption(cardDialog.getByRole('combobox', { name: 'Conta para pagamento', exact: true }), {label:'Conta do teste'});
  await cardDialog.getByRole('button', {name:'Salvar',exact:true}).click();
  await expect(cardDialog).toHaveCount(0);

  const response = await request.get(`${emulatorPaths}/personalFinance/${uid}/cards`, {headers:adminHeaders});
  const saved = (await response.json()).documents[0];
  expect(saved.fields.bank.stringValue).toBe('Inter');
  expect(saved.fields.cardModelId.stringValue).toBe('inter-prime');
  expect(saved.fields.brand.stringValue).toBe('mastercard');
  expect(saved.fields.color.stringValue).toBe('#373737');
  const card = page.getByRole('button', {name:'Girar Cartão principal',exact:true});
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-card-edition', 'inter-prime');
  const bounds = (await card.boundingBox())!;
  await card.hover({position:{x:bounds.width*.8,y:bounds.height*.3}});
  await expect(card).toHaveAttribute('data-pointer-active','true');
  expect(await card.boundingBox()).toEqual(bounds);
  expect(await card.evaluate(element => element.style.getPropertyValue('--instrument-tilt-y'))).not.toBe('0deg');
  expect(await card.evaluate(element => element.style.getPropertyValue('--instrument-light-x'))).toMatch(/%$/);
  await page.screenshot({path:'test-results/wallet-hover-desktop.png'});
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed','true');
  await expect(card).toHaveAccessibleDescription(/Final 1234\. Fechamento 10\. Vencimento 20/);
  await page.getByRole('button', { name: 'Ocultar valores', exact: true }).click();
  await expect(card).toHaveAccessibleDescription(/Final \*\*\*\*\. Fechamento \*\*\*\*\. Vencimento \*\*\*\*/);
  await page.getByRole('button', { name: 'Mostrar valores', exact: true }).click();
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-pressed','false');
  await page.mouse.move(10,10);
  await expect(card).not.toHaveAttribute('data-pointer-active','true');
  await page.emulateMedia({reducedMotion:'reduce'});
  await card.hover({position:{x:bounds.width*.8,y:bounds.height*.3}});
  await expect(card).not.toHaveAttribute('data-pointer-active','true');
  await page.screenshot({path:'test-results/wallet-reduced-motion.png'});

  await page.reload();
  const miniCard = page.getByRole('button', { name: 'Ver fatura de Cartão principal', exact: true });
  await expect(miniCard).toHaveAttribute('data-card-edition', 'inter-prime');
  await miniCard.click();
  await expect(page.locator('.personal-wallet-invoice')).toBeFocused();
  await expect(card).toBeVisible();
  const actions = page.getByRole('group', { name: 'Ações do cartão Cartão principal', exact: true });
  const more = actions.getByRole('button', { name: 'Mais opções' });
  const cardMenu = page.getByRole('menu', { name: 'Ações do cartão Cartão principal' });
  await expect(actions.getByRole('button')).toHaveCount(1);
  await expect(cardMenu).toHaveCount(0);
  await more.press('ArrowDown');
  await expect(cardMenu.getByRole('menuitem', { name: 'Editar' })).toBeFocused();
  await expect(cardMenu.getByRole('menuitem', { name: 'Excluir cartão' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cardMenu).toHaveCount(0);
  await expect(more).toBeFocused();
  await more.click();
  await cardMenu.getByRole('menuitem', { name: 'Editar' }).click();
  const edit = page.getByRole('dialog', {name:'Editar cartão',exact:true});
  await expect(edit.locator('select[name="cardModelId"]')).toHaveValue('inter-prime');
  await expect(edit.getByLabel('Nome do cartão', {exact:true})).toHaveValue('Cartão principal');
  await page.setViewportSize({width:390,height:844});
  await edit.getByRole('combobox', { name: 'Banco emissor', exact: true }).scrollIntoViewIfNeeded();
  await expect(edit.getByRole('combobox', { name: 'Banco emissor', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/wallet-create-mobile.png'});
  await page.mouse.move(195,843);
  await expect(page.getByTestId('navigation-dock')).toHaveAttribute('data-hidden','true');
  await selectHubOption(edit.getByRole('combobox', { name: 'Banco emissor', exact: true }), 'nubank');
  await selectHubOption(edit.getByRole('combobox', { name: 'Modelo do cartão', exact: true }), 'nubank-ultravioleta');
  await expect(edit.getByLabel('Cor da carteira', {exact:true})).toHaveValue('#4c1674');
  await expect(edit.getByLabel('Nome do cartão', {exact:true})).toHaveValue('Cartão principal');
  await edit.getByRole('button', {name:'Salvar',exact:true}).click();
  await expect(edit).toHaveCount(0);
  expect(errors).toEqual([]);

  const mobileContext = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    storageState: await page.context().storageState({ indexedDB: true }),
  });
  try {
    const mobile = await mobileContext.newPage();
    await mobile.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === baseURL || ['127.0.0.1', 'localhost'].includes(url.hostname) ? route.continue() : route.abort();
    });
    await mobile.goto('/personal-finance');
    await visit19(mobile,'Patrimônio','Carteira');
    const mobileCard = mobile.getByRole('button', { name: 'Ver fatura de Cartão principal' });
    await mobileCard.tap();
    await expect(mobile.locator('.personal-wallet-invoice')).toBeFocused();
    await mobile.getByRole('button', { name: 'Ver verso', exact: true }).tap();
    await expect(mobile.getByRole('button', { name: 'Ver frente', exact: true })).toHaveAttribute('aria-pressed', 'true');
  } finally {
    await mobileContext.close();
  }
});

test('cycles full-screen Office floors and returns to the selected room', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const {email,password}=await seedWorkspace(request);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await expect(page.locator('.office-phaser-host canvas')).toBeVisible({timeout:20000});
  const click = (name:string) => page.getByRole('button',{name,exact:true}).click();
  await click('Elevador');
  await page.getByRole('group',{name:'Escolha o andar'}).getByRole('button',{name:/Jogos/}).click();
  await expect(page.getByRole('combobox',{name:'Selecionar andar'})).toContainText('Jogos');
  await page.waitForTimeout(600);
  await page.screenshot({path:'test-results/office-arcade.png'});
  const lift = page.getByRole('group',{name:'Escolha o andar'});
  await click('Elevador');
  await lift.getByRole('button',{name:/Andar principal/}).click();
  await expect(lift).toBeHidden();
  await expect(page.locator('#office-roster')).toHaveCount(0);
  await expect(page.getByRole('combobox',{name:'Selecionar andar'})).toContainText('Andar principal');
  await click('Elevador');
  await expect(lift.getByRole('button',{name:/Andar principal/})).toBeDisabled();
  await lift.getByRole('button',{name:/Refeitório/}).click();
  await expect(page.getByRole('combobox',{name:'Selecionar andar'})).toContainText('Refeitório');
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  await page.waitForTimeout(800);
  await page.screenshot({path:'test-results/office-commons.png'});
  await click('Tela cheia');
  const label=page.locator('[data-tour-location]');
  await expect(label).toContainText('Refeitório');
  await expect(page.locator('.office-phaser-host canvas')).toHaveCount(1);
  await click('Pausar passeio');
  await page.waitForTimeout(18000);
  await expect(label).toContainText('Refeitório');
  await page.mouse.move(410,310);
  await click('Continuar passeio');
  await expect(label).not.toContainText('Refeitório',{timeout:31000});
  await page.mouse.move(430,320);
  await click('Sair da tela cheia');
  await expect(page.getByRole('combobox',{name:'Selecionar andar'})).toContainText('Refeitório');
  expect(errors).toEqual([]);
});

test('uses the Office portrait in chat and opens Hub references without losing the conversation', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const {email,password,orgId}=await seedWorkspace(request);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.route('https://api.open-meteo.com/**',route=>route.fulfill({json:{
    current:{precipitation:1,cloud_cover:86,temperature_2m:16},daily:{sunrise:[Date.now()/1000-3600],sunset:[Date.now()/1000+36000]}
  }}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await expect(page.locator('.office-phaser-host canvas')).toBeVisible({timeout:20000});
  await expect(page.getByRole('button', {name:'Chamar reunião',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  await expect(page.getByRole('button',{name:'Chuva nas janelas'})).toHaveCount(0);
  const officeCanvas = page.locator('.office-phaser-host canvas');
  const viewport = page.viewportSize()!;
  await page.setViewportSize({width:1233,height:610});
  await expect.poll(() => officeCanvas.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(1110);
  await page.screenshot({path:'test-results/office-wide.png'});
  await page.getByRole('button',{name:'Tela cheia',exact:true}).click();
  await page.mouse.move(450,240);
  await expect(page.locator('.office-studio[data-immersive]')).toBeVisible({timeout:8000});
  await expect.poll(() => officeCanvas.evaluate(el => el.getBoundingClientRect().width / window.innerWidth)).toBeGreaterThan(0.99);
  await page.screenshot({path:'test-results/office-immersive.png'});
  await page.mouse.move(520,250);
  await expect(page.locator('.office-studio[data-immersive]')).toHaveCount(0);
  await page.getByRole('button',{name:'Sair da tela cheia',exact:true}).last().click();
  await page.setViewportSize(viewport);
  await expect(page.locator('.agent-office-fullscreen')).toHaveCount(0);
  await page.screenshot({path:'test-results/office-day.png'});
  await page.getByRole('button',{name:'Configurar escritório'}).click();
  await page.locator('.office-weather summary').click();
  await expect(page.locator('.office-weather')).toContainText('Carapicuíba');
  await expect(page.locator('.office-weather')).toContainText('Chuva · 16 °C');
  await expect(page.getByRole('button',{name:/Desconectar cidade|Voltar ao automático/})).toHaveCount(0);
  await page.locator('.office-weather summary').click();
  await expect(page.getByRole('combobox',{name:'Iluminação do escritório'})).toHaveCount(0);
  await expect(page.getByRole('slider',{name:'Intensidade da luz noturna'})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.screenshot({path:'test-results/office-night-desktop.png'});
  await page.locator('.office-phaser-room .sr-only button').first().press('Enter');
  const agentCard=page.locator('#office-roster');
  await expect(agentCard.locator('.office-selected-agent p').first()).not.toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(agentCard).toHaveCount(0);

  await page.getByRole('button',{name:'Configurar escritório',exact:true}).click();
  await page.getByRole('button',{name:'Mover móveis',exact:true}).click();
  await page.locator('.office-editor-tools summary').first().click();
  const furniture=page.locator('.office-editor-tools input[type="checkbox"]');
  const count=await furniture.count();
  await furniture.first().check();
  await page.locator('.office-editor-tools summary').first().click();
  await expect(page.locator('.office-editor-tools summary').first()).toContainText('Móveis · 1 ');
  const art = page.locator('.office-editor-tools details').filter({hasText:'Arte local'});
  await art.locator('summary').click();
  await expect(page.locator('.office-editor-tools input[type=file]')).toHaveCount(1);
  await expect(art.locator('input[type=file]')).toHaveAttribute('accept','image/png');
  await art.locator('input[type=file]').setInputFiles({name:'piece.png',mimeType:'image/png',buffer:png});
  await art.getByRole('button',{name:'Aplicar a este tipo'}).click();
  await art.getByRole('button',{name:'Restaurar arte original'}).click();
  await expect(art.getByRole('button',{name:'Restaurar arte original'})).toHaveCount(0);
  await art.locator('summary').click();
  await page.locator('.office-editor-tools summary').first().click();
  await page.getByRole('button',{name:'Girar 90°',exact:true}).click();
  await page.getByRole('button',{name:'Duplicar',exact:true}).click();
  await expect(furniture).toHaveCount(count+1);
  await furniture.nth(1).check();
  await expect(page.getByRole('button',{name:'Alinhar linha',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Concluir posição',exact:true}).click();
  await expect.poll(() => officeCanvas.evaluate(canvas => {
    const c = canvas as HTMLCanvasElement;
    return c.getContext('2d')?.getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
  })).toBe(255);
  await page.screenshot({path:'test-results/office-life-desktop.png'});

  await page.getByRole('button',{name:'Agentes do escritório',exact:true}).click();
  const editNina=page.getByRole('button',{name:'Editar Nina',exact:true});
  await editNina.click();
  await page.getByRole('button',{name:'Aparência',exact:true}).click();
  const hair=page.getByRole('combobox',{name:'Penteado'});
  await selectHubOption(hair,'bun');
  await page.getByRole('button',{name:'Girar para a direita'}).click();
  await page.screenshot({path:'test-results/office-appearance.png'});
  await page.getByRole('button',{name:'Salvar agente'}).click();
  await expect(page.getByText('Editar agente',{exact:true})).toHaveCount(0);
  if(!await editNina.isVisible()) await page.getByRole('button',{name:'Agentes do escritório',exact:true}).click();
  await editNina.click();
  await page.getByRole('button',{name:'Aparência',exact:true}).click();
  await expect(hair).toContainText('Coque');
  await page.getByRole('button',{name:'Cancelar',exact:true}).click();
  if(!await editNina.isVisible()) await page.getByRole('button',{name:'Agentes do escritório',exact:true}).click();
  await page.getByRole('button',{name:/Conversar diretamente com/}).click();
  const portrait=page.locator('.hub-chat-identity img');
  await expect(portrait).toHaveAttribute('src',/^data:image\/png/);
  const image=await portrait.getAttribute('src');
  const name = await portrait.getAttribute('alt');
  await expect(page.locator('.hub-chat-sidebar').getByRole('img', { name: name!, exact: true }).first()).toHaveAttribute('src', image!);
  const agentId = new URL(page.url()).searchParams.get('agentId');
  expect(agentId).toBeTruthy();
  const orgOffice = emulatorPaths + '/organizations/' + orgId + '/agent_office/config';
  const updatedAgent = {
    id: stringValue(agentId!), name: stringValue(name!), role: stringValue('Operações'),
    look: { integerValue: '9' }, color: stringValue('#1901ee'),
  };
  await expect(await request.patch(orgOffice, {
    headers: adminHeaders,
    data: { fields: { agents: { arrayValue: { values: [{ mapValue: { fields: updatedAgent } }] } } } },
  })).toBeOK();
  await expect(portrait).not.toHaveAttribute('src', image!);
  const input=page.getByPlaceholder('Escreva uma mensagem...');
  await input.fill('@Produto');
  await page.getByRole('button',{name:/Produto de teste produto/i}).click();
  await input.press('Enter');
  await page.getByRole('button',{name:'@Produto de teste',exact:true}).click();
  await expect(page.getByRole('complementary',{name:'Prévia'})).toBeVisible();
  await page.getByRole('button',{name:'Fechar prévia'}).click();
  await page.getByTitle('Gravar Mensagem de Voz',{exact:true}).click();
  await page.getByTitle('Revisar gravação',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Guardar no Estúdio de Ideias'})).toBeVisible();
  await page.getByRole('button',{name:'Descartar',exact:true}).click();
  expect(errors).toEqual([]);
});

test('explores growth funnel, visitor journey and channel setup on desktop and mobile', async ({ page, request }) => {
  test.setTimeout(90000);
  const {email,password}=await seedWorkspace(request);
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const now=Date.now(),visitorKey='a'.repeat(64);
  const product={id:'sample-product',name:'Produto de teste',niche:'Saúde',kind:'own'};
  const overview={products:[product],publications:[{id:'post',product:product.id,niche:'Saúde',channel:'instagram',profile:'Perfil Saúde',creative:'Gancho de teste',published:day,views:10000,clicks:300}],daily:[{id:'daily',day,productId:product.id,source:'instagram',publicationId:'post',steps:{session_started:100,product_view:65,lead_created:25,checkout_started:12}}],orders:[{id:'order',offerId:product.id,productName:product.name,amount:20,status:'paid',paidAt:now,firstTouchAt:now-3600000,attribution:{utmSource:'instagram',utmContent:'post'},kind:'own'}],sessions:[{id:'session',visitorKey,day,productId:product.id,source:'instagram',publicationId:'post',steps:{session_started:true,product_view:true,checkout_started:true},firstAt:now-3600000,lastAt:now}],observations:[{id:'metrics',day,productId:product.id,publicationId:'post',connectionId:'account',channel:'instagram',profile:'Perfil Saúde',impressions:10000,clicks:300,spendCents:0,mode:'organic',updatedAt:now}],connections:[],sites:[],queue:[],partial:false,secretsReady:false,from:day,to:day};
  await page.route('**/api/system_handler**',async route=>{
    const url=new URL(route.request().url());
    if(url.searchParams.get('action')!=='growth')return route.fulfill({json:{}});
    const op=url.searchParams.get('op');
    if(op==='overview')return route.fulfill({json:{...overview,from:url.searchParams.get('from'),to:url.searchParams.get('to')}});
    if(op==='journey')return route.fulfill({json:{visitor:{id:visitorKey,clientId:null,firstTouch:{at:now-3600000,source:'instagram',path:'/artigo'},lastTouch:{at:now-1000,source:'instagram',path:'/checkout'}},events:[{id:'event',kind:'product_view',occurredAt:now-3600000,source:'instagram',medium:'organic',campaign:'teste',path:'/artigo'}],orders:[{id:'order',productName:product.name,amount:20,status:'paid',paidAt:now}],nextBefore:null,ordersPartial:false}});
    const body=route.request().postDataJSON();
    if(op==='save-connection'){overview.connections.push({...body.input,id:'account',credentialConfigured:false,status:'prepared'} as never);return route.fulfill({json:{id:'account'}});}
    if(op==='save-site'){overview.sites.push({...body.input,id:'site'} as never);return route.fulfill({json:{id:'site'}});}
    return route.fulfill({json:{ok:true}});
  });
  await page.goto('/growth');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByRole('heading',{name:'Da descoberta à venda'})).toBeVisible();
  await selectHubOption(page.getByRole('combobox', { name: 'Nicho', exact: true }), 'Saúde');
  await expect(page.getByRole('heading',{name:'Saúde',exact:true})).toBeVisible();
  await selectHubOption(page.getByRole('combobox', { name: 'Produto', exact: true }), product.id);
  await page.getByRole('navigation',{name:'Visualizações de crescimento'}).getByRole('button',{name:'Funil',exact:true}).click();
  await page.getByRole('button',{name:/Checkout iniciado/}).click();
  await page.getByRole('button',{name:/Visitante aaaaaaaa/}).click();
  await expect(page.getByRole('heading',{name:'Pagamento confirmado'})).toBeVisible();
  await page.screenshot({path:'test-results/growth-funnel-desktop.png',fullPage:true});
  await page.getByRole('navigation',{name:'Visualizações de crescimento'}).getByRole('button',{name:'Conexões',exact:true}).click();
  await page.getByRole('button',{name:/TikTok/}).click();
  await page.getByLabel('Nome da conta',{exact:true}).fill('TikTok Saúde');
  await page.getByLabel('Identificador da conta / página',{exact:true}).fill('account-123');
  await page.getByRole('button',{name:'Salvar conexão',exact:true}).click();
  await expect(page.getByRole('button',{name:/TikTok Saúde Aguardando verificação/})).toBeVisible();
  await page.getByLabel('Nome do site',{exact:true}).fill('Blog Saúde');
  await page.getByLabel('Origem HTTPS',{exact:true}).fill('https://blog.example.test');
  await selectHubOption(page.getByRole('combobox', { name: 'Produtos acompanhados', exact: true }), product.id);
  await page.getByRole('button',{name:'Cadastrar site',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Código do rastreador'})).toHaveValue(/iniciarJornadaAposConsentimento/);
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/growth-connections-mobile.png',fullPage:true});
});

test('personal finance saves widget layout and masks values and charts', async ({ page, request, baseURL }) => {
  const { uid, email, password } = await seedWorkspace(request);
  const date = new Date().toISOString().slice(0, 10);
  const fields = {
    name: stringValue('Conta de teste'), bank: stringValue('Inter'),
    initialBalanceCents: { integerValue: '123456' }, archived: { booleanValue: false },
  };
  await expect(await request.patch(`${emulatorPaths}/personalFinance/${uid}/accounts/account`, {
    headers: adminHeaders, data: { fields },
  })).toBeOK();
  await expect(await request.patch(`${emulatorPaths}/personalFinance/${uid}/entries/bill`, {
    headers: adminHeaders, data: { fields: {
      kind: stringValue('expense'), status: stringValue('pending'), date: stringValue(date),
      bankAccountId: stringValue('account'), description: stringValue('Conta de energia'),
      category: stringValue('Moradia'), amountCents: { integerValue: '3599' },
    } },
  })).toBeOK();

  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL && url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
    if ([baseURL, authEmulator.origin, firestoreEmulator.origin].includes(url.origin)) return route.continue();
    return route.abort();
  });
  await page.goto('/personal-finance');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  const balance = page.getByRole('region', { name: 'Saldo disponível', exact: true });
  await expect(balance).toContainText('1.234,56');
  await expect(page.getByRole('region', { name: 'Próximos vencimentos' })).toContainText('Conta de energia');
  await page.getByRole('button', { name: /Moradia/ }).click();
  await expect(page.getByText('Gastos · Moradia')).toBeVisible();
  await visit19(page,'Patrimônio','Visão geral');

  await page.getByRole('button', { name: 'Personalizar' }).click();
  const customizer = page.getByRole('dialog', { name: 'Personalizar widgets' });
  await customizer.getByRole('button', { name: 'Subir Próximos vencimentos' }).click();
  await customizer.getByRole('checkbox', { name: 'Mostrar Carteira' }).uncheck();
  await customizer.getByRole('group', { name: 'Tamanho de Saldo disponível' }).getByRole('button', { name: 'Amplo' }).click();
  await customizer.getByRole('button', { name: 'Salvar layout' }).click();
  await expect(customizer).toHaveCount(0);

  await page.reload();
  const slots = page.locator('.finance-widget-slot');
  await expect(slots).toHaveCount(5);
  await expect(slots.first().getByRole('heading')).toHaveText('Próximos vencimentos');
  await expect(slots.filter({ has: balance })).toHaveAttribute('data-size', 'wide');
  await expect(page.getByRole('region', { name: 'Carteira', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Ocultar valores' }).click();
  await expect(balance.getByText('****', { exact: true }).first()).toBeVisible();
  await expect(balance).not.toContainText('1.234,56');
  await expect(balance.locator('.finance-balance-trend')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mostrar valores' }).click();
  await expect(balance).toContainText('1.234,56');

  await page.evaluate(() => window.dispatchEvent(new Event('hub:privacy-mode:request-toggle')));
  const privacy = page.getByRole('dialog', { name: 'Ativar privacidade' });
  await privacy.getByLabel('Senha da sua conta').fill(password);
  await privacy.getByRole('button', { name: /confirmar/i }).click();
  await expect(balance).not.toContainText('1.234,56');
  await expect(balance.getByText('****', { exact: true }).first()).toBeVisible();
  await expect(balance.locator('.finance-balance-trend')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  const firstBox = await slots.nth(0).boundingBox();
  const secondBox = await slots.nth(1).boundingBox();
  expect(firstBox && secondBox && secondBox.y > firstBox.y).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('business tools for verified owner use existing workspace and isolated records', async ({page, request, baseURL}) => {
  const {email,password} = await seedWorkspace(request,true);
  const errors:Error[]=[];
  page.on('pageerror', error=>errors.push(error));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===baseURL && url.pathname.startsWith('/api/')){
      const op=url.searchParams.get('op');
      const json=op==='intelligence'?{from:'2026-12-11',to:'2026-12-11',metrics:{orders:1,cents:1200,sessions:22},summary:'Resumo de teste',activity:[],agents:[],partial:[],signals:[],readAt:Date.now()}
        :op==='pulse-config'?{periods:[],channels:[],ready:['chat'],history:[]}
        :op==='distribution-list'?{accounts:[],sites:[],contents:[],publications:[],partial:false}
        :op==='links-list'?{links:[],partial:false}
        :op==='assets-list'?{assets:[],partial:false}
        :op==='automation'?{flows:[],runs:[],agents:[]}
        :op==='business'?{sales:[],partial:false,duplicates:0,invalid:0,tracking:{backend:'firestore',dailyLimit:1000},readAt:Date.now()}:{};
      return route.fulfill({json});
    }
    if([baseURL,authEmulator.origin,firestoreEmulator.origin].includes(url.origin))return route.continue();
    return route.abort();
  });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await page.getByRole('link',{name:'Negócios'}).click();
  await expect(page.getByRole('heading',{name:'O que merece atenção'})).toBeVisible();
  const groups22=page.getByRole('navigation',{name:'Áreas da Central',exact:true});
  await groups22.getByRole('button',{name:'Saúde',exact:true}).click();
  await page.getByRole('navigation',{name:'Ferramentas de Saúde'}).getByRole('button',{name:'Dependências',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Mapa de dependências',exact:true})).toBeVisible();
  await groups22.getByRole('button',{name:'Hoje',exact:true}).click();
  await page.getByRole('navigation',{name:'Ferramentas de Hoje'}).getByRole('button',{name:'Visão geral',exact:true}).click();
  await expect(page.getByRole('heading',{name:'O que merece atenção'})).toBeVisible();
  const scrollBeforeMenu = await page.evaluate(() => document.scrollingElement?.scrollTop || 0);
  await page.getByRole('button',{name:'Escolher área da Central'}).click();
  const menu = page.locator('#business-areas-menu');
  await expect(menu).toBeVisible();
  await page.screenshot({path:'test-results/business-menu-fixed.png'});
  const menuLayout = await menu.evaluate(element => {
    const [first, second] = [...element.querySelectorAll('section')].map(section => section.getBoundingClientRect());
    const bounds = element.getBoundingClientRect();
    return { firstRight: first.right, firstBottom: first.bottom, secondLeft: second.left, secondTop: second.top, width: bounds.width, viewportWidth: innerWidth, surface: getComputedStyle(element).backgroundColor };
  });
  expect(menuLayout.firstRight <= menuLayout.secondLeft || menuLayout.firstBottom <= menuLayout.secondTop).toBe(true);
  expect(menuLayout.width).toBeLessThanOrEqual(menuLayout.viewportWidth);
  expect(menuLayout.surface).toMatch(/^rgb\(/);
  expect(await page.evaluate(() => document.scrollingElement?.scrollTop || 0)).toBe(scrollBeforeMenu);
  await page.getByRole('searchbox',{name:'Buscar área'}).fill('depend');
  await expect(page.locator('#business-areas-menu').getByRole('button',{name:'Dependências',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#business-areas-menu')).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Escolher área da Central'}).click();
  await expect(menu).toBeVisible();
  expect(await menu.evaluate(element=>element.matches(':modal')&&element.clientWidth<=innerWidth)).toBe(true);
  await page.getByRole('searchbox',{name:'Buscar área'}).fill('saude');
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('button',{name:'Saúde dos dados',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page).toHaveURL(/tab=saude/);
  await page.setViewportSize({width:1280,height:720});
  for(const [area,heading] of [['Inteligência','Inteligência comercial'],['Pulse','Agenda e entregas'],['Linha do tempo','Linha do tempo'],['Automações','Automações'],['Experimentos','Laboratório de experimentos A/B'],['Simulador','Simulador de metas mensais'],['Biblioteca','Hub Vault'],['Links','Hub Links'],['Canais e sites','Canais, sites e distribuição'],['Decisões','O que precisa de você'],['Ativos digitais','Ativos digitais'],['Dependências','Mapa de dependências']]){
    await page.getByRole('button',{name:'Escolher área da Central'}).click();
    await page.locator('#business-areas-menu').getByRole('button',{name:area,exact:true}).click();
    await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  }
  const workspaceNavigation = page.locator('[data-workspace-navigation]');
  await expect(workspaceNavigation).toBeVisible();
  await expect(page.getByTestId('navigation-dock')).toHaveCount(1);
  await workspaceNavigation.getByRole('button', { name: 'Foco', exact: true }).click();
  await expect(workspaceNavigation).toHaveCount(0);
  await expect(page.getByRole('banner')).toHaveCount(0);
  await expect(page.getByTestId('navigation-dock')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Mapa de dependências', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sair do modo foco', exact: true }).click();
  await expect(workspaceNavigation).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByTestId('navigation-dock')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Estúdio de Ideias keeps long notes and research controls reachable without scrolling the page', async ({
  playwright,
  request,
  baseURL,
}) => {
  test.setTimeout(150000);
  const browser = await playwright.chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=OverlayScrollbar'],
    ignoreDefaultArgs: ['--hide-scrollbars'],
  });
  try {
    const page = await browser.newPage({ baseURL });
    const { orgId, email, password } = await seedWorkspace(request);
    await Promise.all(
      Array.from({ length: 16 }, async (_, i) => {
        const result = await request.patch(`${emulatorPaths}/organizations/${orgId}/ideas/long-${i}`, {
          headers: adminHeaders,
          data: {
            fields: {
              title: stringValue('Ideia de teste ' + i),
              body: stringValue('Texto de uma ideia longa. '.repeat(55)),
              status: stringValue('inbox'),
              createdAt: { timestampValue: '2026-12-11T12:00:00Z' },
            },
          },
        });
        await expect(result).toBeOK();
      }),
    );
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL && url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
      if ([baseURL, authEmulator.origin, firestoreEmulator.origin].includes(url.origin)) return route.continue();
      return route.abort();
    });
    await page.goto('/');
    await page.getByPlaceholder('seu@email.com').fill(email);
    await page.locator('input[type=password]').fill(password);
    await page.getByRole('button', { name: /^Entrar$/ }).click();
    await expect(page.locator('canvas').first()).toBeVisible();
    await page.goto('/ideas-studio');
    const details = page.locator('.ideas-studio-detail-panel');
    await expect(details.locator('h2')).toBeVisible();
    async function scrollToEnd(panel: Locator) {
      const box = await panel.boundingBox();
      expect(box!.height).toBeGreaterThan(145);
      expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
      await panel.hover();
      await page.mouse.wheel(0, 6000);
      await expect
        .poll(() => panel.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
        .toBeLessThan(2);
      expect(await panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      await panel.focus();
      await page.keyboard.press('Home');
      await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBe(0);
    }
    for (const [width, height] of [
      [1280, 720],
      [1024, 600],
      [390, 700],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.getByRole('button', { name: 'Mapa', exact: true }).click();
      const graph = page.locator('.ideas-studio-graph-panel');
      // Keyboard focus must never scroll the clipped workspace ancestors.
      const workspaceScroll = () => graph.evaluate((el) => {
        const positions: number[] = [];
        for (let parent = el.parentElement; parent; parent = parent.parentElement) {
          if (parent.matches('.ideas-studio-workspace, .ideas-studio-layout, .ideas-studio-idea-page, .ideas-studio-content, .ideas-studio-shell')) positions.push(parent.scrollTop);
        }
        return positions;
      });
      expect((await workspaceScroll()).every((top) => top === 0)).toBe(true);
      const before = await graph.boundingBox();
      expect(before!.height).toBeGreaterThan(height > 500 && width > 760 ? 400 : 195);
      if (width === 1280) {
        const panel = (await details.boundingBox())!;
        const gutter = await details.evaluate((el) => el.getBoundingClientRect().width - el.clientWidth - 2);
        expect(gutter).toBeGreaterThan(0);
        const x = panel.x + panel.width - gutter / 2 - 1;
        await page.mouse.move(x, panel.y + 28);
        await page.mouse.down();
        await page.mouse.move(x, panel.y + panel.height - 20, { steps: 10 });
        await page.mouse.up();
        await expect.poll(() => details.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
        await details.focus();
        await page.keyboard.press('Home');
        await expect.poll(() => details.evaluate((el) => el.scrollTop)).toBe(0);
      }
      await page.getByRole('button', { name: 'Filtros', exact: true }).click();
      await expect(page.getByRole('combobox', { name: 'Filtrar por tipo' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#studio-filter-options')).toBeHidden();
      await page.screenshot({ path: `test-results/studio-long-${width}.png` });
      await scrollToEnd(details);
      expect(await graph.boundingBox()).toEqual(before);
      expect((await workspaceScroll()).every((top) => top === 0)).toBe(true);
      if (width === 390) {
        await page.getByRole('button', { name: 'Ampliar detalhes' }).click();
        expect((await details.boundingBox())!.height).toBeGreaterThan(400);
        await page.getByRole('button', { name: 'Voltar à visualização' }).click();
      }
      for (const mode of ['Radar', 'Memória']) {
        await page.getByRole('button', { name: mode, exact: true }).click();
        await scrollToEnd(page.locator('.studio-learning > aside'));
        await scrollToEnd(page.locator('.studio-learning > article'));
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight + 1 && window.scrollY === 0,
        ),
      ).toBe(true);
    }
  } finally {
    await browser.close();
  }
});

test('replay and recovery preserve private drafts after reconnection', async ({page,request,baseURL})=>{
  const {email,password}=await seedWorkspace(request);
  await page.route('**/api/**',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==baseURL)return route.continue();
    return route.fulfill({json:{from:'2000-01-01',metrics:{},activity:[],signals:[],partial:[]}});
  });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await page.getByRole('button',{name:'Hub Replay'}).click();
  await expect(page.getByRole('region',{name:'Hub Replay'})).toBeVisible();
  await page.getByRole('button',{name:'Fechar replay'}).click();
  await page.goto('/recovery');
  await page.getByRole('link',{name:/Restaurar lançamentos/}).click();
  await expect(page.getByText('Lixeira vazia.')).toBeVisible();
  await page.goto('/ideas-studio?recover=trash');
  await expect(page.getByText('Nenhuma ideia na lixeira.')).toBeVisible();
  await page.keyboard.press('Escape');
  const open=page.getByRole('button',{name:'Guardar ideia',exact:true});
  await open.click();
  const title=page.getByPlaceholder('Dê um nome para esta ideia');
  await expect(title).toBeVisible();
  await page.context().setOffline(true);
  await title.fill('Rascunho offline');
  await page.getByRole('button',{name:'Desfazer alteração'}).click();
  await expect(title).toHaveValue('');
  await page.getByRole('button',{name:'Refazer alteração'}).click();
  await expect(title).toHaveValue('Rascunho offline');
  await page.context().setOffline(false);
  await page.goto('/ideas-studio');
  await open.click();
  await expect(title).toHaveValue('Rascunho offline');
});

test('Office lift opens on arrival and only closes behind a departing visitor on a stationary floor', async ({page,request})=>{
  const {orgId,email,password}=await seedWorkspace(request);
  const publish=async(present:boolean)=>{
    const fields={id:stringValue('visitor'),name:stringValue('Visitante'),floorId:stringValue('office-arcade'),areaId:stringValue('office-arcade-hall'),status:stringValue('idle')};
    await expect(await request.patch(`${emulatorPaths}/organizations/${orgId}/agent_office/runtime`,{
      headers:adminHeaders,data:{fields:{mode:stringValue('live'),agents:{arrayValue:{values:present?[{mapValue:{fields}}]:[]}}}}
    })).toBeOK();
  };
  await publish(false);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await expect(page.getByText('Sem sinal recente',{exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Elevador'}).click();
  await page.getByRole('group',{name:'Escolha o andar'}).getByRole('button',{name:/Jogos/}).click();
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  const canvas=page.locator('.office-phaser-host canvas');
  const lamp=()=>canvas.evaluate(el=>{
    const c=el as HTMLCanvasElement;
    const [r,g]=c.getContext('2d')!.getImageData(Math.round(c.width*.744)-5,551,1,1).data;
    return g-r;
  });
  await expect.poll(lamp).toBeLessThan(-20);
  await publish(true);
  await expect.poll(lamp,{intervals:[100]}).toBeGreaterThan(50);
  await expect.poll(lamp,{timeout:20000}).toBeLessThan(-20);
  await publish(false);
  await expect.poll(lamp,{intervals:[120],timeout:30000}).toBeGreaterThan(50);
  await expect.poll(lamp).toBeLessThan(-20);
});

test('Office commons takes an order to a reserved seat while the gym is occupied', async ({page,request})=>{
  const {orgId,email,password}=await seedWorkspace(request);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const visitors=[...Array<string>(9).fill('gym'),'shop','dining'].map((kind,index)=>({mapValue:{fields:{
    id:stringValue('guest-'+index), name:stringValue('Visitante '+index), status:stringValue('break'),
    floorId:stringValue(kind==='gym'?'office-gym':'office-commons'), areaId:stringValue(kind==='gym'?'office-gym-gym':'office-commons-'+kind),
  }}}));
  await expect(await request.patch(`${emulatorPaths}/organizations/${orgId}/agent_office/runtime`,{
    headers:adminHeaders,data:{fields:{mode:stringValue('live'),agents:{arrayValue:{values:visitors}}}}
  })).toBeOK();
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.addInitScript(()=>localStorage.setItem('office-lighting','day'));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await expect(page.locator('.office-studio-status')).toContainText('Ao vivo');
  await page.getByRole('button',{name:'Elevador'}).click();
  await page.getByRole('group',{name:'Escolha o andar'}).getByRole('button',{name:/Refeitório/}).click();
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  const canvas=page.locator('.office-phaser-host canvas');
  // A green garnish appears on the first plate only once the visitor sits with their tray.
  const served=()=>canvas.evaluate(el=>{
    const c=el as HTMLCanvasElement;
    const scale=Math.min(1.18,Math.sqrt(c.width/1000));
    const px=Math.round(c.width*.62-27*scale);
    const [r,g,b]=c.getContext('2d')!.getImageData(px-5,389,1,1).data;
    return g-r>15 && g-b>42;
  });
  await expect.poll(served).toBe(false);
  await page.screenshot({path:'test-results/office-shopping.png'});
  await expect.poll(served,{timeout:50000}).toBe(true);
  await page.screenshot({path:'test-results/office-dining.png'});
  await page.getByRole('button',{name:'Elevador'}).click();
  await page.getByRole('group',{name:'Escolha o andar'}).getByRole('button',{name:/Academia/}).click();
  await expect(page.getByRole('combobox',{name:'Selecionar andar'})).toContainText('Academia');
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  await page.waitForTimeout(1300);
  await page.screenshot({path:'test-results/office-gym.png'});
  // The amber wood of the previous dining table must not survive on the cardio mat.
  expect(await canvas.evaluate(el=>{
    const c=el as HTMLCanvasElement;
    const [r,,b]=c.getContext('2d')!.getImageData(Math.round(c.width*.145),400,1,1).data;
    return b>r;
  })).toBe(true);
  // Track the amber pin in the right stack of the first cable machine, away from the sprite.
  const weightPin=()=>canvas.evaluate(el=>{
    const c=el as HTMLCanvasElement;
    const scale=Math.min(1.18,Math.sqrt(c.width/1000));
    const x=Math.round(c.width*.604+30*scale);
    const pixels=c.getContext('2d')!.getImageData(x,178,1,18).data;
    for(let row=0;row<18;row++){
      const at=row*4;
      // At night the amber pin is shaded to approximately [200,159,75].
      // Require amber chroma against the steel background and motion below.
      const [r,g,b]=pixels.subarray(at,at+3);
      if(r>150 && r-g>22 && g-b>48 && b<130)return row;
    }
    return -1;
  });
  await expect.poll(weightPin).toBeGreaterThanOrEqual(0);
  const initial=await weightPin();
  await expect.poll(async()=>{const row=await weightPin();return row>=0 && Math.abs(row-initial)>2;}).toBe(true);
  expect(errors).toEqual([]);
});

test('Office interactive equipment renders on all districts and activity floors',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {orgId,email,password}=await seedWorkspace(request);
  const visitors=['library','spa','studio','garden','terrace','reception','pool'].flatMap(key=>
    [0,1].map(index=>{
      const prefix=(key==='reception'||key==='pool'?'campus-':'life-')+key+'-';
      const floorId=prefix+'operation-main';
      return {mapValue:{fields:{
        id:stringValue(key+'-'+index),name:stringValue('Visitante '+index),status:stringValue('break'),
        floorId:stringValue(floorId),areaId:stringValue(prefix+floorId+'-'+index),
      }}};
    }));
  await expect(await request.patch(`${emulatorPaths}/organizations/${orgId}/agent_office/runtime`,{
    headers:adminHeaders,data:{fields:{mode:stringValue('live'),agents:{arrayValue:{values:visitors}}}}
  })).toBeOK();
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  const select=page.getByRole('combobox',{name:'Selecionar andar'});
  const office=page.locator('.office-phaser-host canvas');
  await expect(office).toBeVisible();
  await page.waitForTimeout(600);
  await office.screenshot({path:'test-results/interior-main.png'});
  for(const key of ['bowling','sport','music','cafe','nap','servers','parking','pets','observatory','plaza','market','lake','zen','lookout','beach','petpark','openCinema','trucks','track','metro','pool','garden','terrace','spa','studio','library','cinema','reception','atrium','garage','museum','gym','commons','arcade']){
    const prefix=['pool','reception','atrium','garage'].includes(key)?'campus-':['garden','terrace','spa','studio','library','cinema'].includes(key)?'life-':'club-';
    const id=['gym','commons','arcade'].includes(key)?'office-'+key:
      key==='museum'?'museum-operation-main':prefix+key+'-operation-main';
    await selectHubOption(select,id);
    if(['zen','lookout','beach','petpark','openCinema','trucks','track','metro','pool','garden','terrace','parking','sport','plaza','lake','market'].includes(key)){
      await expect(page.getByRole('button',{name:'Destinos',exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Elevador',exact:true})).toHaveCount(0);
    }
    const canvas=page.locator('.office-phaser-host canvas');
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(key==='pool'?5800:400);
    expect(errors).toEqual([]);
    await canvas.screenshot({path:'test-results/office-'+key+'.png'});
  }
});

test('Office fullscreen restarts the automatic tour even after pausing',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {email,password}=await seedWorkspace(request);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await page.evaluate(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true}));
  const enter=page.getByRole('button',{name:'Tela cheia',exact:true});
  const tour=page.getByRole('navigation',{name:'Passeio automático'});
  const place=page.locator('[data-tour-location]');
  const button=(name:string)=>tour.getByRole('button',{name,exact:true});
  await enter.click();
  await expect(tour.getByRole('button')).toHaveCount(6);
  await expect(place).toHaveText('Andar principal');
  await button('Pausar passeio').click();
  await page.keyboard.press('Escape');
  await enter.click();
  await expect(button('Pausar passeio')).toBeVisible();
  await expect(place).not.toHaveText('Andar principal',{timeout:31000});
  await expect(tour).toHaveCSS('opacity','0');
  await page.mouse.move(300,320);
  await button('Cidade').click();
  await expect(place).toHaveText('Praça Central');
  const avenue=page.locator('.city-panorama canvas');
  await expect(avenue).toBeVisible();
  await avenue.evaluate(node=>node.setAttribute('data-continuous','yes'));
  await page.waitForTimeout(900);
  await avenue.screenshot({path:'test-results/city-plaza.png'});
  await page.waitForTimeout(10300);
  await avenue.screenshot({path:'test-results/city-river.png'});
  await expect(place).toHaveText('Feira da Estação',{timeout:31000});
  await page.waitForTimeout(5500);
  await avenue.screenshot({path:'test-results/city-market.png'});
  const size=await avenue.boundingBox();
  await avenue.click({position:{x:size!.width/2,y:size!.height*.42}});
  const store=page.getByRole('dialog',{name:'Supermercado'});
  await expect(store).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(store).toBeHidden();
  await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'reduce'});
  // Exercise the full loop without a six-minute CI wait.
  await page.evaluate(()=>{
    const timer=window.setInterval.bind(window);
    window.setInterval=((fn:TimerHandler,ms:number,...args:unknown[])=>timer(fn,[17000,24000].includes(ms)?1250:ms,...args)) as typeof window.setInterval;
  });
  await enter.click();
  await expect(place).toHaveText('Praça Central');
  await avenue.evaluate(node=>node.setAttribute('data-continuous','yes'));
  const names=new Set<string>();
  for(let i=0;i<16;i++){
    const name=await place.innerText();
    names.add(name);
    await expect(avenue).toHaveAttribute('data-continuous','yes');
    if(i===7||i===11)await avenue.screenshot({path:'test-results/city-'+i+'.png'});
    await expect(place).not.toHaveText(name,{timeout:6000});
  }
  expect(names.size).toBe(16);
  await expect(place).toHaveText('Praça Central');
  await page.mouse.move(330,310);
  await button('Som').click();
  await expect(button('Som')).toHaveAttribute('aria-pressed','true');
  await button('Office').click();
  await expect(avenue).toHaveCount(0);
  await expect(place).not.toHaveText(/Praça Central|Estacionamento externo|Parque do Lago|Feira da Estação/);
  await button('Sair da tela cheia').click();
  await expect(enter).toBeVisible();
  expect(errors).toEqual([]);
});

test('Office hybrid interrupts leisure per agent and keeps a disconnected feed out of demo mode', async ({page,request})=>{
  page.setDefaultTimeout(15000);
  const {orgId,email,password}=await seedWorkspace(request);
  const url=`${emulatorPaths}/organizations/${orgId}/agent_office/runtime`;
  const publish=async(status:string)=>{
    const values=[['ops','Nina',status],['finance','Caio','working']].map(([id,name,state])=>({mapValue:{fields:{
      id:stringValue(id),name:stringValue(name),status:stringValue(state),areaId:stringValue(id),
      floorId:stringValue('floor-main'),task:stringValue(state==='working'?'Tarefa real':'Disponível'),
    }}}));
    await expect(await request.patch(url,{headers:adminHeaders,data:{fields:{mode:stringValue('live'),updatedAt:{integerValue:String(Date.now())},agents:{arrayValue:{values}}}}})).toBeOK();
  };
  await publish('idle');
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await expect(page.getByRole('button',{name:'Prédio e maquete'})).toHaveCount(0);
  const rooms=page.getByRole('combobox',{name:'Selecionar andar'});
  await selectHubOption(rooms,{label:'Museu do Hub'});
  await page.getByRole('button',{name:'Abrir acervo do museu'}).click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await selectHubOption(rooms,{label:'Andar principal'});
  const status=page.locator('.office-studio-status');
  await expect(status).toContainText('Ao vivo');
  await page.getByRole('button',{name:'Agentes do escritório',exact:true}).click();
  const row=(name:string)=>page.locator('.office-agent-row-main').filter({hasText:name});
  await expect(page.locator('.office-selected-card')).toContainText('Modo Vida');
  const leisure=/Jogos|Academia|Refeitório|Jardim|Biblioteca|Cinema|Terraço|Estúdio|Vestiário|Boliche|Quadra poliesportiva|Sala de música|Cafeteria|Cápsulas de descanso|Data center|Clube dos pets|Observatório|Feira da Estação|Praça Central|Parque do Lago|pet park|parque dos pets|mirante|clube|praia|food trucks|corrida|metrô|piscina|quadra/i;
  await expect(row('Nina')).toContainText(leisure,{timeout:50000});
  await expect(row('Caio')).toContainText('Andar principal');
  await publish('working');
  await expect(row('Nina')).toContainText('Andar principal');
  await expect(page.locator('.office-selected-card')).toContainText('Tarefa real');
  await publish('review');
  await expect(page.locator('.office-selected-card')).toContainText(/revis/i);
  await publish('idle');
  await expect(row('Nina')).toContainText(leisure,{timeout:50000});
  await expect(row('Caio')).toContainText('Andar principal');
  await expect(await request.delete(url,{headers:adminHeaders})).toBeOK();
  await expect(status).toContainText('Sem sinal recente');
  await expect(row('Nina')).toContainText('Andar principal');
});

test('City expansion opens a product from a district and keeps simulated staff separate',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const email='jfs102019@hotmail.com',password='local-test-password';
  const login=await request.post(authEmulator.origin+'/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',{data:{email,password,returnSecureToken:true}});
  if(!login.ok())await seedWorkspace(request,true);
  const products=Array.from({length:251},(_,i)=>({id:'offer:'+String(i).padStart(3,'0'),name:'Curso '+i,kind:'course',active:true,sales:2,revenue:59.9,visits:10}));
  await page.route('**/api/**',route=>route.fulfill({json:new URL(route.request().url()).searchParams.get('op')==='city-overview'
    ?{products,period:'2026-12-17',sales:2,traffic:10,campaigns:1}:{}}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Evolução da cidade').click();
  const ledger=page.getByRole('dialog',{name:'Evolução da cidade'});
  await expect(ledger).toContainText('251 produtos e sites ativos');
  await expect(ledger).toContainText('22 locais');
  await ledger.locator('.timeline70 summary').click();
  await expect(ledger.locator('.timeline70 canvas')).toBeVisible();
  await expect(ledger.locator('.timeline70')).toContainText('17/12/2026');
  await ledger.locator('.timeline70 summary').click();
  await page.getByRole('searchbox').fill('Curso 250');
  await ledger.locator('.ledger60-item').click();
  await expect(ledger).toContainText('59,90');
  await page.keyboard.press('Escape');
  await button('Agentes do escritório').click();
  await page.locator('.crew60 summary').first().click();
  await expect(page.locator('.crew60>div')).toHaveCount(8);
  await page.screenshot({path:'test-results/crew60.png'});
  await button('Agentes do escritório').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
    const timer=window.setInterval.bind(window);
    window.setInterval=((fn:TimerHandler,ms:number,...args:unknown[])=>timer(fn,[17000,24000].includes(ms)?1450:ms,...args)) as typeof window.setInterval;
  });
  await button('Tela cheia').click();
  await button('Cidade').click();
  const avenue=page.locator('.city-panorama canvas');
  await expect(avenue).toBeVisible();
  await expect(page.locator('[data-tour-location]')).toHaveText('Distrito comercial',{timeout:42000});
  await page.mouse.move(340,280);
  await button('Pausar passeio').click();
  await page.waitForTimeout(600);
  await avenue.screenshot({path:'test-results/district60.png'});
  const size=await avenue.boundingBox();
  await avenue.click({position:{x:size!.width/2,y:size!.height*.4}});
  await expect(ledger).toContainText('59,90');
  await page.evaluate(()=>document.documentElement.dataset.hubPrivacy='active');
  await expect(ledger).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Hub City stays fixed and opens Office from the tower',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {email,password}=await seedWorkspace(request);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.route('https://api.open-meteo.com/**',route=>route.fulfill({json:{
    current:{precipitation:1,cloud_cover:70,weather_code:61},daily:{sunrise:[1700000000],sunset:[1700040000]}
  }}));
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  await page.evaluate(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true}));
  await page.getByRole('button',{name:'Hub City',exact:true}).click();
  const canvas=page.locator('.hub-city90 canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-weather','rain');
  await expect(page.locator('[data-tour-location]')).toHaveCount(0);
  await page.waitForTimeout(3100);
  await expect(page.getByRole('navigation',{name:'Controles da Hub City'})).toHaveCSS('opacity','0');
  await page.mouse.move(310,200);
  await page.getByRole('button',{name:'Aproximar',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-zoom','1.81');
  await canvas.dblclick({position:{x:310,y:200}});
  await expect(canvas).toHaveAttribute('data-zoom',/^2[.]8[01]$/);
  await page.mouse.move(370,210);
  await page.getByRole('button',{name:'Centralizar cidade'}).click();
  await expect(canvas).toHaveAttribute('data-zoom','1.45');
  await canvas.screenshot({path:'test-results/hub-city10.png'});
  const box=(await canvas.boundingBox())!;
  await canvas.click({position:{x:box.width/2,y:box.height*.48}});
  await expect(page.getByRole('navigation',{name:'Passeio automático'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Tela cheia',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('Hub City runs independently after its authenticated Office tab closes', async ({ page, request, context }) => {
  const {email,password}=await seedWorkspace(request);
  await context.route('**/api/**',route=>route.fulfill({json:{}}));
  await context.route('https://api.open-meteo.com/**',route=>route.abort());
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  const calls:string[]=[];
  const errors:string[]=[];
  context.on('request',req=>{
    if(!req.isNavigationRequest() && req.frame().page()!==page && /firebase|firestore|googleapis|\/api\//.test(req.url()))calls.push(req.url());
  });
  context.on('page',tab=>tab.on('pageerror',e=>errors.push(e.message)));
  const popup=context.waitForEvent('page');
  await page.getByRole('link',{name:'Abrir Hub City em outra guia'}).click();
  const tv=await popup;
  await expect(tv.locator('.hub-city90 canvas')).toBeVisible();
  await expect(tv.locator('a,input,.office-camera-reset')).toHaveCount(0);
  expect(await tv.evaluate(()=>window.opener===null)).toBe(true);
  await page.close();
  await expect(tv.locator('.office-phaser-host canvas')).toBeVisible({timeout:40000});
  await expect(tv.locator('main')).toHaveClass('quiet');
  await expect(tv.getByRole('button',{name:'Torre'})).toHaveCount(0);
  for(const name of ['Trabalho','Office','Passeio','Cidade']){
    await tv.mouse.move(25,25);
    await tv.getByRole('button',{name,exact:true}).click();
    await expect(tv.locator('section canvas')).toBeVisible();
    await expect(tv.locator('a,input,.office-camera-reset')).toHaveCount(0);
  }
  await tv.reload();
  await expect(tv.getByRole('button',{name:'Cidade',exact:true})).toHaveAttribute('aria-pressed','true');
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Hub Central 14 apresenta portfólio e risco com dados do período', async ({page,request})=>{
  const {email,password}=await seedWorkspace(request,true);
  await page.route('**/api/**',route=>route.fulfill({json:{
    sales:[{id:'digital:1',origin:'Digital',at:Date.now()-172800000,cents:2800,product:'Curso de teste',channel:'Sem origem',status:'paid'}],
    assets:[],sites:[],partial:false,invalid:0,duplicates:0,tracking:{backend:'test',dailyLimit:1},readAt:Date.now()
  }}));
  await page.goto('/business?tab=portfolio');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/business?tab=portfolio');
  await expect(page.getByText('Recompra por coorte')).toBeVisible();
  await expect(page.locator('summary').filter({hasText:'Curso de teste'})).toBeVisible();
  await page.goto('/business?tab=riscos');
  await expect(page.getByText(/sem atribuição/)).toBeVisible();
});

test('Office 14 abre individualmente os dez novos ambientes', async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {email,password}=await seedWorkspace(request);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.route('https://api.open-meteo.com/**',route=>route.abort());
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  const select=page.getByRole('combobox',{name:'Selecionar andar'});
  const canvas=page.locator('.office-phaser-host canvas');
  for(const key of ['photo','workshop','foodcourt','aquarium','fair','courts','railway','auditorium','hotel','hospital']){
    await selectHubOption(select,'club-'+key+'-operation-main');
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(650);
    await canvas.screenshot({path:'test-results/office14-'+key+'.png'});
    expect(errors).toEqual([]);
  }
});

test('Hub 15 simula em isolamento e executa Monte Carlo na thread de trabalho',async({page,request})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {email,password}=await seedWorkspace(request,true);
  await page.route('**/api/**',route=>route.fulfill({json:{runs:[],sales:[],assets:[],sites:[],partial:false,invalid:0,duplicates:0,tracking:{backend:'test',dailyLimit:1},readAt:Date.now()}}));
  await page.goto('/business?tab=testes');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/business?tab=testes');
  await page.getByRole('button',{name:'Derrubar integração'}).click();
  await expect(page.getByText(/pausar envios e revisar/)).toBeVisible();
  await page.goto('/business?tab=simulador');
  await page.locator('summary').filter({hasText:'Monte Carlo'}).click({timeout:9000});
  await page.getByRole('button',{name:'Simular estratégias'}).click();
  await expect(page.getByText(/Caixa final entre os percentis/)).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.locator('input:focus').fill('Mostrar despesas acima de R$ 500');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Despesas desde/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Office 15 percorre o catálogo completo com movimento reduzido', async({page,request})=>{
  test.setTimeout(210000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const {email,password}=await seedWorkspace(request);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.route('https://api.open-meteo.com/**',route=>route.abort());
  await page.goto('/workspace/office');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/workspace/office');
  const control=page.getByRole('combobox',{name:'Selecionar andar'});
  const canvas=page.locator('.office-phaser-host canvas');
  await expect(canvas).toBeVisible();
  await control.click();
  const popupId=await control.getAttribute('aria-controls');
  const options=page.locator(`[role="listbox"][id="${popupId}"] [role="option"]`);
  await expect(options.first()).toBeVisible();
  const values=await options.evaluateAll(elements=>elements.map(e=>e.getAttribute('data-option-value')!));
  await page.keyboard.press('Escape');
  // Seven additional venues are exclusive to the standalone TV.
  expect(new Set(values).size).toBeGreaterThanOrEqual(45);
  for(const [index,value] of values.entries()){
    await selectHubOption(control,value);
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(450);
    await canvas.screenshot({path:'test-results/tour15-'+index+'.png'});
    expect(errors).toEqual([]);
  }
});

test('Mídia 2 administra infraestrutura sem abrir players', async ({ page, request }) => {
  const { email, password } = await seedWorkspace(request, true);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }));
  await page.goto('/media');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: /^Entrar$/ }).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/media');
  await expect(page.getByRole('heading', { name: 'Visão geral', level: 1 })).toBeVisible();
  await page.getByRole('link',{name:/VPS e Hetzner/}).click();
  await expect(page.getByRole('heading', { name: 'Mídia' })).toBeVisible();
  const nav=page.getByRole('navigation',{name:'Mídia'});
  await expect(nav.locator('.x19-page')).toContainText('Visão geral');
  await page.screenshot({path:'test-results/media-admin.png'});
  await visit19(page,'Mídia','Infraestrutura');
  await page.getByLabel('Provedor da VPS').fill('Servidor privado');
  await page.getByLabel('Servidor do Storage Box').fill('u123456.your-storagebox.de');
  await page.getByLabel('VPS por mês (R$)').fill('50');
  await page.getByText('Salvar plano').click();
  await expect(page.getByText('Plano salvo neste navegador.')).toBeVisible();
  await visit19(page,'Mídia','Armazenamento');
  await expect(page.getByText(/u123456.your-storagebox.de/)).toBeVisible();
  await visit19(page,'Mídia','Acervo');
  await expect(page.getByText('Enviar pasta')).toBeDisabled();
  await visit19(page,'Mídia','Processamento');
  await page.getByLabel('Título do filme').fill('Meu curta');
  await expect(page.getByText('Buscar filme')).toBeDisabled();
  for(const tab of ['Usuários','Inteligência','Visão geral'])await visit19(page,'Mídia',tab);
  await page.setViewportSize({width:390,height:780});
  await expect.poll(()=>page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path:'test-results/media-admin-mobile.png'});
  for(const url of ['/music','/cinema']){
    await page.goto(url);
    await expect(page).toHaveURL(/\/media$/);
    await expect(page.getByRole('heading',{name:'Visão geral',level:1})).toBeVisible();
    await expect(page.locator('.ma video,.ma audio,.ma iframe')).toHaveCount(0);
    await page.getByRole('link',{name:/VPS e Hetzner/}).click();
    await expect(page.getByRole('heading',{name:'Servidor privado'})).toBeVisible();
    await expect(page.locator('.ma video,.ma audio,.ma a')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('Hub 17 alterna cenários, modelos e medições sem abrir o acervo de consumo',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/api/**',route=>route.fulfill({json:{sales:[],sites:[],assets:[]}}))
 await page.goto('/business?tab=studio')
 await page.getByPlaceholder('seu@email.com').fill(email)
 await page.locator('input[type=password]').fill(password)
 await page.getByRole('button',{name:/^Entrar$/}).click()
 await expect(page.getByPlaceholder('seu@email.com')).toBeHidden()
 await page.goto('/business?tab=studio')
 const studio=page.locator('.li17')
 await expect(studio.getByRole('heading',{name:'Gêmeo digital'})).toBeVisible()
 await studio.getByLabel('Pedidos',{exact:true}).fill('500')
 await studio.getByText('Salvar cenário').click()
 await expect(studio.getByText('Cenário salvo neste navegador.')).toBeVisible()
 await page.screenshot({path:'test-results/studio17.png'})
 await studio.getByRole('button',{name:'Hub Blueprint'}).click()
 await studio.getByLabel('Nome do modelo').fill('Curso experimental')
 await studio.getByText('Salvar modelo').click()
 await page.reload()
 await expect(studio.getByText(/Curso experimental ·/)).toBeVisible()
 await page.setViewportSize({width:390,height:780})
 for(const name of ['DNA empresarial','Radar de perdas','Hub Vault','Pesquisa de mercado','Espaços','Gêmeo digital']){
 await studio.getByRole('button',{name,exact:true}).click()
 await expect(studio.getByRole('heading',{name,exact:true})).toBeVisible()
 await expect.poll(()=>page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(390)
 }
 await studio.getByText('Restaurar cenário').click()
 await expect(studio.getByLabel('Pedidos',{exact:true})).toHaveValue('500')
 expect(errors).toEqual([])
})

test('Cofre abre com confirmação e se adapta ao celular', async ({ page, request }) => {
  const {email,password}=await seedWorkspace(request,true);
  const connections=['vps','hermes','opencode-go','evolution','auxiliary','github','vercel','n8n','telegram'].map(id=>({
    id,label:id,url:'',enabled:false,model:'',instance:'',allowedNumbers:[],autoReply:false,status:'not_configured',
    note:'Aguardando configuração.',credentialConfigured:false,
  }));
  const overview={connections,agents:[],executions:[],policy:{monthlyBudgetCents:2000,dailyBudgetCents:500,perTaskBudgetCents:100,maxConcurrent:1,maxTaskMinutes:15,requireReview:true,paused:false},
    usage:{month:'2026-12',day:'2026-12-02',monthlySpentCents:0,monthlyReservedCents:0,dailySpentCents:0,dailyReservedCents:0},
    server:{encryptionReady:false,allowedHostsConfigured:false,contractVersion:'1'},officeAgents:[],runtime:null,events:[]};
  let failOnce=true
  let preflights=0
  await page.route('**/api/system_handler**', async route=>{
    const url=new URL(route.request().url());
    if(url.searchParams.get('action')==='operations'&&url.searchParams.get('op')==='overview') return route.fulfill({json:overview});
    if(url.searchParams.get('op')==='infrastructure') return route.fulfill({json:{
      rows:['asaas','brapi','r2','resend','d1','hubcrm','youtube'].map(id=>({id,mode:'environment',version:1,present:true,candidate:id!=='d1',lastUse:0,uses:0})),
      history:[],protected:['CRON_SECRET'],publicNames:[],unused:[],config:[],locked:false
    }})
    if(url.searchParams.get('op')==='secret-auth'){
      preflights++
      return route.fulfill({status:503,json:{}})
    }
    if(url.searchParams.get('op')==='secrets'&&failOnce){
      failOnce=false
      return route.fulfill({status:429,json:{}})
    }
    if(url.searchParams.get('op')==='secrets')return (await import('./vaultAuth')).vaultAuth(route)
    return route.fulfill({json:{}});
  });
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
  await page.goto('/operations?tab=secrets');
  const vaultPassword=page.locator('input[name="password"]')
  await vaultPassword.fill('incorrect-local-password')
  await page.getByRole('button',{name:'Abrir cofre'}).click()
  await expect(page.getByText(/Firebase recusou a senha/)).toBeVisible()
  expect(failOnce).toBe(true)
  await vaultPassword.fill(password)
  await vaultPassword.press('Enter')
  await expect(page.getByText(/Limite atingido/)).toBeVisible()
  await vaultPassword.fill(password);
  await page.getByRole('button',{name:'Abrir cofre'}).click();
  const create=page.getByRole('button',{name:'Nova credencial'}).first()
  await expect(create).toBeVisible();
  expect(preflights).toBe(0)
  await page.screenshot({path:'test-results/secrets18.png'})
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Migração e infraestrutura'}).click();
  await page.locator('.hs-infra summary').filter({hasText:'Asaas'}).click()
  await expect(page.getByRole('button',{name:'Testar acesso'})).toBeVisible()
  await page.getByRole('button',{name:'Trocar chave'}).click()
  await expect(page.getByLabel('Nova chave')).toHaveAttribute('type','password')
  await page.keyboard.press('Escape')
  await page.screenshot({path:'test-results/migration181.png'})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByRole('button',{name:'Credenciais',exact:true}).click()
  await create.click()
  await expect(page.locator('.ops-content')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
});

test('Experience 19 navigation and shortcuts adapt to narrow windows',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true)
 await page.route('**/api/**',route=>route.fulfill({json:{}}))
 await page.goto('/media')
 await page.getByPlaceholder('seu@email.com').fill(email)
 await page.locator('input[type=password]').fill(password)
 await page.getByRole('button',{name:/^Entrar$/}).click()
 await expect(page.getByPlaceholder('seu@email.com')).toBeHidden()
 for(const [url,name,destination] of [['/ecommerce','E Commerce','Catálogo'],['/media','Mídia','Armazenamento'],['/personal-finance','Patrimônio','Carteira'],['/finance','Financeiro','DRE Gerencial']]){
  await page.goto(url)
  const nav=page.getByRole('navigation',{name,exact:true})
  await expect(nav).toBeVisible()
  for(const width of [1366,820,390]){
   await page.setViewportSize({width,height:820})
   expect(await nav.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
  }
  await visit19(page,name,destination)
  await nav.getByRole('button',{name:'Favoritos e recentes'}).click()
  await nav.getByRole('button',{name:'Fixar '+destination,exact:true}).click()
  await page.keyboard.press('Escape')
  await expect(nav.getByRole('dialog')).toHaveCount(0)
  await page.screenshot({path:'test-results/experience19-'+url.slice(1)+'.png'})
 }
})

test('Hub 22 navega sem busca, captura no lugar e preserva o conteúdo', async ({page, request})=>{
 const {email,password}=await seedWorkspace(request);
 await page.route('**/api/**',route=>route.fulfill({json:{}}));
 await page.goto('/');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await expect(page.getByPlaceholder('seu@email.com')).toBeHidden();
 const open=page.getByRole('button',{name:'Explorar',exact:true});
 const panel=page.locator('dialog.hub-explore');
 const fits=async()=>{for(const el of [page.locator('[data-workspace-navigation]'),page.locator('[data-hub-scroll-area]'),page.locator('[data-hub-dock-bar]'),panel].filter(Boolean)){
 if(await el.count())expect(await el.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
 }};
 for(const width of [390,820,1366]){
 await page.setViewportSize({width,height:844});
 await open.click();
 await expect(panel.getByRole('button',{name:'Negócios'})).toHaveCount(0);
 await panel.getByRole('button',{name:'Meu Espaço'}).click();
 await expect(panel.getByRole('link')).toHaveCount(6);
 await fits();
 await page.keyboard.press('Escape');
 await expect(panel).toHaveCount(0);
 }
 const start=page.url();
 await page.getByRole('button',{name:'Captura rápida'}).click();
 const form=page.getByRole('dialog',{name:'Captura rápida'});
 await form.getByLabel('Título').fill('Nota capturada 22');
 await form.getByLabel('Conteúdo').fill('Referência de teste');
 await form.getByRole('button',{name:'Salvar no Meu Espaço'}).click();
 await form.getByRole('button',{name:'Continuar aqui'}).click();
 await expect(page).toHaveURL(start);
 await open.click();
 await panel.getByRole('button',{name:'Meu Espaço'}).click();
 await panel.getByRole('link',{name:'Notas',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Título',exact:true})).toHaveValue('Nota capturada 22');
 await page.reload();
 await expect(page.getByRole('textbox',{name:'Título',exact:true})).toHaveValue('Nota capturada 22');
 const nav=page.getByRole('navigation',{name:'Meu Espaço',exact:true});
 for(const width of [390,820,1366]){
 await page.setViewportSize({width,height:844});
 for(const name of ['Meu espaço','Tarefas','Metas','Favoritos','Notas','Biblioteca']){
 const link=nav.getByRole('link',{name,exact:true});
 await link.click();
 await expect(link).toHaveAttribute('aria-current','page');
 if(name==='Biblioteca')await expect(page.getByRole('button',{name:'Adicionar livro'})).toBeVisible();
 await fits();
 if(width!==820&&['Meu espaço','Biblioteca'].includes(name))await page.screenshot({path:'test-results/space22-'+width+'-'+name+'.png'});
 }
 }
});

test('Hub 24 mantém os destinos visíveis em celular, tablet e desktop',async({page,request})=>{
  test.setTimeout(180000);
  const {email,password}=await seedWorkspace(request,true);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  const area=page.locator('[data-hub-scroll-area]');
  await expect(area).toBeVisible();
  for(const [path,title] of Object.entries({
    settings:'Configurações',notifications:'Central de notificações',monitoring:'Disponibilidade dos sites',
    analytics:'Resultados',projects:'Projetos',calendar:'Agenda',products:'Produtos',
    'hub-ads':'Criativos',media:'Visão geral','media/vps':'Plano de ativação',wiki:'Conhecimento'
  })){
    await page.goto('/'+path);
    await expect(area.getByRole('heading',{name:new RegExp(title,'i')}).first()).toBeVisible();
    for(const width of [390,820,1366]){
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await expect.soft.poll(()=>area.evaluate(n=>n.scrollWidth-n.clientWidth),{message:path+' · '+width,timeout:2000}).toBeLessThanOrEqual(1);
      if(width===390)await page.screenshot({path:'test-results/24-'+path+'.png'});
    }
  }
  expect(errors).toEqual([]);
});

test('Hub 24 alterna enquadramento e visão geral do Office em retrato',async({page,request})=>{
  const {email,password}=await seedWorkspace(request);
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  await expect(page.locator('[data-hub-scroll-area]')).toBeVisible();
  await page.goto('/workspace/office');
  const canvas=page.locator('.office-phaser-host canvas').first();
  await expect(canvas).toBeVisible();
  const height=()=>canvas.evaluate(n=>n.getBoundingClientRect().height);
  await expect.poll(height).toBeGreaterThan(320);
  await page.screenshot({path:'test-results/24-office.png'});
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  await expect.poll(height).toBeLessThan(300);
  await page.getByRole('button',{name:'Aproximar',exact:true}).click();
  await expect.poll(height).toBeGreaterThan(320);
});

test('Hub 26 mantém contexto entre telas e permite voltar à empresa',async({page,request})=>{
  const {email,password}=await seedWorkspace(request,true);
  await page.route('**/api/**',route=>route.fulfill({json:{}}));
  await page.goto('/');
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button',{name:/^Entrar$/}).click();
  const context=page.getByRole('button',{name:'Contexto e detalhes'});
  await context.click();
  await selectHubOption(page.getByRole('combobox',{name:'Escolher registro'}),'sample-product');
  await page.getByText('Usar produto nas demais telas').click();
  for (const path of ['/funnels','/analytics']) {
    await page.goto(path);
    await expect(context).toContainText('Produto de teste');
  }
  await page.getByRole('button',{name:'Voltar à empresa inteira'}).click();
  await expect(context).toContainText('Empresa');
});

test('Hub 26 demonstração usa apenas dados fictícios e funciona sem rede',async({page})=>{
  const remote:string[]=[];
  page.on('request',r=>{if(!r.isNavigationRequest())remote.push(r.url())});
  await page.goto('/demonstracao/index.html');
  await expect(page.getByText('Demonstração · dados fictícios')).toBeVisible();
  await page.context().setOffline(true);
  await page.getByText('Funis',{exact:true}).click();
  await expect(page.locator('main.b')).toBeVisible();
  await page.getByText('E Commerce',{exact:true}).click();
  await expect(page.locator('main.c')).toBeVisible();
  expect(remote).toEqual([]);
});

test('Hub 28 alterna Audiência, E-mail e jornadas em celular',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true);
 await page.route('**/api/**',route=>route.fulfill({json:{}}));
 await page.route('**/api/system_handler?action=mail28',async route=>{
 const body=route.request().postDataJSON()
 await route.fulfill({json:{items:body.op==='brands'?[{id:'marca1234',name:'Teste',sender:'test@example.org',color:'#ffbb00',domain:'example.org'}]:[]}})
 })
 await page.goto('/audience')
 await page.getByPlaceholder('seu@email.com').fill(email)
 await page.locator('input[type=password]').fill(password)
 await page.getByRole('button',{name:/^Entrar$/}).click()
 await expect(page.locator('[data-hub-scroll-area]')).toBeVisible()
 await page.goto('/audience')
 await page.setViewportSize({width:390,height:844})
 const area=page.locator('.mail28')
 await area.getByRole('button',{name:'Contatos',exact:true}).click()
 await area.getByText('Adicionar contato').click()
 await expect(area.locator('input[name=email]')).toBeVisible()
 await area.getByRole('link',{name:'E-mail'}).click()
 for(const tab of ['Campanhas','Editor','Jornadas','Desempenho']){
 await area.getByRole('button',{name:tab,exact:true}).first().click()
 await expect(area.locator('section,article,h2,h3').first()).toBeVisible()
 await expect.poll(()=>area.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
 }
})

test('Hub 28 link privado só revoga após clique e oculta token da URL',async({page})=>{
 const actions:string[]=[]
 await page.route('**/api/system_handler?action=preferences28',r=>{
 const {op}=r.request().postDataJSON()
 actions.push(op)
 return r.fulfill({json:{brand:'Exemplo',done:op==='unsubscribe'}})
 })
 await page.goto('/preferencias/index.html#'+'a'.repeat(64))
 const cancel=page.getByRole('button',{name:'Cancelar inscrição'})
 await expect(cancel).toBeVisible()
 expect(page.url()).not.toContain('#')
 expect(actions).toEqual(['preview'])
 await cancel.click()
 await expect(page.getByRole('status')).toContainText('cancelada')
 expect(actions).toEqual(['preview','unsubscribe'])
})

test('Hub 30 mantém marca entre áreas e exibe estratégia em celular',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true)
 await page.route('**/api/**',r=>r.fulfill({json:{}}))
 await page.route('**/api/system_handler?action=mail28',r=>r.fulfill({json:{items:[{name:'Marca piloto',id:'demo-pilot',productIds:['sample-product'],niche:'Cursos'}]}}))
 await page.goto('/')
 await page.getByPlaceholder('seu@email.com').fill(email)
 await page.locator('input[type=password]').fill(password)
 await page.getByRole('button',{name:/^Entrar$/}).click()
 const context=page.getByRole('button',{name:'Contexto e detalhes'})
 await context.click()
 await selectHubOption(page.getByRole('combobox',{name:'Marca de trabalho'}),'demo-pilot')
 await page.getByRole('button',{name:/Gerenciar marca/}).click()
 await page.getByRole('button',{name:'DNA',exact:true}).click()
 await expect(page.getByLabel('Público e necessidades')).toBeVisible()
 await page.getByRole('button',{name:'Editar marca',exact:true}).click()
 await expect(page.getByLabel('Nome',{exact:true}).first()).toHaveValue('Marca piloto')
 await page.getByRole('button',{name:'Produtos e meta'}).click()
 await expect(page.getByText('Salvar vínculos e meta')).toBeVisible()
 await page.getByRole('button',{name:'Arquivar',exact:true}).click()
 await expect(page.getByText('Confirmar arquivamento')).toBeVisible()
 await page.getByRole('button',{name:'Arquivadas',exact:true}).click()
 await page.getByRole('button',{name:'Excluir…',exact:true}).click()
 await expect(page.getByText('Excluir definitivamente')).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(context).toContainText('Marca piloto')
 await page.setViewportSize({width:390,height:844})
 await page.goto('/studio30')
 await expect(context).toContainText('Marca piloto')
 for(const title of ['Observatório','Calendário editorial','Memória empresarial']){
 await page.getByRole('button',{name:title,exact:true}).first().click()
 expect(await page.locator('[data-hub-scroll-area]').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
 }
 await page.getByRole('button',{name:'Voltar à empresa inteira'}).click()
 await expect(context).toContainText('Empresa')
})

test('Hub 38 sincroniza DNA ao reconectar após fechar o painel',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true)
 await page.route('**/api/**',r=>r.fulfill({json:{}}))
 let received=0
 await page.route('**/api/system_handler?action=mail28',r=>{
 const body=r.request().postDataJSON()
 if(body.op==='dna31'){
  if(body.dna.audience==='Público de teste'&&body.queueUid&&body.queueOrg&&body.queueId)received++
  return r.fulfill({json:{ok:true}})
 }
 return r.fulfill({json:{items:[{name:'Marca piloto',id:'demo-pilot',updatedAt:12,productIds:['sample-product'],niche:'Cursos'}]}})
 })
 await page.goto('/')
 await page.getByPlaceholder('seu@email.com').fill(email)
 await page.locator('input[type=password]').fill(password)
 await page.getByRole('button',{name:/^Entrar$/}).click()
 const context=page.getByRole('button',{name:'Contexto e detalhes'})
 await context.click()
 await selectHubOption(page.getByRole('combobox',{name:'Marca de trabalho'}),'demo-pilot')
 await page.getByRole('button',{name:/Gerenciar marca/}).click()
 await page.getByRole('button',{name:'DNA',exact:true}).click()
 await page.getByLabel('Público e necessidades').fill('Público de teste')
 await page.context().setOffline(true)
 await page.getByRole('button',{name:'Salvar DNA'}).click()
 await expect(page.getByText('DNA salvo na fila local.')).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(page.getByText(/Sem conexão · 1 pendente/)).toBeVisible()
 expect(received).toBe(0)
 await page.context().setOffline(false)
 await expect.poll(()=>received).toBe(1)
 await expect(page.getByText(/Sincronização · 1 pendente/)).toHaveCount(0)
})

test('Hub 48 abre o registro de operação em tela estreita',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true);
 await page.route('**/api/**',r=>r.fulfill({json:{}}));
 await page.route('**/api/system_handler?action=mail28',r=>{
 const b=r.request().postDataJSON();
 if(b.op==='passport')return r.fulfill({json:{gross:0,paid:0,events:[],creativeCount:0,campaignCount:0}});
 if(b.op==='operations48')return r.fulfill({json:b.entry?{saved:{...b.entry,version:1}}:{rows:[],more:false}});
 return r.fulfill({json:{items:[]}});
 });
 await page.goto('/');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await page.getByRole('button',{name:'Contexto e detalhes'}).click();
 await selectHubOption(page.getByRole('combobox',{name:'Escolher registro'}),'sample-product');
 await page.getByText('Passaporte do produto',{exact:true}).click({timeout:10000});
 await page.getByText('Operação do produto',{exact:true}).click({timeout:10000});
 await page.setViewportSize({width:390,height:844});
 await selectHubOption(page.getByRole('combobox',{name:'Área da operação'}),'infra');
 await page.getByLabel('Fornecedor',{exact:true}).fill('Teste');
 await page.getByLabel('Recurso',{exact:true}).fill('site.test');
 await page.getByLabel('Custo mensal (R$)').fill('10,50');
 await page.getByLabel('Renovação',{exact:true}).fill('2029-01-02');
 await page.getByText('Revisei os dados e critérios').click();
 await page.getByRole('button',{name:'Salvar registro'}).click();
 await expect(page.getByText('Registro salvo.')).toBeVisible();
 await expect(page.getByText(/Orçamento mensal/)).toContainText('10,50');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Hub Fiscal 78 • proprietário simula exemplo da Receita no celular',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true);
 await page.route('**/api/**',r=>r.fulfill({json:{}}));
 await page.route('**/api/system_handler?action=books58',r=>r.fulfill({json:{closed:false,agentId:'',checks:[],files:[],history:[],entries:[],duties:[],version:0,regime:''}}));
 await page.goto('/finance');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await page.setViewportSize({width:390,height:844});
 await visit19(page,'Financeiro','Hub Fiscal');
 await expect(page.getByLabel('CNPJ',{exact:true})).toHaveCount(0);
 await page.getByLabel('Competência',{exact:true}).fill('2026-07');

 await page.getByRole('button',{name:'Inteligência fiscal'}).click();
 await selectHubOption(page.getByRole('combobox',{name:'Área fiscal'}),'engine');
 await page.getByLabel(/RBT12 de meses/).fill('220000');
 await page.getByLabel(/Receita mensal do anexo/).fill('25000');
 await expect(page.getByText(/estimativa bruta/)).toContainText('1.150,00');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Hub Fiscal 78 • proprietário simula DAS do MEI no celular',async({page,request})=>{
 const {email,password,uid}=await seedWorkspace(request,true);
 for (const kind of ['income','transfer']) {
   await expect(await request.patch(`${emulatorPaths}/personalFinance/${uid}/entries/${kind}`,{
     headers:adminHeaders,data:{fields:{kind:stringValue(kind),status:stringValue('paid'),date:stringValue('2026-07-03'),amountCents:{integerValue:'12345'}}}
   })).toBeOK();
 }
 await page.route('**/api/**',r=>r.fulfill({json:{}}));
 await page.route('**/api/system_handler?action=books58',r=>r.fulfill({json:{closed:false,agentId:'',checks:[],files:[],history:[],entries:[],duties:[],version:0,regime:'MEI',fiscal:[{area:'profile',version:1,values:['Empresa de teste','SP','São Paulo','8219999','Revisar','Revisar','2026-01-01','Caixa']}]}}));
 await page.goto('/finance');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await page.setViewportSize({width:390,height:844});
 await visit19(page,'Financeiro','Hub Fiscal');
 await expect(page.getByLabel('CNPJ',{exact:true})).toHaveCount(0);
 await page.getByLabel('Competência',{exact:true}).fill('2026-07');

 await page.getByRole('button',{name:/Ver Financeiro Pessoal/}).click();
 await expect(page.getByText(/Entradas recebidas ·/)).toContainText('123,45');
 await page.getByRole('button',{name:/Ocultar Financeiro Pessoal/}).click();
 await expect(page.getByText(/Entradas recebidas ·/)).toHaveCount(0);
 await selectHubOption(page.getByRole('combobox',{name:'Incidência'}),'ISS');
 await expect(page.getByText(/DAS mensal estimado/)).toContainText('86,05');
 await page.getByText(/Escolher atividades ·/).click();
 await page.getByRole('checkbox',{name:/COMERCIANTE DE ARTIGOS DO VESTUÁRIO/}).check();
 await expect(page.getByText(/Mercadorias · confira/)).toBeVisible();
 await page.getByRole('button',{name:'Sites e software'}).click();
 await page.getByRole('checkbox',{name:/SaaS ou micro/}).check();
 await expect(page.getByText(/Há atividade sem enquadramento/)).toBeVisible();
 await expect(page.getByText(/DAS mensal estimado/)).toContainText('86,05');
 await page.getByLabel('Ocupações e atividades adicionais').fill('Digitação');
 for(const label of ['Serviços com nota','Serviços sem nota','Revenda com nota','Revenda sem nota','Indústria com nota','Indústria sem nota']){
   await page.getByLabel(label+' (R$)',{exact:true}).fill(label==='Serviços com nota'?'1300':'0');
 }
 await expect(page.getByText(/Receita bruta ·/)).toContainText('1.300,00');
 await page.getByRole('button',{name:'Revisar antes de salvar'}).click();
 await expect(page.getByRole('region',{name:'Conferência mensal'})).toContainText('2 atividades em planejamento');
 await page.getByLabel('Serviços com nota (R$)',{exact:true}).fill('1301');
 await expect(page.getByRole('button',{name:'Confirmar e salvar relatório'})).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Hub Fiscal 148 • abre Hub Central e confere prévia sem transmitir',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true);
 const company='04252011000110';
 await page.route('**/api/**',r=>r.fulfill({json:{}}));
 const calls:string[]=[];
 await page.route('**/api/system_handler?action=books58',r=>{
   const {op}=r.request().postDataJSON();
   calls.push(op);
   const json:Record<string,unknown>={
     company148:{revision:0,timeline:[],cnpj:company},
     read:{closed:false,agentId:'',checks:[],files:[],history:[],entries:[],duties:[],version:0,regime:''},
     lookup108:['Loja exemplo','SP','São Paulo','4781400','Conferir','Conferir','2026-01-01','A revisar'],
     dossier108:[],
     annual108:{gross:15000,blockers:['2026-10'],versions:[],declaration:{declaracao:{valorReceitaComercio:150,valorReceitaServico:0,indicadorEmpregado:false}}}
   };
   return r.fulfill({json:json[op]||{}});
 });
 await page.goto('/finance');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await page.setViewportSize({width:390,height:844});
 await visit19(page,'Financeiro','Hub Fiscal');
 await expect(page.getByLabel('CNPJ',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Recarregar competência'})).toBeVisible();
 expect(calls).not.toContain('lookup108');
 await page.getByRole('button',{name:'Prontidão e declarações'}).click();
 await page.getByText(/Declarações e recibos ·/).click();
 await page.getByRole('button',{name:'Preparar DASN-SIMEI'}).click();
 await expect(page.getByText(/Revisar meses ausentes/)).toContainText('2026-10');
 await expect(page.getByRole('button',{name:/Aprovar prévia/})).toBeDisabled();
 expect(calls).not.toContain('record108');
 await page.getByRole('button',{name:'Empresa e tributação',exact:true}).last().click();
 await page.getByRole('button',{name:'Preencher pela BrasilAPI'}).click();
 await expect(page.getByLabel('Razão social')).toHaveValue('Loja exemplo');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Hub Fiscal 188 • busca global abre calendário no celular',async({page,request})=>{
 const {email,password}=await seedWorkspace(request,true);
 await page.route('**/api/**',r=>r.fulfill({json:{}}));
 await page.route('**/api/system_handler?action=books58',r=>{
 const {op}=r.request().postDataJSON();
 return r.fulfill({json:op==='year188'?{revision:1,rows:[{key:'2026-05'}]}:op==='company148'?{revision:1,timeline:[],cnpj:'04252011000110'}:{closed:false,agentId:'',checks:[],files:[],history:[],entries:[],duties:[],version:0,regime:'MEI'}});
 });
 await page.goto('/finance');
 await page.getByPlaceholder('seu@email.com').fill(email);
 await page.locator('input[type=password]').fill(password);
 await page.getByRole('button',{name:/^Entrar$/}).click();
 await page.setViewportSize({width:390,height:844});
 await visit19(page,'Financeiro','Hub Fiscal');
 await page.keyboard.press('Control+k');
 const field=page.locator('input[aria-controls="hub-command-results"]');
 await page.evaluate(()=>{document.documentElement.dataset.hubPrivacy='active'});
 await field.fill('historico anual fiscal');
 await expect(page.locator('#hub-command-results')).toContainText('Histórico anual');
 await expect(page.locator('#hub-command-results')).not.toContainText('Nesta tela');
 await page.evaluate(()=>{delete document.documentElement.dataset.hubPrivacy});
 await field.fill('historico anual fiscal');
 await field.press('Enter');
 await expect(page.getByText('Sem livro',{exact:false}).first()).toBeVisible();
 await page.locator('a[href*="month=2026-05"]').click();
 await expect(page.getByText(/Movimento do mês. Inclua/)).toBeVisible();
});

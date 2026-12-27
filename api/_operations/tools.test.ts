import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const memory = vi.hoisted(() => ({ rows: new Map<string, Record<string, unknown>>(), writes: 0 }));
vi.mock('../_utils/firebase.js', () => ({ db: {
  doc: (path: string) => ({ path }),
  runTransaction: async (run: (transaction: unknown) => Promise<unknown>) => {
    const staged: Array<() => void> = [];
    const result = await run({
      get: async ({ path }: { path: string }) => ({ exists: memory.rows.has(path), data: () => memory.rows.get(path) }),
      create: ({ path }: { path: string }, data: Record<string, unknown>) => staged.push(() => {
        if (memory.rows.has(path)) throw new Error('already exists');
        memory.rows.set(path, data); memory.writes++;
      }),
      update: ({ path }: { path: string }, data: Record<string, unknown>) => staged.push(() => {
        memory.rows.set(path, { ...memory.rows.get(path), ...data }); memory.writes++;
      }),
    });
    for (const commit of staged) commit();
    return result;
  },
} }));

import { executeOperationTool, OperationToolError, toolDescriptors, type OperationToolContext } from './tools';
import { prepareToolMutation } from './toolingDrafts';

const now = 1_800_000_000_000;
const org = 'org-test';
const root = `organizations/${org}`;
const leaseToken = 'a-unique-worker-lease-token';
const leaseHash = createHash('sha256').update(leaseToken).digest('hex');
const currentPath = `${root}/operationExecutions/current`;
const agentPath = `${root}/operationAgents/davinci`;
const configPath = `${root}/operations/config`;
const tools = toolDescriptors.map(tool => tool.name);
const context = (extra: Partial<OperationToolContext> = {}): OperationToolContext => ({
  orgId: org, executionId: 'current', agentId: 'davinci', leaseToken,
  toolName: 'product.create_draft', idempotencyKey: 'step-1', args: { name: 'Produto de teste', priceCents: 12990 }, ...extra,
});
const records = (collection: string) => [...memory.rows.entries()].filter(([path]) => path.startsWith(`${root}/${collection}/`));

beforeEach(() => {
  memory.rows.clear(); memory.writes = 0;
  vi.spyOn(Date, 'now').mockReturnValue(now);
  memory.rows.set(currentPath, { agentId: 'davinci', status: 'running', leaseTokenHash: leaseHash,
    leaseExpiresAtMs: now + 60_000, attempt: 1, artifactLinks: [], createdByUid: 'human-owner' });
  memory.rows.set(agentPath, { enabled: true, tools, pilot: { level: 4, start: '00:00', end: '00:00', reviewTools: [], taskLimitCents: 100 } });
  memory.rows.set(configPath, { policy: { paused: false } });
});
afterEach(() => vi.restoreAllMocks());

describe('operation domain tools', () => {
  it('bloqueia ferramentas em avaliações isoladas',async()=>{
    memory.rows.set(currentPath,{...memory.rows.get(currentPath),requestKey:'lab15:abc'});
    await expect(executeOperationTool(context())).rejects.toMatchObject({code:'TOOL_NOT_ALLOWED'});
    expect(memory.writes).toBe(0);
  });
  it('creates an inactive internal product with the amount converted once and records its result', async () => {
    const result = await executeOperationTool(context());
    expect(result).toMatchObject({ replayed: false, artifact: { kind: 'product', label: 'Produto de teste' } });
    const product = records('offers')[0][1];
    expect(product).toMatchObject({ name: 'Produto de teste', price: 129.9, type: 'SINGLE',
      active: false, displayContext: 'INTERNAL', orgId: org, createdBy: 'human-owner', operationExecutionId: 'current' });
    expect(memory.rows.get(currentPath)?.artifactLinks).toEqual([{ label: 'Produto de teste', url: result.artifact!.url }]);
    expect(records('operationToolCalls')).toHaveLength(1);
  });

  it('replays the same step after retry without creating another draft, and rejects changed content', async () => {
    const first = await executeOperationTool(context());
    memory.rows.set(currentPath, { ...memory.rows.get(currentPath), attempt: 2 });
    const second = await executeOperationTool(context());
    expect(second).toEqual({ ...first, replayed: true });
    expect(records('offers')).toHaveLength(1);
    await expect(executeOperationTool(context({ args: { name: 'Changed', priceCents: 12990 } }))).rejects.toMatchObject({ code: 'IDEMPOTENCY_CONFLICT' });
    expect(records('offers')[0][1].name).toBe('Produto de teste');
  });

  it.each([
    { patch: { status: 'cancelled' } },
    { patch: { status: 'completed' } },
    { patch: { leaseExpiresAtMs: now } },
    { patch: { leaseTokenHash: '0'.repeat(64) } },
    { patch: { agentId: 'different-agent' } },
  ])('fences a stale, cancelled or reassigned lease before any write: %j', async ({ patch }) => {
    memory.rows.set(currentPath, { ...memory.rows.get(currentPath), ...patch });
    await expect(executeOperationTool(context())).rejects.toMatchObject({ code: 'STALE_EXECUTION_LEASE' });
    expect(memory.writes).toBe(0);
  });

  it.each([0, 1, 2])('blocks writes at level %i without prior approval', async level => {
    memory.rows.set(agentPath, { enabled: true, tools, pilot: { level, start: '00:00', end: '00:00', reviewTools: [], taskLimitCents: 100 } });
    await expect(executeOperationTool(context())).rejects.toMatchObject({ code: 'PILOT_RESTRICTED' });
    expect(memory.writes).toBe(0);
  });

  it('does not restore previous leases after emergency stop', async () => {
    memory.rows.set(configPath, { policy: { paused: false }, stoppedAtMs: now - 100 });
    memory.rows.set(currentPath, { ...memory.rows.get(currentPath), startedAtMs: now - 200 });
    await expect(executeOperationTool(context())).rejects.toMatchObject({ code: 'OPERATIONS_PAUSED' });
    expect(memory.writes).toBe(0);
  });

  it('honors tool revocation and pause even for an otherwise idempotent replay', async () => {
    await executeOperationTool(context());
    const writes = memory.writes;
    memory.rows.set(agentPath, { enabled: true, tools: [] });
    await expect(executeOperationTool(context())).rejects.toMatchObject({ code: 'TOOL_NOT_ALLOWED' });
    memory.rows.set(agentPath, { enabled: true, tools, pilot: { level: 4, start: '00:00', end: '00:00', reviewTools: [], taskLimitCents: 100 } });
    memory.rows.set(configPath, { policy: { paused: true } });
    await expect(executeOperationTool(context())).rejects.toMatchObject({ code: 'OPERATIONS_PAUSED' });
    expect(memory.writes).toBe(writes);
  });

  it('rejects arbitrary writes, publication flags, raw HTML, unsafe links and local code execution', async () => {
    for (const invocation of [
      context({ args: { name: 'Product', active: true } }),
      context({ toolName: 'finance.transfer', args: { amount: 10 } }),
      context({ toolName: 'page.create_draft', args: { title: 'Page', sections: [{ type: 'custom_html', title: 'Unsafe', bodyText: '<script>1</script>' }] } }),
      context({ toolName: 'page.create_draft', args: { title: 'Page', sections: [{ type: 'hero_vsl', title: 'Unsafe link', buttonLink: 'javascript:alert(1)' }] } }),
      context({ toolName: 'coding.workspace', args: {} }),
    ]) await expect(executeOperationTool(invocation)).rejects.toBeInstanceOf(OperationToolError);
    expect(memory.writes).toBe(0);
  });

  it('validates linked products and ICPs in the same organization before creating anything', async () => {
    memory.rows.set('organizations/other/offers/foreign-product', { name: 'Foreign' });
    await expect(executeOperationTool(context({ toolName: 'icp.create_draft', args: { name: 'ICP', linkedOfferIds: ['foreign-product'] } })))
      .rejects.toMatchObject({ code: 'LINKED_RECORD_NOT_FOUND' });
    expect(records('icps')).toHaveLength(0);
    memory.rows.set(`${root}/offers/own-product`, { name: 'Own' });
    const result = await executeOperationTool(context({ toolName: 'icp.create_draft', args: { name: 'ICP', linkedOfferIds: ['own-product'] } }));
    expect(memory.rows.get(`${root}/icps/${result.artifact!.id}`)).toMatchObject({ linkedOfferIds: ['own-product'], active: false, targetType: 'B2C' });
  });

  it('builds a page and funnel in the actual editor formats with automatic product and ICP relations', () => {
    const meta = { id: 'artifact', orgId: org, executionId: 'current', agentId: 'davinci', createdBy: 'human-owner', now };
    const page = prepareToolMutation('page.create_draft', { title: 'Page', productId: 'offer', icpId: 'profile', sections: [
      { type: 'hero_vsl', title: 'Start', headline: 'A real draft', bodyText: 'Draft text' },
      { type: 'pricing_box', title: 'Price', pricing: { offerPriceCents: 9990, checkoutUrl: 'https://example.com/checkout' } },
    ] }, meta);
    expect(page.collection).toBe('funnels');
    expect(page.data).toMatchObject({ category: 'sales_page', status: 'building', orgId: org,
      pageQuizData: { mode: 'sales_page', targetOfferId: 'offer', sections: [
        { type: 'hero_vsl', headline: 'A real draft' }, { type: 'pricing_box', pricingData: { offerPrice: 99.9 } },
      ] } });
    expect(page.data.nodes).toEqual(expect.arrayContaining([expect.objectContaining({ offerId: 'offer' }), expect.objectContaining({ icpId: 'profile' })]));
    const funnel = prepareToolMutation('funnel.create_draft', { title: 'Funnel', productId: 'offer', steps: [{ label: 'Blog', kind: 'traffic', channel: 'blog' }] }, meta);
    expect(funnel.data).toMatchObject({ category: 'custom', status: 'building' });
    expect(funnel.data.nodes).toEqual(expect.arrayContaining([expect.objectContaining({ offerId: 'offer' }), expect.objectContaining({ subType: 'google_seo' })]));
    expect(funnel.data.createdAt).toHaveProperty('toMillis');
  });

  it('records notes and ideas without activating or publishing anything', async () => {
    const idea = await executeOperationTool(context({ toolName: 'idea.create', args: { title: 'Idea', body: 'Useful context' } }));
    expect(memory.rows.get(`${root}/ideas/${idea.artifact!.id}`)).toMatchObject({ title: 'Idea', body: 'Useful context', status: 'inbox', relations: [], canvasIds: [] });
    const note = await executeOperationTool(context({ toolName: 'execution.add_note', idempotencyKey: 'note-1', args: { text: 'Step finished' } }));
    expect(note).toMatchObject({ text: 'Step finished', replayed: false });
    expect(memory.rows.get(`${root}/operationEvents/${note.noteId}`)).toMatchObject({ type: 'execution_note', detail: 'Step finished' });
    expect(memory.rows.get(currentPath)?.status).toBe('running');
  });
});

describe('agent delegation tools', () => {
  beforeEach(() => memory.rows.set(`${root}/operationAgents/writer`, { enabled: true, tools: ['idea.create'] }));
  const delegate = (extra: Partial<OperationToolContext> = {}) => context({ toolName: 'agent.delegate', args: {
    agentId: 'writer', title: 'Write a draft', instructions: 'Prepare a draft for review.', kind: 'content',
  }, ...extra });

  it('creates an idempotent child without inheriting the parent chat, lease or permissions', async () => {
    memory.rows.set(currentPath, { ...memory.rows.get(currentPath), chatId: 'parent-chat', messageId: 'parent-message' });
    const first = await executeOperationTool(delegate());
    const child = memory.rows.get(`${root}/operationExecutions/${first.artifact!.id}`)!;
    expect(child).toMatchObject({ agentId: 'writer', parentExecutionId: 'current', status: 'awaiting_connection', source: 'hub', attempt: 0, reservedCents: 0, createdByUid: 'human-owner' });
    expect(child).not.toHaveProperty('chatId');
    expect(child).not.toHaveProperty('leaseTokenHash');
    expect(child).not.toHaveProperty('tools');
    expect(memory.rows.get(currentPath)?.delegationCount).toBe(1);
    expect(await executeOperationTool(delegate())).toEqual({ ...first, replayed: true });
    expect(memory.rows.get(currentPath)?.delegationCount).toBe(1);
  });

  it('rejects disabled/foreign destinations and bounds the entire delegation tree', async () => {
    memory.rows.set(`${root}/operationAgents/writer`, { enabled: false, tools: [] });
    await expect(executeOperationTool(delegate())).rejects.toMatchObject({ code: 'DESTINATION_AGENT_UNAVAILABLE' });
    memory.rows.set(`${root}/operationAgents/writer`, { enabled: true, tools: [] });
    memory.rows.set(`${root}/operationExecutions/ancestor`, { delegationCount: 20 });
    memory.rows.set(currentPath, { ...memory.rows.get(currentPath), parentExecutionId: 'ancestor' });
    await expect(executeOperationTool(delegate())).rejects.toMatchObject({ code: 'DELEGATION_COUNT_LIMIT' });
    memory.rows.set(`${root}/operationExecutions/ancestor`, { parentExecutionId: 'grandparent' });
    memory.rows.set(`${root}/operationExecutions/grandparent`, { parentExecutionId: 'great-grandparent' });
    memory.rows.set(`${root}/operationExecutions/great-grandparent`, {});
    await expect(executeOperationTool(delegate())).rejects.toMatchObject({ code: 'DELEGATION_DEPTH_LIMIT' });
    expect(memory.writes).toBe(0);
  });

  it('reads current child results afresh while hiding leases and rejecting unrelated tasks', async () => {
    const delegated = await executeOperationTool(delegate());
    const id = delegated.artifact!.id;
    const childPath = `${root}/operationExecutions/${id}`;
    const read = () => executeOperationTool(context({ toolName: 'execution.read', args: { executionId: id } }));
    expect((await read()).execution).toMatchObject({ id, status: 'awaiting_connection' });
    memory.rows.set(childPath, { ...memory.rows.get(childPath), status: 'completed', resultText: 'Done', leaseTokenHash: 'secret', instructions: 'private prompt' });
    const completed = (await read()).execution!;
    expect(completed).toMatchObject({ status: 'completed', resultText: 'Done' });
    expect(completed).not.toHaveProperty('leaseTokenHash');
    expect(completed).not.toHaveProperty('instructions');
    memory.rows.set(`${root}/operationExecutions/unrelated`, { status: 'completed', resultText: 'Other task' });
    await expect(executeOperationTool(context({ toolName: 'execution.read', args: { executionId: 'unrelated' } }))).rejects.toMatchObject({ code: 'EXECUTION_NOT_RELATED' });
  });
});

it('limits summaries to an explicitly permitted internal request and selected fields', async () => {
  const read = () => executeOperationTool(context({toolName:'commerce.read',args:{id:'sku1'}}));
  memory.rows.set(root+'/ecommerce_products/sku1',{ name:'Camiseta', supplierId:'confidencial', variants:[{sku:'B',costCents:18,priceCents:70}] });
  const task=memory.rows.get(currentPath)!;
  task.authorizedAtMs=now;task.authorizedVersion=0;
  for(const source of ['chat','whatsapp','telegram',undefined]){
    task.source=source;
    await expect(read()).rejects.toMatchObject({code:'OWNER_ONLY'});
  }
  task.source='hub';
  expect(JSON.parse((await read()).text!)).toEqual({id:'sku1',title:'Camiseta',variants:[{sku:'B',priceCents:70}]});
  task.parentExecutionId='other';
  await expect(read()).rejects.toMatchObject({code:'OWNER_ONLY'});
  expect(memory.writes).toBe(0);
});
it('limits accounting summaries to the assigned agent and omits raw documents',async()=>{
 const task=memory.rows.get(currentPath)!;
 task.source='hub';task.authorizedAtMs=now;task.authorizedVersion=0;
 const id='04252011000110_2027-01';
 const book={closed:true,agentId:'other',entries:[],checks:[],files:[{name:'confidential'}],duties:[]};
 memory.rows.set(root+'/books58/'+id,book);
 const read=()=>executeOperationTool(context({toolName:'finance.read',args:{id}}));
 await expect(read()).rejects.toMatchObject({code:'TOOL_NOT_ALLOWED'});
 book.agentId='davinci';
 const result=await read();
 expect(result.text).not.toContain('confidential');
 expect(JSON.parse(result.text!)).toMatchObject({closed:true,profit:0});
 book.agentId='';
 await expect(read()).rejects.toMatchObject({code:'TOOL_NOT_ALLOWED'});
});

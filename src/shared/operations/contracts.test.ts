import { describe, expect, it } from 'vitest';
import {
  agentInputSchema, artifactLinkSchema, canTransitionExecution, connectionInputSchema,
  defaultPolicy, executionInputSchema, executionResultSchema, executionSchema,
  heartbeatSchema, isTerminalExecution, normalizePhone, policySchema, runtimeToolCallSchema, sourceAudioFromAttachments, sourceAudioSchema,
} from './contracts';

const connection = {id: 'evolution', label: 'WhatsApp da operação'};
const request = {requestKey: 'request-1', title: 'Criar página', instructions: 'Crie uma página em rascunho.', agentId: 'davinci'};

describe('operations configuration contract', () => {
  it('keeps connections disabled and credential-free until explicitly configured', () => {
    expect(connectionInputSchema.parse(connection)).toMatchObject({enabled: false, allowedNumbers: [], autoReply: false, url: ''});
    for (const forbidden of ['apiKey', 'token', 'secret', 'credentialConfigured', 'status']) {
      expect(connectionInputSchema.safeParse({...connection, [forbidden]: 'do-not-persist'}).success).toBe(false);
    }
  });

  it('normalizes and deduplicates owner numbers without guessing the country or accepting JIDs', () => {
    const parsed = connectionInputSchema.parse({...connection, allowedNumbers: ['+55 (11) 99999-1234', '5511999991234']});
    expect(parsed.allowedNumbers).toEqual(['+5511999991234']);
    expect(normalizePhone('0044 123')).toBeUndefined();
    expect(normalizePhone('5511999991234@s.whatsapp.net')).toBeUndefined();
    expect(normalizePhone('phone:5511999991234')).toBeUndefined();
  });

  it('rejects credentials in public URLs and keeps URLs separate from transport authorization', () => {
    for (const url of ['https://user:pass@example.com', 'https://example.com?key=secret', 'https://example.com#secret', 'file:///etc/passwd', 'javascript:alert(1)']) {
      expect(connectionInputSchema.safeParse({...connection, url}).success, url).toBe(false);
    }
    expect(connectionInputSchema.parse({...connection, url: ' https://gateway.example.com/hub/ '}).url).toBe('https://gateway.example.com/hub/');
  });

  it('bounds budgets and parallelism and refuses incoherent spending limits', () => {
    expect(policySchema.parse({})).toEqual(defaultPolicy);
    for (const value of [{maxConcurrent: 6}, {maxTaskMinutes: 0}, {monthlyBudgetCents: -1}, {perTaskBudgetCents: 501}, {dailyBudgetCents: 2001}, {dailyBudgetCents: 1.5}]) {
      expect(policySchema.safeParse(value).success).toBe(false);
    }
    expect(policySchema.parse({monthlyBudgetCents: 0, dailyBudgetCents: 0, perTaskBudgetCents: 0}).monthlyBudgetCents).toBe(0);
  });

  it('keeps model choice open while refusing arbitrary privileged tools and agent path injection', () => {
    const agent = {id: 'davinci', name: 'DaVinci', role: 'Coordenação', model: 'future-model/v2'};
    expect(agentInputSchema.parse(agent)).toMatchObject({enabled: false, tools: [], model: 'future-model/v2'});
    expect(agentInputSchema.safeParse({...agent, tools: ['finance.transfer']}).success).toBe(false);
    expect(agentInputSchema.safeParse({...agent, id: '../another-agent'}).success).toBe(false);
    expect(agentInputSchema.safeParse({...agent, apiKey: 'secret'}).success).toBe(false);
    expect(agentInputSchema.parse({...agent, tools: ['agent.delegate', 'execution.read']}).tools).toEqual(['agent.delegate', 'execution.read']);
  });
});

describe('operations execution wire contract', () => {
  it('requires explicit instructions, safe idempotency keys and bounded content', () => {
    expect(executionInputSchema.parse(request)).toMatchObject({kind: 'coding', source: 'hub'});
    expect(executionInputSchema.safeParse({...request, instructions: ' '}).success).toBe(false);
    expect(executionInputSchema.safeParse({...request, requestKey: 'other/path'}).success).toBe(false);
    expect(executionInputSchema.safeParse({...request, instructions: 'a'.repeat(20_001)}).success).toBe(false);
    expect(executionInputSchema.safeParse({...request, chatId: 'other/path'}).success).toBe(false);
  });

  it('never includes a lease or secret in a public execution object', () => {
    const execution = {...request, id: 'execution-1', status: 'queued', attempt: 0, createdAtMs: 1, updatedAtMs: 1};
    expect(executionSchema.parse(execution)).toMatchObject({artifactLinks: [], reservedCents: 0});
    expect(executionSchema.safeParse({...execution, leaseToken: 'secret-token-for-worker'}).success).toBe(false);
    expect(executionResultSchema.safeParse({executionId: 'execution-1', leaseToken: 'short', status: 'completed'}).success).toBe(false);
    expect(executionResultSchema.parse({executionId: 'execution-1', leaseToken: 'x'.repeat(32), status: 'completed'})).toMatchObject({resultText: '', artifactLinks: []});
    expect(executionSchema.parse({...execution, parentExecutionId: 'parent-1'}).parentExecutionId).toBe('parent-1');
    expect(executionInputSchema.safeParse({...request, parentExecutionId: 'parent-1'}).success).toBe(false);
    expect(executionSchema.safeParse({...execution, parentExecutionId: 'another/path'}).success).toBe(false);
  });

  it('accepts canonical HTTPS source audio only in a backend execution', () => {
    const sourceAudio = {url: 'https://media.example.com/chat/recording.webm', mimeType: 'audio/webm'};
    expect(sourceAudioSchema.safeParse(sourceAudio).success).toBe(true);
    expect(executionInputSchema.safeParse({...request, sourceAudio}).success).toBe(false);
    expect(executionSchema.parse({...request, id: 'audio-execution', status: 'queued', attempt: 0,
      createdAtMs: 1, updatedAtMs: 1, sourceAudio})).toMatchObject({sourceAudio});
    for (const url of ['http://media.example.com/audio.webm', 'https://user:secret@media.example.com/audio.webm', 'file:///tmp/audio.webm']) {
      expect(sourceAudioSchema.safeParse({...sourceAudio, url}).success).toBe(false);
    }
    expect(sourceAudioSchema.safeParse({...sourceAudio, mimeType: 'text/html'}).success).toBe(false);
  });

  it('derives audio type from a saved attachment and ignores unsafe or unsupported URLs', () => {
    expect(sourceAudioFromAttachments(['https://media.example.com/voice.m4a?signature=x'])).toEqual({
      url: 'https://media.example.com/voice.m4a?signature=x', mimeType: 'audio/mp4',
    });
    expect(sourceAudioFromAttachments(['http://media.example.com/voice.wav'])).toBeUndefined();
    expect(sourceAudioFromAttachments(['https://media.example.com/page.html'])).toBeUndefined();
  });

  it('accepts bounded heartbeat data and rejects malformed service states', () => {
    expect(heartbeatSchema.parse({workerId: 'vps-1', version: '1', services: {hermes: {status: 'ready', version: '0.22.6'}}})).toMatchObject({workerId: 'vps-1'});
    expect(heartbeatSchema.safeParse({workerId: 'vps-1', version: '1', services: {hermes: {status: 'simulated'}}}).success).toBe(false);
    expect(heartbeatSchema.safeParse({workerId: 'vps-1', version: '1', host: {cpuPercent: 101}}).success).toBe(false);
  });

  it('refuses unsafe result links and limits tool payloads', () => {
    expect(artifactLinkSchema.parse({label: 'Produto', url: '/products?productId=p1'}).url).toBe('/products?productId=p1');
    for (const url of ['javascript:alert(1)', '//attacker.example/path', '/\\attacker.example/path', 'https://user:pass@example.com']) {
      expect(artifactLinkSchema.safeParse({label: 'Resultado', url}).success).toBe(false);
    }
    const call = {executionId: 'execution-1', leaseToken: 'x'.repeat(32), toolName: 'idea.create', args: {title: 'Ideia'}, idempotencyKey: 'call-1'};
    expect(runtimeToolCallSchema.safeParse(call).success).toBe(true);
    expect(runtimeToolCallSchema.safeParse({...call, args: {body: 'a'.repeat(60_001)}}).success).toBe(false);
    expect(runtimeToolCallSchema.safeParse({...call, toolName: 'shell.exec'}).success).toBe(false);
  });

  it('keeps completion terminal and rejects impossible lifecycle jumps', () => {
    expect(canTransitionExecution('queued', 'running')).toBe(true);
    expect(canTransitionExecution('running', 'awaiting_review')).toBe(true);
    expect(canTransitionExecution('awaiting_review', 'completed')).toBe(true);
    expect(canTransitionExecution('completed', 'running')).toBe(false);
    expect(canTransitionExecution('queued', 'completed')).toBe(false);
    expect(canTransitionExecution('queued', 'queued')).toBe(false);
    expect(isTerminalExecution('failed')).toBe(true);
    expect(isTerminalExecution('awaiting_review')).toBe(false);
  });
});

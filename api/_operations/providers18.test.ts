import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke, reservation, testCredential } from './providers18.js';

const key = 'fake-key-for-tests';
const network = vi.fn<typeof fetch>();
const request = { model: 'gpt-4.1-mini', messages: [{ role: 'user', content: 'Olá' }], max_tokens: 20 };
const completion = {
  model: request.model + '-2025-04-14',
  choices: [{ message: { role: 'assistant', content: 'Oi' }, finish_reason: 'stop' }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
};
function answer(data: unknown) {
  network.mockResolvedValueOnce(Response.json(data));
}

beforeEach(() => {
  network.mockReset();
  vi.stubGlobal('fetch', network);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Hub Secrets • adaptadores de leitura', () => {
  it('limita o escopo e descarta campos adicionais do GitHub e da Vercel', async () => {
    answer([{ full_name: 'org/private', private: true, url: key }]);
    expect(await invoke('github', 'repos', key, {})).toEqual({
      result: { repos: [{ name: 'org/private', private: true }] },
      costMicros: 0,
    });
    expect(network).toHaveBeenCalledWith(
      'https://api.github.com/user/repos?affiliation=owner&sort=updated&per_page=30',
      expect.objectContaining({
        method: 'GET',
        redirect: 'error',
        cache: 'no-store',
        signal: expect.any(AbortSignal),
        headers: expect.objectContaining({ Authorization: 'Bearer ' + key }),
      }),
    );
    answer({ projects: [{ name: 'hub', env: [key] }] });
    expect(await invoke('vercel', 'projects', key, {})).toEqual({
      result: { projects: [{ name: 'hub' }] },
      costMicros: 0,
    });
  });
  it('exige token ativo da Cloudflare e não expõe o identificador', async () => {
    answer({ success: true, result: { status: 'expired' } });
    expect(await testCredential('cloudflare', key)).toBe(false);
    answer({ success: true, result: { status: 'active', id: key } });
    expect(await invoke('cloudflare', 'verify', key, {})).toEqual({ result: { active: true }, costMicros: 0 });
  });
  it('verifica modelos e chave sem executar inferência', async () => {
    answer({ data: { label: key } });
    expect(await invoke('openrouter', 'models', key, {})).toEqual({
      result: { models: ['openai/gpt-4.1-mini'] },
      costMicros: 0,
    });
    expect(network.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/key');
    answer({ id: request.model });
    expect(await testCredential('openai', key)).toBe(true);
    answer({ id: request.model });
    expect(await testCredential('anthropic', key)).toBe(false);
  });
  it('recusa operações e destinos não cadastrados antes da rede', async () => {
    expect(await testCredential('custom', key)).toBe(false);
    for (const name of ['__proto__', 'constructor', 'openrouter', 'custom', 'github'])
      await expect(invoke(name, 'projects', key, {})).rejects.toMatchObject({ status: 400 });
    await expect(invoke('github', 'repos', key, { url: 'https://example.org' })).rejects.toMatchObject({
      status: 400,
    });
    await expect(invoke('github', 'repos', key + '\nheader', {})).rejects.toMatchObject({ status: 400 });
    expect(network).not.toHaveBeenCalled();
  });
});
describe('Hub Secrets • texto e reserva', () => {
  it('valida antes da reserva e da rede', async () => {
    for (const input of [
      { ...request, model: 'auto' },
      { ...request, tools: [] },
      { ...request, max_tokens: 2049 },
      { ...request, messages: [{ role: 'user', content: 'á'.repeat(12289) }] },
      { ...request, messages: [{ role: 'assistant', content: 'Olá' }] },
    ]) {
      expect(() => reservation('openai', 'chat', input)).toThrow();
      await expect(invoke('openai', 'chat', key, input)).rejects.toMatchObject({ status: 400 });
    }
    expect(network).not.toHaveBeenCalled();
  });
  it('usa bytes UTF-8 e margem de segurança para o teto, depois calcula o uso', async () => {
    expect(reservation('openai', 'chat', request)).toBe(4 + 64 + 256 + 3 * 20);
    answer(completion);
    expect(await invoke('openai', 'chat', key, request)).toEqual({
      result: { model: request.model, text: 'Oi', usage: { input: 10, output: 5 }, stop: 'stop' },
      costMicros: 12,
    });
    expect(JSON.parse(String(network.mock.calls[0][1]?.body))).toEqual({ ...request, store: false });
  });
  it('separa a instrução system e autentica com x-api-key para Anthropic', async () => {
    const model = 'claude-haiku-4-5-20251001';
    answer({
      model,
      content: [{ type: 'text', text: 'Oi' }],
      stop_reason: 'max_tokens',
      usage: { input_tokens: 10, output_tokens: 5 },
    });
    expect(
      await invoke('anthropic', 'chat', key, {
        ...request,
        model,
        messages: [{ role: 'system', content: 'PT' }, ...request.messages],
      }),
    ).toMatchObject({ costMicros: 35, result: { stop: 'length' } });
    const options = network.mock.calls[0][1];
    expect(options?.headers).toMatchObject({ 'x-api-key': key, 'anthropic-version': '2023-06-01' });
    expect(JSON.parse(String(options?.body))).toEqual({ ...request, model, system: 'PT' });
  });
  it('restringe o roteamento e recusa custo acima da reserva', async () => {
    const model = 'openai/gpt-4.1-mini';
    for (const cost of [0.00002, 1]) answer({ ...completion, model, usage: { ...completion.usage, cost } });
    expect(await invoke('openrouter', 'chat', key, { ...request, model })).toMatchObject({ costMicros: 20 });
    expect(JSON.parse(String(network.mock.calls[0][1]?.body)).provider).toMatchObject({
      only: ['openai'],
      allow_fallbacks: false,
      max_price: { prompt: 1, completion: 3 },
    });
    await expect(invoke('openrouter', 'chat', key, { ...request, model })).rejects.toMatchObject({
      status: 502,
    });
  });
  it('omite mensagens de erro, respostas gigantes, credenciais e dados inválidos', async () => {
    network
      .mockRejectedValueOnce(new Error(key))
      .mockResolvedValueOnce(new Response(key, { status: 403 }))
      .mockResolvedValueOnce(new Response('{}'));
    answer({ ...completion, other: 'x'.repeat(1048576) });
    answer({
      ...completion,
      choices: [{ message: { role: 'assistant', content: key }, finish_reason: 'stop' }],
    });
    answer({ ...completion, model: 'wrong' });
    answer({ ...completion, usage: { prompt_tokens: 4, completion_tokens: 21 } });
    for (let i = 0; i < 7; i++) {
      await expect(invoke('openai', 'chat', key, request)).rejects.toMatchObject({
        status: 502,
        message: expect.not.stringContaining(key),
      });
    }
  });
});

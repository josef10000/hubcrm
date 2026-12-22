/**
 * Closed set of operations. No caller-controlled URL, HTTP method, headers,
 * arbitrary tool definitions or forwarding of raw responses.
 */
import { z } from 'zod';
import { OperationsError } from './errors.js';

const ai = {
  openai: { model: 'gpt-4.1-mini', input: 0.4, output: 1.6, ceilingIn: 1, ceilingOut: 3 },
  openrouter: { model: 'openai/gpt-4.1-mini', input: 0.4, output: 1.6, ceilingIn: 1, ceilingOut: 3 },
  anthropic: { model: 'claude-haiku-4-5-20251001', input: 1, output: 5, ceilingIn: 2, ceilingOut: 8 },
} as const;
type AI = keyof typeof ai;
const isAI = (name: string): name is AI => Object.hasOwn(ai, name);
const free = {
  github: 'repos',
  cloudflare: 'verify',
  vercel: 'projects',
} as const;
function reject(): never {
  throw new OperationsError(
    400,
    'invalid_provider_request',
    'Confira o provedor, a capacidade e os dados do pedido.',
  );
}
function unavailable(): never {
  throw new OperationsError(
    502,
    'provider_unavailable',
    'Não foi possível confirmar uma resposta válida do provedor.',
  );
}
const chatSchema = z
  .object({
    model: z.string().min(1).max(80),
    messages: z
      .array(
        z
          .object({
            role: z.enum(['system', 'user', 'assistant']),
            content: z
              .string()
              .min(1)
              .max(24576)
              .refine((s) => !!s.trim() && !s.includes('\0')),
          })
          .strict(),
      )
      .min(1)
      .max(32),
    max_tokens: z.number().int().min(1).max(2048).default(512),
  })
  .strict();
type Chat = z.infer<typeof chatSchema>;
function chatInput(provider: AI, input: unknown): Chat {
  const parsed = chatSchema.safeParse(input);
  if (!parsed.success || parsed.data.model !== ai[provider].model) reject();
  const { messages } = parsed.data;
  const first = messages[0].role === 'system' ? 1 : 0;
  if (
    messages[first]?.role !== 'user' ||
    messages.at(-1)?.role !== 'user' ||
    messages.slice(first).some((m) => m.role === 'system')
  )
    reject();
  if (messages.reduce((sum, m) => sum + Buffer.byteLength(m.content), 0) > 24576) reject();
  return parsed.data;
}
/** All amounts are integer millionths of USD. Do not authorize on an estimated average. */
export function reservation(provider: string, capability: string, input: unknown): number {
  if (isAI(provider) && capability === 'chat') {
    const plan = ai[provider],
      chat = chatInput(provider, input);
    // Deliberately reserve for UTF-8 bytes, message framing and final overhead.
    const bytes = chat.messages.reduce((n, m) => n + Buffer.byteLength(m.content) + 64, 256);
    return Math.ceil(bytes * plan.ceilingIn + chat.max_tokens * plan.ceilingOut);
  }
  if (!z.object({}).strict().safeParse(input).success) reject();
  if (
    isAI(provider)
      ? capability === 'models'
      : Object.hasOwn(free, provider) && free[provider as keyof typeof free] === capability
  )
    return 0;
  return reject();
}
const name = z.string().regex(/^[a-zA-Z0-9._-]{1,180}$/);
const fullName = z.string().regex(/^[a-zA-Z0-9._-]{1,100}\/[a-zA-Z0-9._-]{1,180}$/);
const count = z.number().int().min(0).max(1_000_000);
const text = z.string().min(1).max(65536);
const anthropicResponse = z.object({
  model: z.literal(ai.anthropic.model),
  content: z
    .array(z.object({ type: z.literal('text'), text }))
    .min(1)
    .max(16),
  usage: z.object({ input_tokens: count, output_tokens: count }),
  stop_reason: z.enum(['end_turn', 'max_tokens', 'stop_sequence']),
});
const openResponse = z.object({
  model: z.string(),
  choices: z
    .array(
      z.object({
        message: z.object({ role: z.literal('assistant'), content: text }),
        finish_reason: z.enum(['stop', 'length']),
      }),
    )
    .length(1),
  usage: z.object({
    prompt_tokens: count,
    completion_tokens: count,
    cost: z.number().finite().nonnegative().optional(),
  }),
});

async function send(url: string, headers: Record<string, string>, body?: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.timeout(body ? 25_000 : 8_000),
    headers: {
      ...headers,
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (
    !res.ok ||
    !res.body ||
    !/^application\/(?:[\w.-]+\+)?json\b/i.test(res.headers.get('content-type') || '')
  ) {
    await res.body?.cancel();
    unavailable();
  }
  const reader = res.body.getReader(),
    decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0,
    raw = '';
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 1048576) unavailable();
      raw += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } finally {
    await reader.cancel().catch(() => {});
  }
}
function bearer(secret: string) {
  return { Authorization: 'Bearer ' + secret };
}
function anthropic(secret: string) {
  return { 'x-api-key': secret, 'anthropic-version': '2023-06-01' };
}

async function read(provider: string, secret: string) {
  const headers = bearer(secret);
  switch (provider) {
    case 'github': {
      const rows = z
        .array(z.object({ full_name: fullName, private: z.boolean() }))
        .max(30)
        .parse(
          await send('https://api.github.com/user/repos?affiliation=owner&sort=updated&per_page=30', {
            ...headers,
            'User-Agent': 'Hub-Secrets',
            'X-GitHub-Api-Version': '2022-11-28',
          }),
        );
      return { repos: rows.map((r) => ({ name: r.full_name, private: r.private })) };
    }
    case 'vercel': {
      const rows = z
        .object({ projects: z.array(z.object({ name })).max(30) })
        .parse(await send('https://api.vercel.com/v9/projects?limit=30', headers));
      return { projects: rows.projects };
    }
    case 'cloudflare': {
      z.object({ success: z.literal(true), result: z.object({ status: z.literal('active') }) }).parse(
        await send('https://api.cloudflare.com/client/v4/user/tokens/verify', headers),
      );
      return { active: true };
    }
    case 'anthropic':
    case 'openai':
    case 'openrouter': {
      const id = ai[provider].model;
      if (provider === 'openrouter') {
        // The general OpenRouter models endpoint is public. Verify the key separately.
        z.object({ data: z.object({ label: z.string() }) }).parse(
          await send('https://openrouter.ai/api/v1/key', headers),
        );
      } else {
        const raw =
          provider === 'openai'
            ? await send('https://api.openai.com/v1/models/gpt-4.1-mini', headers)
            : await send('https://api.anthropic.com/v1/models/claude-haiku-4-5-20251001', anthropic(secret));
        z.object({ id: z.literal(id) }).parse(raw);
      }
      return { models: [id] };
    }
    default:
      return reject();
  }
}

async function chat(provider: AI, secret: string, payload: Chat) {
  const rate = ai[provider];
  const { messages, max_tokens, model } = payload;
  let answer: string, input: number, output: number, limited: boolean, reported: number | undefined;
  if (provider === 'anthropic') {
    const system = messages[0].role === 'system' ? messages[0].content : undefined;
    const data = anthropicResponse.parse(
      await send('https://api.anthropic.com/v1/messages', anthropic(secret), {
        model,
        max_tokens,
        messages: system ? messages.slice(1) : messages,
        ...(system ? { system } : {}),
      }),
    );
    answer = data.content.map((c) => c.text).join('\n');
    input = data.usage.input_tokens;
    output = data.usage.output_tokens;
    limited = data.stop_reason === 'max_tokens';
  } else {
    const router = provider === 'openrouter';
    const data = openResponse.parse(
      await send(
        router ? 'https://openrouter.ai/api/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions',
        bearer(secret),
        {
          model,
          messages,
          max_tokens,
          ...(router
            ? {
                provider: {
                  only: ['openai'],
                  allow_fallbacks: false,
                  max_price: { prompt: rate.ceilingIn, completion: rate.ceilingOut },
                },
              }
            : { store: false }),
        },
      ),
    );
    if (data.model !== model && data.model !== model + '-2025-04-14') unavailable();
    answer = data.choices[0].message.content;
    input = data.usage.prompt_tokens;
    output = data.usage.completion_tokens;
    limited = data.choices[0].finish_reason === 'length';
    if (router) reported = data.usage.cost;
  }
  if (output > max_tokens || !answer.trim()) unavailable();
  const costMicros = Math.ceil(
    reported === undefined ? input * rate.input + output * rate.output : reported * 1e6,
  );
  return {
    result: { model, text: answer, usage: { input, output }, stop: limited ? 'length' : 'stop' },
    costMicros,
  };
}
export async function invoke(
  provider: string,
  capability: string,
  secret: string,
  input: unknown,
): Promise<{ result: unknown; costMicros: number }> {
  const max = reservation(provider, capability, input);
  if (!/^[\x21-\x7e]{8,4096}$/.test(secret)) reject();
  try {
    const value =
      isAI(provider) && capability === 'chat'
        ? await chat(provider, secret, chatInput(provider, input))
        : { result: await read(provider, secret), costMicros: 0 };
    const serialized = JSON.stringify(value.result);
    if (
      !Number.isSafeInteger(value.costMicros) ||
      value.costMicros > max ||
      serialized.includes(JSON.stringify(secret).slice(1, -1)) ||
      serialized.includes(encodeURIComponent(secret))
    )
      unavailable();
    return value;
  } catch {
    return unavailable();
  }
}
export async function testCredential(provider: string, secret: string): Promise<boolean> {
  try {
    const capability = isAI(provider)
      ? 'models'
      : Object.hasOwn(free, provider)
        ? free[provider as keyof typeof free]
        : undefined;
    if (!capability) return false;
    await invoke(provider, capability, secret, {});
    return true;
  } catch {
    return false;
  }
}

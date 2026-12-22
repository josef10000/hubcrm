// The sidecar has no provider keys or tools. Each caller supplies a revocable virtual token.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const valid = /^hubv1\.[0-9a-f]{32}\.[A-Za-z0-9_-]{43}$/;
const route = '/api/system_handler?action=operations&op=secret-use';
const max = 65536;
class Failure extends Error {
  constructor(status) {
    super('Request rejected');
    this.status = status;
  }
}

async function json(stream, limit, status) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of stream) {
    bytes += chunk.length;
    if (bytes > limit) throw new Failure(status);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Failure(status === 413 ? 400 : 502);
  }
}
function content(value) {
  if (typeof value === 'string' && value.trim()) return value;
  if (
    !Array.isArray(value) ||
    !value.length ||
    value.some((p) => p?.type !== 'text' || typeof p.text !== 'string' || !p.text.trim())
  )
    throw new Failure(400);
  return value.map((p) => p.text).join('\n');
}

export function parseChat(data, isAnthropic) {
  if (
    !data ||
    !Array.isArray(data.messages) ||
    !data.messages.length ||
    data.messages.length > 32 ||
    !/^[-a-zA-Z0-9_./]{1,100}$/.test(data.model) ||
    typeof data.model !== 'string'
  )
    throw new Failure(400);
  if (
    (data.tools !== undefined && (!Array.isArray(data.tools) || data.tools.length)) ||
    data.functions ||
    data.tool_choice ||
    data.response_format ||
    (data.n !== undefined && data.n !== 1) ||
    (data.stream !== undefined && typeof data.stream !== 'boolean') ||
    (!isAnthropic && data.system !== undefined)
  )
    throw new Failure(400);
  const messages = data.messages.map((m) => {
    if (!['system', 'assistant', 'user'].includes(m?.role) || m.tool_calls || m.function_call)
      throw new Failure(400);
    return { role: m.role, content: content(m.content) };
  });
  if (isAnthropic && data.system !== undefined)
    messages.unshift({ role: 'system', content: content(data.system) });
  const start = messages[0].role === 'system' ? 1 : 0;
  if (
    messages.length > 32 ||
    messages.at(-1).role !== 'user' ||
    messages.slice(start).some((m, i) => m.role !== (i % 2 ? 'assistant' : 'user')) ||
    messages.reduce((n, m) => n + Buffer.byteLength(m.content), 0) > 24576
  )
    throw new Failure(400);
  if (data.max_tokens !== undefined && data.max_completion_tokens !== undefined) throw new Failure(400);
  const count = data.max_tokens ?? data.max_completion_tokens ?? 512;
  if (!Number.isInteger(count) || count < 1 || count > 2048) throw new Failure(400);
  return { model: data.model, messages, max_tokens: count };
}

function respond(res, v, anthropic, stream, includeUsage) {
  if (
    typeof v?.model !== 'string' ||
    typeof v.text !== 'string' ||
    !Number.isSafeInteger(v.usage?.input) ||
    !Number.isSafeInteger(v.usage?.output) ||
    !['length', 'stop'].includes(v.stop)
  )
    throw new Failure(502);
  const id = (anthropic ? 'msg_' : 'chatcmpl-') + randomUUID().replaceAll('-', '');
  const usage = { input_tokens: v.usage.input, output_tokens: v.usage.output };
  const reply = { role: 'assistant', content: v.text };
  const stop_reason = v.stop === 'length' ? 'max_tokens' : 'end_turn';
  const data = {
    id,
    model: v.model,
    type: 'message',
    role: 'assistant',
    content: [{ type: 'text', text: v.text }],
    stop_reason,
    stop_sequence: null,
    usage,
  };
  const base = {
    id,
    model: v.model,
    created: Math.floor(Date.now() / 1000),
    object: stream ? 'chat.completion.chunk' : 'chat.completion',
  };
  const tokens = {
    prompt_tokens: usage.input_tokens,
    completion_tokens: usage.output_tokens,
    total_tokens: usage.input_tokens + usage.output_tokens,
  };
  if (!stream)
    return res.end(
      JSON.stringify(
        anthropic
          ? data
          : { ...base, choices: [{ index: 0, message: reply, finish_reason: v.stop }], usage: tokens },
      ),
    );
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  if (anthropic) {
    const event = (type, payload = {}) =>
      res.write('event: ' + type + '\ndata: ' + JSON.stringify({ type, ...payload }) + '\n\n');
    event('message_start', {
      message: { ...data, content: [], stop_reason: null, usage: { ...usage, output_tokens: 0 } },
    });
    event('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    event('content_block_delta', { index: 0, delta: { type: 'text_delta', text: v.text } });
    event('content_block_stop', { index: 0 });
    event('message_delta', {
      delta: { stop_reason, stop_sequence: null },
      usage: { output_tokens: usage.output_tokens },
    });
    event('message_stop');
    return res.end();
  }
  const event = (choices, extra = {}) =>
    res.write('data: ' + JSON.stringify({ ...base, choices, ...extra }) + '\n\n');
  event([{ index: 0, delta: reply, finish_reason: null }]);
  event([{ index: 0, delta: {}, finish_reason: v.stop }]);
  if (includeUsage) event([], { usage: tokens });
  res.end('data: [DONE]\n\n');
}

export function bridge(env, request = fetch) {
  const origin = new URL(env.HUB_URL);
  if (
    origin.protocol !== 'https:' ||
    origin.origin !== env.HUB_URL ||
    typeof env.HUB_ORG_ID !== 'string' ||
    !/^[a-zA-Z0-9_.:@%-]{1,200}$/.test(env.HUB_ORG_ID) ||
    ['.', '..'].includes(env.HUB_ORG_ID)
  )
    throw Error('Configure HUB_URL e HUB_ORG_ID.');
  let active = 0;
  const server = createServer(
    { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 8192 },
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const anthropic = req.url === '/v1/messages' || req.url === '/v1/messages?beta=true';
      const models = req.url === '/v1/models';
      let counted = false;
      try {
        if (req.url === '/health' && req.method === 'GET') return res.end('{"ok":true}');
        if (req.headers.origin || (!models && !anthropic && req.url !== '/v1/chat/completions'))
          throw new Failure(404);
        if (req.method !== (models ? 'GET' : 'POST')) throw new Failure(405);
        const auth = req.headers.authorization;
        const token = auth?.startsWith('Bearer ') ? auth.slice(7) : req.headers['x-api-key'];
        if (
          req.headersDistinct.authorization?.length > 1 ||
          req.headersDistinct['x-api-key']?.length > 1 ||
          !token ||
          !valid.test(token) ||
          (auth && req.headers['x-api-key']) ||
          (auth && !auth.startsWith('Bearer '))
        )
          throw new Failure(401);
        if (active >= 8) throw new Failure(429);
        if (Number(req.headers['content-length']) > max) throw new Failure(413);
        if (!models && req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
          throw new Failure(415);
        counted = true;
        active++;
        const body = models ? {} : await json(req, max, 413);
        const input = models ? {} : parseChat(body, anthropic);
        const payload = JSON.stringify({
          orgId: env.HUB_ORG_ID,
          capability: models ? 'models' : 'chat',
          input,
        });
        if (payload.includes(token)) throw new Failure(400);
        const abort = new AbortController();
        res.once('close', () => abort.abort());
        const remote = await request(origin.origin + route, {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(55000)]),
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: payload,
        });
        if (!remote.ok) {
          await remote.body?.cancel();
          throw new Failure(
            [400, 401, 403, 404, 409, 413, 422, 429, 503].includes(remote.status) ? remote.status : 502,
          );
        }
        const result = (await json(remote.body, 256 * 1024, 502))?.result;
        if (!result || JSON.stringify(result).includes(token)) throw new Failure(502);
        if (models) {
          if (!Array.isArray(result.models) || result.models.some((m) => typeof m !== 'string'))
            throw new Failure(502);
          return res.end(
            JSON.stringify({
              object: 'list',
              data: result.models.map((id) => ({ id, object: 'model', owned_by: 'hub' })),
            }),
          );
        }
        respond(res, result, anthropic, body.stream === true, body.stream_options?.include_usage === true);
      } catch (error) {
        if (res.headersSent || res.destroyed) return res.destroy();
        const status = error instanceof Failure ? error.status : 502;
        const type =
          status === 401
            ? 'authentication_error'
            : status === 403
              ? 'permission_error'
              : status === 429
                ? 'rate_limit_error'
                : status >= 500
                  ? 'api_error'
                  : 'invalid_request_error';
        const message =
          status === 400
            ? 'Use texto simples e um modelo permitido, sem ferramentas.'
            : 'Confira o Hub Secrets e as permissões da integração.';
        res.statusCode = status;
        res.end(JSON.stringify({ ...(anthropic ? { type: 'error' } : {}), error: { message, type } }));
      } finally {
        if (counted) active--;
      }
    },
  );
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  bridge(process.env).listen(8188, process.env.HUB_BRIDGE_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1');

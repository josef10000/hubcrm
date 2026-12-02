import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const MAX_LINE = 128_000;

/** MCP stdio tools receive a per-execution proxy token, never the Hub gateway credential. */
export function createMcpHandler(context, call = fetch) {
  const descriptors = (context.descriptors || []).filter(item => item.name !== 'coding.workspace');
  const tools = new Map(descriptors.map(item => [item.name, item]));
  const replayKeys = new Map();
  return async message => {
    if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') return { jsonrpc: '2.0', id: message?.id ?? null, error: { code: -32600, message: 'Invalid request' } };
    if (message.id === undefined) return undefined;
    const response = result => ({ jsonrpc: '2.0', id: message.id, result });
    if (message.method === 'initialize') return response({ protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'hub-central', version: '1.0.0' } });
    if (message.method === 'ping') return response({});
    if (message.method === 'tools/list') return response({ tools: descriptors.map(tool => ({ name: tool.name, description: tool.description || tool.name, inputSchema: tool.inputSchema || { type: 'object', properties: {} } })) });
    if (message.method !== 'tools/call') return { jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Method not found' } };
    const params = message.params || {};
    if (!tools.has(params.name) || !params.arguments || typeof params.arguments !== 'object' || Array.isArray(params.arguments)) {
      return response({ isError: true, content: [{ type: 'text', text: 'Tool or arguments not permitted for this execution.' }] });
    }
    const serialized = JSON.stringify(params.arguments);
    if (serialized.length > 60_000) return response({ isError: true, content: [{ type: 'text', text: 'Tool arguments exceed the permitted size.' }] });
    // A retransmission with the same JSON-RPC ID reuses its first invocation key.
    const callId = String(message.id);
    if (!replayKeys.has(callId)) {
      if (replayKeys.size >= 1000) return response({ isError: true, content: [{ type: 'text', text: 'Tool request limit reached.' }] });
      replayKeys.set(callId, `mcp-${createHash('sha256').update(`${callId}:${params.name}:${serialized}`).digest('hex')}`);
    }
    try {
      const result = await call(context.proxyUrl, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
        headers: { Authorization: `Bearer ${context.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolName: params.name, args: params.arguments, idempotencyKey: replayKeys.get(callId) }),
      });
      if (!result.ok) throw new Error('TOOL_REJECTED');
      const body = await result.text();
      if (body.length > 100_000) throw new Error('TOOL_RESPONSE_TOO_LARGE');
      return response({ content: [{ type: 'text', text: body }] });
    } catch {
      return response({ isError: true, content: [{ type: 'text', text: 'The Hub did not confirm the tool operation. Do not claim that it succeeded.' }] });
    }
  };
}

export async function serveMcp(input = process.stdin, output = process.stdout, contextPath = process.env.HUB_MCP_CONTEXT_FILE) {
  if (!contextPath) throw new Error('MCP context is not configured.');
  const context = JSON.parse(await readFile(contextPath, 'utf8'));
  const proxy = new URL(context.proxyUrl);
  if (proxy.protocol !== 'http:' || proxy.hostname !== '127.0.0.1' || proxy.pathname !== '/internal/tool' || !/^[a-f0-9]{64}$/.test(context.token || '')) throw new Error('Invalid local MCP context.');
  const handle = createMcpHandler(context);
  const lines = createInterface({ input, crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    if (line.length > MAX_LINE) { output.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request too large' } }) + '\n'); continue; }
    try {
      const response = await handle(JSON.parse(line));
      if (response) output.write(JSON.stringify(response) + '\n');
    } catch { output.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  serveMcp().catch(() => { process.stderr.write('Hub MCP startup failed.\n'); process.exitCode = 1; });
}

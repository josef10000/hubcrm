import {readLimits,seats} from './controls17.mjs';
import {observe} from './telemetry17.mjs';
import { backupHealth } from './backup-health.mjs';
import { normalizeMediaResult } from './media-intents.mjs';
import { probeAkita } from './ai-memory.mjs';
import { createTelegramReceiver } from './telegram.mjs';
import { createServer } from 'node:http';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile, readdir, unlink, open, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cpus, freemem, totalmem, uptime } from 'node:os';
import { statfs } from 'node:fs/promises';
import { CONTRACT_VERSION, GATEWAY_VERSION, readConfig, safeLog, redactSecrets, safeId } from './config.mjs';
import { createGrowthWorker } from './growth-worker.mjs';
import { resolve } from 'node:path';
import { createHubClient } from './hub-client.mjs';
import { probeHermes, runHermes } from './hermes.mjs';
import { downloadAudio, transcribeAudio } from './media.mjs';
import { validWebhookAuthorization, normalizeEvolutionEvent, transcribeEvolutionAudio, deliverEvolutionReply } from './evolution.mjs';

const reply = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
const safeEqual = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function readJsonBody(req, limit = 1_000_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('BODY_TOO_LARGE');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new Error('INVALID_JSON'); }
}

export function createGateway(config, dependencies = {}) {
  const limits=readLimits(config.limitsFile,config.orgId);
  const enter=seats();
  const hub = dependencies.hub || createHubClient(config);
  let telegramHealth = {status:'unknown',note:'Aguardando a primeira consulta ao bot.'};
  const receiveTelegram = createTelegramReceiver(config, hub, dependencies);
  const growth = createGrowthWorker(config, { adapters: dependencies.growthAdapters || {}, request: dependencies.fetch || fetch });
  const run = dependencies.runHermes || runHermes;
  const probe = dependencies.probeHermes || probeHermes;
  let city;
  let nextObservation=0;
  const observations=createHubClient(config,dependencies.fetch||fetch,'growth');
  let runtime;
  let hermesHealth = { status: 'unknown', note: 'Version probe has not run.' };
  let memoryHealth = {status:'unknown'};
  let lastProbe = 0;
  let stopped = false;
  let ticking = false;
  let timer;
  const active = new Map();
  const paths = { receipts: join(config.dataDir, 'receipts'), results: join(config.dataDir, 'results') };
  let cpuSample = { at: Date.now(), cpu: cpus().reduce((sum, cpu) => sum + Object.values(cpu.times).reduce((a, b) => a + b, 0), 0), idle: cpus().reduce((sum, cpu) => sum + cpu.times.idle, 0) };

  async function reportRuntimeEvent(code, metadata = {}) {
    try { await hub('runtime-event', { code, ...metadata }); } catch { safeLog('runtime_event_unconfirmed', { code }); }
  }

  async function sendDelivery(delivery, executionId) {
    try {
      const status = await deliverEvolutionReply(delivery, runtime, executionId, hub, dependencies.fetch || fetch);
      if (status !== 'sent') await reportRuntimeEvent('DELIVERY_UNKNOWN');
    } catch { safeLog('delivery_unconfirmed', { code: 'DELIVERY_UNKNOWN', executionId }); }
  }

  async function flushResults() {
    const names = (await readdir(paths.results)).filter(name => /^[a-zA-Z0-9_-]+-\d+\.json$/.test(name)).slice(0, 20);
    for (const name of names) {
      const path = join(paths.results, name);
      try {
        const body = await readFile(path, 'utf8');
        if (body.length > 100_000) { await rename(path, `${path}.rejected`); continue; }
        const pending = JSON.parse(body);
        const response = await hub('result', pending);
        await unlink(path);
        if (response.delivery) await sendDelivery(response.delivery, pending.executionId);
      } catch (error) {
        if ([400, 404, 409, 410].includes(error.status)) await rename(path, `${path}.rejected`).catch(() => {});
        safeLog('result_unconfirmed', { code: error.code || 'RESULT_PENDING' });
        if ([401, 403].includes(error.status)) throw error;
      }
    }
  }

  async function performClaim(claim) {
    const { execution, leaseToken } = claim;
    const agentId=claim.agent?.id
    const limit=limits.get(agentId)
    const taskRuntime = limit ? {...runtime,policy:{...runtime.policy,maxTaskMinutes:Math.min(runtime.policy.maxTaskMinutes,limit.minutes)}} : runtime;
    if (!safeId(execution?.id) || !Number.isInteger(execution.attempt) || typeof leaseToken !== 'string') throw new Error('INVALID_CLAIM');
    const controller = new AbortController();
    const mcpToken = randomBytes(32).toString('hex');
    const started=Date.now()
    const entry={claim,controller,mcpToken,remaining:limit?.tools??Infinity}
    active.set(execution.id, entry);
    let result,leave;
    try {
      if(limit)leave=await enter(agentId,limit.parallel,controller.signal)
      controller.signal.throwIfAborted()
      city?.mission(execution,agentId,'mission_start')
      let effectiveClaim = claim;
      if (execution.sourceAudio) {
        if (!config.stt.baseUrl || !config.stt.key || !config.stt.model) throw new Error('STT_NOT_CONFIGURED');
        const buffer = await (dependencies.downloadAudio || downloadAudio)(execution.sourceAudio.url, config.mediaHosts);
        const text = await (dependencies.transcribeAudio || transcribeAudio)(buffer, execution.sourceAudio.mimeType, config.stt);
        effectiveClaim = { ...claim, execution: { ...execution, instructions: text } };
      }
      result = await run(config, taskRuntime, { ...effectiveClaim, mcpToken }, controller.signal);
    } catch (error) {
      const allowed = ['STT_NOT_CONFIGURED', 'GO_REQUIRES_CODING_TASK', 'PROVIDER_NOT_CONFIGURED', 'INVALID_CLAIM', 'AUXILIARY_NOT_CONFIGURED'];
      const code = allowed.includes(error.message) ? error.message : execution.sourceAudio ? 'STT_REQUEST_FAILED' : 'GATEWAY_EXECUTION_FAILED';
      result = { status: 'failed', resultText: '', errorCode: code, ...(code === 'STT_NOT_CONFIGURED' ? { costCents: 0 } : {}) };
      if (code.startsWith('STT_')) await reportRuntimeEvent(code, { agentId: claim.agent?.id });
    }
    leave?.()
    observe(config.emitTelemetry,'run',started,result.status==='completed'?200:500)
    active.delete(execution.id);
    city?.mission(execution,claim.agent?.id,result.status==='completed'?'mission_done':'mission_error');
    result.resultText = redactSecrets(result.resultText, { ...taskRuntime?.credentials, ...runtime?.credentials, stt: config.stt.key, mcp: mcpToken }, config.token);
    if (result.status === 'completed') result.resultText = normalizeMediaResult(execution, result.resultText);
    const pending = { executionId: execution.id, leaseToken, ...result, artifactLinks: [] };
    await writeFile(join(paths.results, `${execution.id}-${execution.attempt}.json`), JSON.stringify(pending), { mode: 0o600 });
    await flushResults();
  }

  async function hostFacts() {
    const now = Date.now();
    const cores = cpus();
    const cpu = cores.reduce((sum, core) => sum + Object.values(core.times).reduce((a, b) => a + b, 0), 0);
    const idle = cores.reduce((sum, core) => sum + core.times.idle, 0);
    const difference = cpu - cpuSample.cpu;
    const cpuPercent = difference > 0 ? Math.max(0, Math.min(100, (1 - (idle - cpuSample.idle) / difference) * 100)) : 0;
    cpuSample = { at: now, cpu, idle };
    const host = { cpuPercent, memoryUsedMB: (totalmem() - freemem()) / 1024 ** 2, uptimeSeconds: uptime() };
    try { const disk = await statfs(config.dataDir); host.diskUsedMB = (disk.blocks - disk.bfree) * disk.bsize / 1024 ** 2; } catch { /* optional disk telemetry */ }
    return host;
  }

  async function tick() {
    if (stopped || ticking) return;
    ticking = true;
    try {
      const received = await hub('runtime-config');
      if (received.contractVersion !== CONTRACT_VERSION || !Array.isArray(received.agents) || !Array.isArray(received.connections)) throw new Error('CONTRACT_VERSION_UNSUPPORTED');
      runtime = received;
      if (Date.now() - lastProbe > 60_000) { hermesHealth = await probe(config.hermesBin); memoryHealth = await probeAkita(config); lastProbe = Date.now(); }
      await hub('heartbeat', {
        workerId: config.workerId, version: GATEWAY_VERSION,
        ...(hermesHealth.version ? { hermesVersion: hermesHealth.version } : {}),
        services: { backup: await backupHealth(), akita: memoryHealth, hermes: hermesHealth, telegram: telegramHealth, stt: config.stt.baseUrl && config.stt.key && config.stt.model
          ? { status: 'unknown', note: 'STT configured; availability is checked on transcription.' }
          : { status: 'unavailable', note: 'STT is not configured.' } }, host: await hostFacts(),
      });
      for (const record of active.values()) {
        try {
          const state = await hub('lease-state', { executionId: record.claim.execution.id, leaseToken: record.claim.leaseToken });
          if (state.active !== true) record.controller.abort();
        } catch { record.controller.abort(); }
      }
      if(!runtime.policy?.paused) {
        void growth.tick();
        if(city&&Date.now()>=nextObservation){
          nextObservation=Date.now()+3600000;
          void observations('worker-city-observe').then(snapshot=>{
            if(!stopped)city?.record({snapshot});
          }).catch(()=>safeLog('city_observation_unavailable'));
        }
      }
      if (!stopped) void receiveTelegram(runtime).then(report => {
        if (report) telegramHealth = report;
      }).catch(() => { telegramHealth = {status:'error',note:'Não foi possível iniciar a consulta ao bot.'}; });
      await flushResults();
      const pending = await hub('pending-deliveries', { workerId: config.workerId });
      for (const delivery of pending.deliveries || []) await sendDelivery(delivery, delivery.executionId);
      if (runtime.policy?.paused || hermesHealth.status !== 'ready') return;
      const maxConcurrent = Math.max(1, Math.min(5, runtime.policy?.maxConcurrent || 1));
      while (!stopped && active.size < maxConcurrent) {
        const claim = await hub('claim', { workerId: config.workerId });
        if (!claim.execution) break;
        if(active.has(claim.execution.id)) break
        performClaim(claim).catch(error => safeLog('execution_unconfirmed', { code: error.code || 'GATEWAY_EXECUTION_FAILED', executionId: claim.execution.id }));
      }
    } catch (error) {
      for (const record of active.values()) record.controller.abort();
      safeLog('gateway_waiting', { code: error.code || 'RUNTIME_NOT_READY', status: error.status });
    } finally { ticking = false; }
  }

  async function receiveEvolution(req, res) {
    const connection = runtime?.connections.find(item => item.id === 'evolution');
    const secret = runtime?.credentials?.['evolution-webhook'];
    if (!secret || !connection?.enabled) { reply(res, 503, { error: 'EVOLUTION_NOT_CONFIGURED' }); return; }
    if (!validWebhookAuthorization(req.headers.authorization, secret)) { reply(res, 401, { error: 'WEBHOOK_AUTH_REJECTED' }); return; }
    const event = normalizeEvolutionEvent(await readJsonBody(req), connection);
    if (!event) { reply(res, 200, { ignored: true }); return; }
    const receiptId = createHash('sha256').update(`${config.orgId}:${event.instance}:${event.messageId}`).digest('hex');
    const receiptPath = join(paths.receipts, `${receiptId}.json`);
    let handle;
    try { handle = await open(receiptPath, 'wx', 0o600); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const receipt = JSON.parse(await readFile(receiptPath, 'utf8').catch(() => '{}'));
      reply(res, receipt.status === 'accepted' ? 200 : 202, { duplicate: true, state: receipt.status || 'pending' }); return;
    }
    await handle.writeFile(JSON.stringify({ status: 'pending', receivedAt: Date.now() }));
    await handle.close();
    try {
      if (event.audio) event.text = await (dependencies.transcribeEvolutionAudio || transcribeEvolutionAudio)(event, connection, runtime.credentials.evolution, config.stt);
      const coding = /^\/codigo\s+/i.test(event.text);
      const text = event.text.replace(/^\/codigo\s+/i, '').trim();
      const received = await hub('webhook-event', { instance: event.instance, sender: event.sender, messageId: event.messageId, text, kind: coding ? 'coding' : 'general' });
      await writeFile(receiptPath, JSON.stringify({ status: 'accepted', receivedAt: Date.now() }), { mode: 0o600 });
      reply(res, 200, { accepted: true, ...(received.executionId ? { executionId: received.executionId } : {}) });
    } catch (error) {
      const code = error.message === 'STT_NOT_CONFIGURED' ? 'STT_NOT_CONFIGURED' : event.audio ? 'STT_REQUEST_FAILED' : 'HUB_UNAVAILABLE';
      if (code === 'STT_NOT_CONFIGURED' || !event.audio) await unlink(receiptPath).catch(() => {});
      else await writeFile(receiptPath, JSON.stringify({ status: 'requires_review', receivedAt: Date.now(), code }), { mode: 0o600 });
      if (event.audio) await reportRuntimeEvent(code, { messageId: event.messageId, instance: event.instance });
      reply(res, 503, { error: code });
    }
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;
      if(city && (path==='/city'||path==='/city/ticket')) { await city.route(req,res,url); return; }
      if (req.method === 'GET' && path === '/health') { reply(res, 200, { service: 'hub-operations-gateway', contractVersion: CONTRACT_VERSION, version: GATEWAY_VERSION, services: { akita: memoryHealth, hermes: hermesHealth } }); return; }
      if (req.method === 'POST' && path === '/webhooks/evolution') { await receiveEvolution(req, res); return; }
      if (req.method === 'POST' && path === '/internal/tool') {
        const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1];
        const record = [...active.values()].find(item => safeEqual(token, item.mcpToken));
        if (!record || record.controller.signal.aborted) { reply(res, 403, { error: 'TOOL_CONTEXT_EXPIRED' }); return; }
        const body = await readJsonBody(req, 70_000);
        if (!record.claim.agent.tools.includes(body.toolName) || typeof body.args !== 'object' || typeof body.idempotencyKey !== 'string') { reply(res, 403, { error: 'TOOL_NOT_ALLOWED' }); return; }
        if(record.remaining<=0){reply(res,429,{error:'AGENT_TOOL_LIMIT'});return}
        if(record.controller.signal.aborted||!active.has(record.claim.execution.id)){reply(res,403,{error:'TOOL_CONTEXT_EXPIRED'});return}
        record.remaining--
        const result = await hub('tool', { executionId: record.claim.execution.id, leaseToken: record.claim.leaseToken, toolName: body.toolName, args: body.args, idempotencyKey: body.idempotencyKey });
        reply(res, 200, result); return;
      }
      reply(res, 404, { error: 'NOT_FOUND' });
    } catch (error) { reply(res, error.message === 'BODY_TOO_LARGE' ? 413 : 400, { error: 'REQUEST_REJECTED' }); }
  });
  server.requestTimeout = 75_000;
  server.headersTimeout = 10_000;

  return {
    server, tick,
    async start() {
      await mkdir(paths.receipts, { recursive: true, mode: 0o700 });
      await mkdir(paths.results, { recursive: true, mode: 0o700 });
      if(config.cityToken){
        const {mountCity}=await import('./city.mjs');
        city=mountCity(server,config,reply,readJsonBody);
      }
      await new Promise((resolve, reject) => { server.once('error', reject); server.listen(config.port, '0.0.0.0', resolve); });
      await tick();
      timer = setInterval(() => { tick(); }, config.pollMs);
      return this;
    },
    async stop() {
      stopped = true;
      growth.stop();
      clearInterval(timer);
      for (const record of active.values()) record.controller.abort();
      city?.close();
      city=undefined;
      await new Promise(resolve => server.close(resolve));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const config = readConfig();
    const adapterModule = process.env.HUB_GROWTH_ADAPTER_MODULE;
    const growthAdapters = adapterModule ? (await import(pathToFileURL(resolve(adapterModule)).href)).default : {};
    const gateway = createGateway(config, { growthAdapters });
    gateway.start().then(() => safeLog('gateway_started', { workerId: config.workerId })).catch(() => { safeLog('gateway_start_failed'); process.exitCode = 1; });
    for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => gateway.stop().finally(() => { process.exitCode = 0; }));
  } catch { safeLog('gateway_configuration_required'); process.exitCode = 1; }
}

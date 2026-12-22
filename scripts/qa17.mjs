// Intercept all requests. Production, Firebase, weather and AI are never contacted.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const mode = process.argv[2] || 'visual';
assert(['visual', 'baseline', 'soak'].includes(mode));
const origin = 'http://127.0.0.1:49617';
const out = 'test-results/tv17';
await mkdir(out, { recursive: true });
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({
  executablePath,
  args: ['--disable-gpu', '--disable-background-timer-throttling'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    timezoneId: 'America/Sao_Paulo',
    locale: 'pt-BR',
  });
  const faults = [];
  page.on('pageerror', (err) => faults.push(err.message));
  page.on('crash', () => faults.push('Chromium crash'));
  const root = resolve('dist');
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    if (u.pathname === '/hub-central.svg') return route.fulfill({ path: 'public/hub-central.svg' });
    if (mode !== 'soak')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><canvas width="960" height="540"></canvas>',
      });
    const file = resolve(
      root,
      '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : ''),
    );
    if (!file.startsWith(root + '/') || !existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });
  if (mode === 'soak') {
    const seconds = Number(process.argv[3] ?? 28800);
    assert(Number.isInteger(seconds) && seconds >= 5 && seconds <= 86400);
    assert(existsSync('dist/world/index.html'), 'Execute npm run build antes do ensaio contínuo');
    await page.goto(origin + '/world/');
    await page.locator('main section canvas').first().waitFor({ state: 'visible' });
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    const file = out + '/soak-' + Date.now() + '.jsonl';
    const interval = Math.min(60000, seconds * 200);
    const warmup = Math.min(600000, seconds * 250);
    const started = Date.now();
    let initial,
      peak = 0,
      bloat = 0;
    const views = new Set();
    for (;;) {
      const elapsed = Date.now() - started;
      const values = Object.fromEntries(
        (await session.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
      );
      const live = await page.locator('main').evaluate(
        async (main) => {
          const canvases = [...main.querySelectorAll('section canvas')].filter(
            (c) => c.clientWidth && c.clientHeight,
          );
          const began = performance.now();
          await Promise.race([
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
            new Promise((_, reject) => setTimeout(() => reject(Error('Sem animação')), 5000)),
          ]);
          return {
            view: main.dataset.view,
            canvases: canvases.length,
            framesMs: Math.round(performance.now() - began),
          };
        },
        null,
        { timeout: 10000 },
      );
      const heap = Math.round(values.JSHeapUsedSize / 1048576);
      assert(Number.isFinite(heap));
      const sample = {
        elapsed,
        heapMiB: heap,
        nodes: values.Nodes,
        listeners: values.JSEventListeners,
        ...live,
        faults,
      };
      await appendFile(file, JSON.stringify(sample) + '\n');
      console.log(sample);
      views.add(live.view);
      peak = Math.max(peak, heap);
      if (elapsed >= warmup) initial ??= sample;
      bloat =
        initial &&
        (heap > initial.heapMiB + 192 ||
          sample.nodes > initial.nodes + 15000 ||
          sample.listeners > initial.listeners + 3000)
          ? bloat + 1
          : 0;
      assert(bloat < 4, 'Crescimento sustentado de memória, nós ou eventos');
      assert(live.canvases >= 1 && live.canvases <= 3, 'Quantidade inesperada de telas');
      assert.equal(faults.length, 0);
      if (elapsed >= seconds * 1000) break;
      await sleep(Math.min(interval, seconds * 1000 - elapsed));
    }
    if (seconds >= 180) assert(views.size > 1, 'Câmera automática sem cortes');
    console.log({ file, peakMiB: peak, views: views.size });
  } else {
    // Exercise the actual painter from source without rebuilding the application.
    const source = await build({
      entryPoints: ['src/domains/nexus/office/panorama90/scene.ts'],
      write: false,
      bundle: true,
      format: 'iife',
      globalName: 'hubScene',
      define: { 'process.env.NODE_ENV': '"production"' },
    });
    await page.goto(origin);
    await page.addScriptTag({ content: source.outputFiles[0].text });
    const actual = await page.evaluate(async () => {
      const canvas = document.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const now = Date.UTC(2027, 5, 23, 21, 30);
      const frame = window.hubScene.createScene();
      const state = {
        watchOnly: true,
        working: 0,
        sales: 0,
        agents: 84,
        niches: 0,
        products: 0,
        visual: { level: 4, signs: [[], [], [], []], crowd: 10, events: {} },
        weather: {
          sunrise: now - 43200000,
          sunset: now - 900000,
          clouds: 0.62,
          rain: true,
          rainRate: 2,
          updated: now,
        },
      };
      const draw = () => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#091d32';
        ctx.fillRect(0, 0, 960, 540);
        ctx.setTransform(0.56, 0, 0, 0.56, 480, 280);
        ctx.imageSmoothingEnabled = false;
        frame(ctx, state, now, 0, true);
      };
      draw();
      const image = new Image();
      image.src = '/hub-central.svg';
      await image.decode();
      await document.fonts.ready;
      draw();
      return canvas.toDataURL();
    });
    const reference = 'tests/city17.png';
    const png = Buffer.from(actual.split(',')[1], 'base64');
    await writeFile(out + '/actual.png', png);
    if (mode === 'baseline') {
      assert(!process.env.CI, 'Não gere referência em CI');
      await writeFile(reference, png);
    } else {
      const expected = 'data:image/png;base64,' + (await readFile(reference)).toString('base64');
      const ratio = await page.evaluate(async (src) => {
        const canvas = document.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        const pixels = () => ctx.getImageData(0, 0, 960, 540).data;
        const actual = pixels();
        const image = new Image();
        image.src = src;
        await image.decode();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(image, 0, 0);
        const expected = pixels();
        let changed = 0;
        for (let i = 0; i < actual.length; i += 4)
          if (Math.max(...[0, 1, 2].map((k) => Math.abs(actual[i + k] - expected[i + k]))) > 20) changed++;
        return changed / (960 * 540);
      }, expected);
      console.log({ ratio, chromium: browser.version() });
      assert(ratio <= 0.003, 'Regressão visual na cidade. Confira test-results/tv17/actual.png');
    }
    assert.deepEqual(faults, []);
  }
} finally {
  await browser.close();
}

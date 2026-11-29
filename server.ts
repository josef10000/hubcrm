import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readdirSync } from 'node:fs';
import dotenv from 'dotenv';
import vercelConfig from './vercel.json';

const root = path.dirname(fileURLToPath(import.meta.url));
const apiDirectory = path.join(root, 'api');
dotenv.config({ path: path.join(root, '.env.local') });

const handlers = new Map(
  readdirSync(apiDirectory, { withFileTypes: true })
    .filter(entry => entry.isFile() && /^[a-z][a-z0-9_]*\.ts$/.test(entry.name))
    .map(entry => [`/api/${entry.name.slice(0, -3)}`, path.join(apiDirectory, entry.name)]),
);

async function invokeHandler(handlerPath: string, req: Request, res: Response) {
  try {
    const { default: handler } = await import(pathToFileURL(handlerPath).href);
    if (typeof handler !== 'function') {
      return res.status(500).json({ error: 'API indisponível' });
    }
    return await handler(req, res);
  } catch (error) {
    console.error(`[API] Falha na rota ${req.path}`, error);
    return res.status(500).json({ error: 'Falha ao processar a solicitação' });
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 4173);

  app.use(express.json());

  // As mesmas rotas públicas são usadas pelo Express local e pelo Vercel.
  for (const rewrite of vercelConfig.rewrites) {
    if (!rewrite.source.startsWith('/api/')) continue;
    const target = new URL(rewrite.destination, 'http://localhost');
    const handlerPath = handlers.get(target.pathname);
    if (!handlerPath) throw new Error(`Destino da API não encontrado: ${target.pathname}`);
    app.all(rewrite.source, (req, res) => {
      for (const [key, value] of target.searchParams) {
        req.query[key] = value.startsWith(':') ? req.params[value.slice(1)] : value;
      }
      return invokeHandler(handlerPath, req, res);
    });
  }

  for (const [route, handlerPath] of handlers) {
    app.all(route, (req, res) => invokeHandler(handlerPath, req, res));
  }

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota da API não encontrada' }));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      root,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(root, 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.listen(port, '127.0.0.1', () => {
    console.log(`Hub Central em http://localhost:${port}`);
  });
}

void startServer().catch(error => {
  console.error('[Hub Central] Falha ao iniciar', error);
  process.exitCode = 1;
});

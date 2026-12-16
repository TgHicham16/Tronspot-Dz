/**
 * Transport Dz Express + Vite Full-Stack Entry Point (`server.ts`)
 *
 * Mounts modular API routers (`/api/health`, `/api/kyc/*`) and serves the React SPA
 * via Vite middleware in development or static `dist/` in production.
 */
import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { kycRouter } from './src/server/routes/kycRoutes';
import { scannerRouter } from './src/server/routes/scannerRoutes';
import { securityRouter } from './src/server/routes/securityRoutes';
import { securityHeadersMiddleware } from './src/server/middleware/securityHeaders';
import { startScannerTgMonitor } from './src/server/scannerTg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);

  // Start Scanner TG periodic security monitoring bot (runs on boot + every 5 minutes)
  startScannerTgMonitor(__dirname);

  // Health & Modular API Routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'transport-dz', beta: true, scanner: 'Scanner TG' });
  });
  app.use('/api/kyc', kycRouter);
  app.use('/api/scanner-tg', scannerRouter);
  app.use('/api/security', securityRouter);

  // SPA Middleware (Dev) or Static Bundle (Prod)
  if (!IS_PROD) {
    // HMR is disabled in AI Studio preview; serve a lightweight zero-WebSocket /@vite/client
    // module (supporting CSS updateStyle/removeStyle + createHotContext) so the browser never
    // attempts an unreachable wss://<host>:24678 connection behind Cloud Run HTTPS proxies.
    process.env.DISABLE_HMR = 'true';
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
`);
    });

    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Transport Dz server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Health & Modular API Routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'transport-dz' });
  });
  app.use('/api/kyc', kycRouter);

  // SPA Middleware (Dev) or Static Bundle (Prod)
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

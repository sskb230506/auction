import http from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { config, isOriginAllowed } from './config.js';
import { prisma } from './db.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { captainRouter } from './routes/captain.js';
import { adminRouter } from './routes/admin.js';
import { setupSocketServer } from './socket/index.js';
import { auctionEngine, AuctionError } from './services/auctionEngine.js';

export function createApp() {
  const app = express();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api', publicRouter);
  app.use('/api/captain', captainRouter);
  app.use('/api/admin', adminRouter);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AuctionError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }

    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === 'P2002'
    ) {
      res.status(409).json({ error: 'Duplicate record: unique constraint violated' });
      return;
    }

    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);
  setupSocketServer(httpServer);

  await auctionEngine.initializeOnStartup();

  httpServer.listen(config.port, () => {
    console.log(`Cricket Auction server running on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    console.log('Shutting down server...');
    httpServer.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

import { fileURLToPath, pathToFileURL } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const entryFile = process.argv[1] ? pathToFileURL(process.argv[1]).pathname : '';
const isDirectRun =
  process.argv[1] &&
  (import.meta.url === pathToFileURL(process.argv[1]).href ||
    (process.platform === 'win32' &&
      currentFile.toLowerCase() === process.argv[1].toLowerCase()) ||
    entryFile.toLowerCase() === fileURLToPath(import.meta.url).replace(/\\/g, '/').toLowerCase());

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}


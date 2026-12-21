import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const rawOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const exactAllowedOrigins = new Set([
  ...rawOrigins,
  'http://localhost:5173',
  'http://localhost:3000',
]);

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  if (rawOrigins.includes('*')) return true;
  const normalized = origin.trim().replace(/\/$/, '');
  if (exactAllowedOrigins.has(normalized)) return true;
  // Allow Vercel production and preview deployments
  if (/^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(normalized)) return true;
  return false;
}

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'cricket-auction-dev-secret-change-me',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl:
    process.env.DATABASE_URL ||
    'mongodb://127.0.0.1:27017/cricket_auction?replicaSet=rs0',
};

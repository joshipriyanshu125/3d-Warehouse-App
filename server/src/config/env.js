import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function cleanEnv(value, fallback = '') {
  if (value == null) return fallback;
  const trimmed = String(value).trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  return trimmed || fallback;
}

export const env = {
  nodeEnv: cleanEnv(process.env.NODE_ENV, 'development'),
  port: Number(cleanEnv(process.env.PORT, '5000')),
  clientUrl: cleanEnv(process.env.CLIENT_URL, 'http://localhost:5173'),
  mongoUri: cleanEnv(process.env.MONGO_URI, ''),
  mongoDbName: cleanEnv(process.env.MONGO_DB_NAME, 'waretrack'),
  accessSecret: cleanEnv(process.env.JWT_ACCESS_SECRET, 'dev-access-secret'),
  refreshSecret: cleanEnv(process.env.JWT_REFRESH_SECRET, 'dev-refresh-secret'),
  accessTtl: cleanEnv(process.env.ACCESS_TOKEN_TTL, '1h'),
  refreshTtl: cleanEnv(process.env.REFRESH_TOKEN_TTL, '7d'),
  simulation: cleanEnv(process.env.SIMULATION, 'true') !== 'false',
};

export const isProduction = env.nodeEnv === 'production';

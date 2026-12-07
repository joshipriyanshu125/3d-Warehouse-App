import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri, {
      dbName: env.mongoDbName,
      serverSelectionTimeoutMS: 15000,
    });
    console.log('[db] Connected to MongoDB Atlas / external MongoDB.');
    return;
  }

  if (env.nodeEnv === 'production') {
    throw new Error('MONGO_URI is required when NODE_ENV=production.');
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: env.mongoDbName },
  });
  await mongoose.connect(memoryServer.getUri(), { dbName: env.mongoDbName });
  console.log('[db] MONGO_URI is blank — using in-memory MongoDB for development.');
  console.log('[db] Add your Atlas URI to server/.env to persist data.');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function usingMemoryDB() {
  return Boolean(memoryServer);
}

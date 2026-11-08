import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri, {
      dbName: process.env.MONGO_DB_NAME || 'waretrack',
      serverSelectionTimeoutMS: 15000,
    });
    console.log('[db] Connected to MongoDB Atlas / external MongoDB.');
    return;
  }

  if (env.nodeEnv === 'production') {
    throw new Error('MONGO_URI is required when NODE_ENV=production.');
  }

  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'waretrack' },
  });
  await mongoose.connect(memoryServer.getUri(), { dbName: 'waretrack' });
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

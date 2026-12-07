import { resetStore } from '../store/memory.js';

export async function connectDB() {
  console.log('[db] Running with built-in in-memory store (no external database required).');
}

export async function disconnectDB() {
  resetStore();
}

export function usingMemoryDB() {
  return true;
}

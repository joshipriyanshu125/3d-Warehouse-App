import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seed.js';

async function run() {
  await connectDB();
  const result = await seedDatabase({ force: true });
  console.log('[seed] Done (in-memory store):', result);
  await disconnectDB();
}

run().catch((error) => {
  console.error('[seed] Failed:', error);
  process.exit(1);
});

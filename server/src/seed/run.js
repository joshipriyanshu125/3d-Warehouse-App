import { connectDB, disconnectDB, usingMemoryDB } from '../config/db.js';
import { seedDatabase } from './seed.js';

async function run() {
  await connectDB();

  if (usingMemoryDB()) {
    console.warn(
      '[seed] MONGO_URI is blank, so this seeds a temporary in-memory database that disappears when the process exits.'
    );
    console.warn('[seed] Add your Atlas URI to server/.env to persist the seed.');
  }

  const result = await seedDatabase({ force: true });
  console.log('[seed] Done:', result);
  await disconnectDB();
}

run().catch((error) => {
  console.error('[seed] Failed:', error);
  process.exit(1);
});

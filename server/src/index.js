import http from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabase } from './seed/seed.js';
import { initSocket } from './realtime/socket.js';
import { startSimulation } from './realtime/simulation.js';

async function main() {
  await connectDB();

  const seeded = await seedDatabase();
  if (seeded.skipped) {
    console.log('[seed] Existing dataset found — skipping seed.');
  } else {
    console.log(
      `[seed] Created ${seeded.sites} sites, ${seeded.trucks} trucks, ${seeded.shipments} shipments, ${seeded.inventory} inventory items.`
    );
  }

  const server = http.createServer(app);
  const io = initSocket(server);
  app.set('io', io);

  const stopSimulation = startSimulation(io);

  server.listen(env.port, () => {
    console.log(`[api] WareTrack API listening on http://localhost:${env.port}`);
    console.log(`[api] Client origin: ${env.clientUrl}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received — shutting down.`);
    stopSimulation();
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  console.error('[api] Failed to start:', error);
  console.error(`[api] Startup error (${error?.name || 'Error'}): ${error?.message || String(error)}`);
  if (error?.name === 'MongooseServerSelectionError') {
    console.error('[api] Hint: Allow Render IPs (0.0.0.0/0) in MongoDB Atlas Network Access and verify MONGO_URI.');
  }
  process.exit(1);
});

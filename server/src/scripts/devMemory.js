import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from './seed.js';

/**
 * Convenience local preview server powered by an ephemeral in-memory MongoDB instance.
 * Use `npm run dev` with MONGODB_URI set for persistent MongoDB / Atlas usage.
 */
async function start() {
  console.log('[SharePlate] Starting ephemeral in-memory MongoDB...');
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('shareplate');

  await connectDB(uri);
  const seedResult = await seedDatabase({ reset: true });
  console.log('[SharePlate] Seeded in-memory database:', seedResult);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[SharePlate] API (in-memory mode) running at http://localhost:${env.port}`);
    console.log('[SharePlate] Demo accounts (password: SharePlate123):');
    console.log('   Donor:     donor@shareplate.demo');
    console.log('   Recipient: recipient@shareplate.demo');
    console.log('   Both:      volunteer@shareplate.demo');
  });

  const shutdown = async () => {
    console.log('\n[SharePlate] Stopping in-memory server...');
    server.close(async () => {
      await disconnectDB();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[SharePlate] Failed to start in-memory server:', err);
  process.exit(1);
});

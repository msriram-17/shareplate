import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  try {
    await connectDB(env.mongodbUri);
    console.log(`[SharePlate] Connected to MongoDB`);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`[SharePlate] API running at http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[SharePlate] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[SharePlate] Failed to start server:', err.message);
    process.exit(1);
  }
}

bootstrap();

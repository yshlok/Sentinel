import { env } from './config/env.js';
import { connectWithFallback } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seedData.js';

async function start() {
  const dbStatus = await connectWithFallback(env.mongoUri, {
    allowFallback: env.allowMemoryFallback
  });

  if (dbStatus.mode === 'memory') {
    console.warn('MongoDB Atlas unreachable; running on local fallback database.');
    console.warn('Reason:', dbStatus.warning);
    console.warn('To use Atlas from dynamic IPs, allow 0.0.0.0/0 in Atlas Network Access.');
  }

  await seedDatabase(false);
  const app = createApp({ dbMode: dbStatus.mode, dbWarning: dbStatus.warning });
  app.listen(env.port, () => {
    console.log(`Sentinel API listening on port ${env.port} (${dbStatus.mode})`);
  });
}

start().catch((err) => {
  console.error('Failed to start Sentinel API:', err.message);
  process.exit(1);
});

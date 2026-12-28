import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seedData.js';

async function start() {
  await connectDatabase(env.mongoUri);
  await seedDatabase(false);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Sentinel API listening on port ${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Sentinel API:', err.message);
  process.exit(1);
});

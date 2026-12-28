import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

async function main() {
  await connectDatabase(env.mongoUri);
  const result = await seedDatabase(true);
  console.log('Seed complete:', result);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

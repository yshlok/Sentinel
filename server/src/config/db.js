import mongoose from 'mongoose';

let activeMemoryServer = null;

async function defaultMemoryFactory() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  return MongoMemoryServer.create();
}

export async function connectDatabase(uri, options = {}) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 6000,
    ...options
  });
  return mongoose.connection;
}

export async function connectWithFallback(uri, options = {}) {
  const allowFallback = Boolean(options.allowFallback);
  const connectFn = options.connectFn || ((targetUri, opts) => mongoose.connect(targetUri, opts));
  const memoryFactory = options.memoryFactory || defaultMemoryFactory;
  const connectOpts = { serverSelectionTimeoutMS: 6000 };

  if (uri) {
    try {
      await connectFn(uri, connectOpts);
      return { mode: 'atlas', warning: '' };
    } catch (err) {
      if (!allowFallback) {
        throw err;
      }
      activeMemoryServer = await memoryFactory();
      await connectFn(activeMemoryServer.getUri(), connectOpts);
      return { mode: 'memory', warning: err.message };
    }
  }

  if (!allowFallback) {
    throw new Error('MONGODB_URI is not configured');
  }

  activeMemoryServer = await memoryFactory();
  await connectFn(activeMemoryServer.getUri(), connectOpts);
  return { mode: 'memory', warning: 'MONGODB_URI is not configured' };
}

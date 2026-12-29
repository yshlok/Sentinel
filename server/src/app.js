import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import ruleRoutes from './routes/ruleRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

export function createApp(meta = {}) {
  const app = express();

  app.locals.dbMode = meta.dbMode || 'atlas';
  app.locals.dbWarning = meta.dbWarning || '';

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'sentinel-api',
      database: app.locals.dbMode,
      warning: app.locals.dbWarning
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/rules', ruleRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

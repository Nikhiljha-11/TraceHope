import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import caseRoutes from './routes/caseRoutes.js';
import sightingRoutes from './routes/sightingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import policeRoutes from './routes/policeRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Creates the Express application with security middleware, rate limiting,
 * and all TraceHope REST API routes.
 */
export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = String(
    process.env.CLIENT_URL || 'http://localhost:5173'
  )
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS policy.'));
      },
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Try again later.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);

  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'TraceHope API Server',
      message: 'Backend is running. Open the TraceHope website at http://localhost:5173',
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'tracehope-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/cases', caseRoutes);
  app.use('/api/sightings', sightingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/police', policeRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(errorHandler);
  return app;
}

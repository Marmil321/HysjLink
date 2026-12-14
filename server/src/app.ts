import express from 'express';
import type { Express, Router } from 'express';
import { createErrorMiddleware } from './middleware/errorMiddleware.js';

const MAX_REQUEST_BODY_SIZE = '32kb';
const SECRETS_PATH = '/api/secrets';

export function createApp(
  secretRoutes: Router,
  clientAppRoutes: Router,
  trustedProxyHops: number,
): Express {
  const app = express();
  app.set('trust proxy', trustedProxyHops);
  app.use(express.json({ limit: MAX_REQUEST_BODY_SIZE }));
  app.use(SECRETS_PATH, secretRoutes);
  app.use(clientAppRoutes);
  app.use(createErrorMiddleware());
  return app;
}

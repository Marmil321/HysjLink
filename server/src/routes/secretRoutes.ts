import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { SecretController } from '../types/secret.js';
import { isUuid } from '../utils/uuid.js';

export function createSecretRoutes(
  secretController: SecretController,
  rateLimitMiddleware: RequestHandler,
): Router {
  const router = Router();
  router.use(rateLimitMiddleware);
  router.param('id', (_req, res, next, id: string) => (isUuid(id) ? next() : res.sendStatus(404)));
  router.use('/:id', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.post('/', secretController.createSecret);
  router.get('/:id', secretController.getSecretStatus);
  router.get('/:id/availability', secretController.checkSecretAvailability);
  router.post('/:id/views', secretController.viewSecret);
  router.post('/:id/revocations', secretController.revokeSecret);
  return router;
}

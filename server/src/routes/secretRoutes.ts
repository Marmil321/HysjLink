import { Router } from 'express';
import type { SecretController } from '../types/secret.js';

export function createSecretRoutes(secretController: SecretController): Router {
  const router = Router();
  router.post('/', secretController.createSecret);
  router.get('/:id', secretController.viewSecret);
  return router;
}

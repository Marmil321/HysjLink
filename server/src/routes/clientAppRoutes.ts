import { join } from 'node:path';
import express, { Router } from 'express';

const INDEX_HTML_FILE = 'index.html';
const NON_API_PATH_PATTERN = /^\/(?!api(?:\/|$))/;

export function createClientAppRoutes(clientDistDir: string): Router {
  const router = Router();
  router.use(express.static(clientDistDir));
  router.get(NON_API_PATH_PATTERN, (_req, res) => {
    res.sendFile(join(clientDistDir, INDEX_HTML_FILE));
  });
  return router;
}

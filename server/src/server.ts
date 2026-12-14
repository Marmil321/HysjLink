import { resolve } from 'node:path';
import { createApp } from './app.js';
import { loadServerConfig } from './config/serverConfig.js';
import { createSecretController } from './controllers/secretController.js';
import { createPool } from './db/pool.js';
import { startExpiredSecretCleanupJob } from './jobs/expiredSecretCleanupJob.js';
import { createRateLimitMiddleware } from './middleware/rateLimitMiddleware.js';
import { createSecretRepository } from './repositories/secretRepository.js';
import { createClientAppRoutes } from './routes/clientAppRoutes.js';
import { createSecretRoutes } from './routes/secretRoutes.js';
import { createEncryptionService } from './services/encryptionService.js';
import { createPassphraseService } from './services/passphraseService.js';
import { createSecretService } from './services/secretService.js';

const CLIENT_DIST_DIR = resolve('client', 'dist');

const { databaseUrl, encryptionKey, port, trustedProxyHops } = loadServerConfig(process.env);

const encryptionService = createEncryptionService(encryptionKey);
const secretService = createSecretService({
  secretRepository: createSecretRepository(createPool(databaseUrl)),
  encryptionService,
  passphraseService: createPassphraseService(encryptionService),
});

const secretRoutes = createSecretRoutes(
  createSecretController(secretService),
  createRateLimitMiddleware(),
);

createApp(secretRoutes, createClientAppRoutes(CLIENT_DIST_DIR), trustedProxyHops).listen(
  port,
  (error) => {
    if (error) {
      throw error;
    }
    process.stdout.write(`HysjLink API listening on http://localhost:${port}\n`);
  },
);

startExpiredSecretCleanupJob(secretService);

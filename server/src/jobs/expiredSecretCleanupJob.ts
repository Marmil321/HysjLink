import type { SecretService } from '../types/secret.js';
import { describeError } from '../utils/describeError.js';

const CLEANUP_INTERVAL_MILLISECONDS = 60_000;

export function startExpiredSecretCleanupJob(secretService: SecretService): NodeJS.Timeout {
  async function deleteUnavailableSecrets() {
    try {
      await secretService.deleteUnavailableSecrets();
    } catch (error) {
      console.error('Expired secret cleanup failed:', describeError(error));
    }
  }

  void deleteUnavailableSecrets();
  return setInterval(deleteUnavailableSecrets, CLEANUP_INTERVAL_MILLISECONDS);
}

import type { SecretService } from '../types/secret.js';

const CLEANUP_INTERVAL_MILLISECONDS = 60_000;

export function startExpiredSecretCleanupJob(secretService: SecretService): NodeJS.Timeout {
  async function deleteExpiredSecrets() {
    try {
      await secretService.deleteExpiredSecrets();
    } catch (error) {
      console.error('Expired secret cleanup failed', error);
    }
  }

  void deleteExpiredSecrets();
  return setInterval(deleteExpiredSecrets, CLEANUP_INTERVAL_MILLISECONDS);
}

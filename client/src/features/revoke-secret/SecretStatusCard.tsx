import type { SecretStatusResponseDto } from '../../../../shared/src/secretDto';
import { Card } from '../../components/Card';
import { formatExpiry } from '../../utils/formatExpiry';
import styles from './SecretStatusCard.module.css';

type SecretStatusCardProps = {
  secretStatus: SecretStatusResponseDto;
};

export function SecretStatusCard({ secretStatus }: SecretStatusCardProps) {
  const { maxViews, remainingViews, expiresAt, hasIpLock } = secretStatus;

  return (
    <Card>
      <div className={styles.header}>
        <h2 className={styles.heading}>Status</h2>
        <span className={styles.badge}>Active</span>
      </div>
      <dl className={styles.details}>
        <div className={styles.row}>
          <dt className={styles.label}>Views left</dt>
          <dd className={styles.value}>
            {remainingViews} of {maxViews}
          </dd>
        </div>
        <div className={styles.row}>
          <dt className={styles.label}>Deleted after</dt>
          <dd className={styles.value}>{formatExpiry(expiresAt)}</dd>
        </div>
        <div className={styles.row}>
          <dt className={styles.label}>IP lock</dt>
          <dd className={styles.value}>{hasIpLock ? 'On' : 'Off'}</dd>
        </div>
      </dl>
    </Card>
  );
}

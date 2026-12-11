import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorField } from '../components/ErrorField';
import { PageLayout } from '../components/PageLayout';
import { revokeSecret } from '../utils/secretApi';
import styles from './RevokeSecretPage.module.css';

export function RevokeSecretPage() {
  const { id = '' } = useParams();
  const revokeKey = useLocation().hash.slice(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [isRevoked, setIsRevoked] = useState(false);
  const [failureMessage, setFailureMessage] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  useEffect(() => {
    if (isRevoked) {
      headingRef.current?.focus();
    }
  }, [isRevoked]);

  async function handleRevoke() {
    setFailureMessage('');
    setIsRevoking(true);
    const result = await revokeSecret(id, revokeKey);
    setIsRevoking(false);

    if (result.status === 'revoked') {
      setIsRevoked(true);
    } else {
      setFailureMessage(result.message);
    }
  }

  return (
    <PageLayout title="Revoke a secret">
      <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>
        {isRevoked ? 'Secret revoked' : 'Revoke this secret'}
      </h1>
      {isRevoked ? (
        <p className={styles.deletedMessage}>
          <span aria-hidden="true">✓</span> Deleted. That link won’t open anymore.
        </p>
      ) : (
        <Card heading="Delete this secret now?" variant="danger">
          <p className={styles.warning}>
            The link will stop working right away. This can’t be undone.
          </p>
          <Button
            variant="danger"
            className={styles.revokeButton}
            disabled={isRevoking}
            onClick={handleRevoke}
          >
            {isRevoking ? 'Deleting…' : 'Yes, delete it'}
          </Button>
          {failureMessage && <ErrorField role="alert">{failureMessage}</ErrorField>}
        </Card>
      )}
    </PageLayout>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import type { SecretStatusResponseDto } from '../../../shared/src/secretDto';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorField } from '../components/ErrorField';
import { PageLayout } from '../components/PageLayout';
import { SecretStatusCard } from '../features/revoke-secret/SecretStatusCard';
import { useSecretRequest } from '../hooks/useSecretRequest';
import { getSecretStatus, revokeSecret, type SecretStatusResult } from '../utils/secretApi';
import { NotFoundPage } from './NotFoundPage';
import styles from './RevokeSecretPage.module.css';

type ReadyState = {
  status: 'ready';
  secretStatus: SecretStatusResponseDto;
  isRevoking: boolean;
  failureMessage: string;
};

type RevokePageState =
  | { status: 'loading' }
  | { status: 'loadFailed'; message: string }
  | ReadyState
  | { status: 'revoked' }
  | { status: 'notFound' };

function createReadyState(secretStatus: SecretStatusResponseDto): ReadyState {
  return { status: 'ready', secretStatus, isRevoking: false, failureMessage: '' };
}

function createLoadedState(result: SecretStatusResult): RevokePageState {
  if (result.status === 'found') {
    return createReadyState(result.secretStatus);
  }
  if (result.status === 'failed') {
    return { status: 'loadFailed', message: result.message };
  }
  return result;
}

export function RevokeSecretPage() {
  const { id = '' } = useParams();
  const revokeKey = useLocation().hash.slice(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [pageState, setPageState] = useState<RevokePageState>({ status: 'loading' });
  const isRevoked = pageState.status === 'revoked';

  const loadPageState = useCallback(
    () => getSecretStatus(id, revokeKey).then(createLoadedState),
    [id, revokeKey],
  );
  useSecretRequest(loadPageState, setPageState);

  useEffect(() => {
    if (isRevoked) {
      headingRef.current?.focus();
    }
  }, [isRevoked]);

  async function handleRevoke(secretStatus: SecretStatusResponseDto) {
    const readyState = createReadyState(secretStatus);
    setPageState({ ...readyState, isRevoking: true });
    const result = await revokeSecret(id, revokeKey);

    if (result.status === 'failed') {
      setPageState({ ...readyState, failureMessage: result.message });
    } else {
      setPageState(result);
    }
  }

  if (pageState.status === 'notFound') {
    return <NotFoundPage />;
  }

  return (
    <PageLayout title="Revoke a secret">
      <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>
        {isRevoked ? 'Secret revoked' : 'Your shared secret'}
      </h1>
      {isRevoked && (
        <p className={styles.deletedMessage}>
          <span aria-hidden="true">✓</span> Deleted. That link won’t open anymore.
        </p>
      )}
      {pageState.status === 'loadFailed' && (
        <ErrorField role="alert">{pageState.message}</ErrorField>
      )}
      {pageState.status === 'ready' && (
        <>
          <SecretStatusCard secretStatus={pageState.secretStatus} />
          <Card heading="Delete this secret now?" variant="danger">
            <p className={styles.warning}>
              The link will stop working right away. This can’t be undone.
            </p>
            <Button
              variant="danger"
              className={styles.revokeButton}
              disabled={pageState.isRevoking}
              onClick={() => handleRevoke(pageState.secretStatus)}
            >
              {pageState.isRevoking ? 'Deleting…' : 'Yes, delete it'}
            </Button>
            {pageState.failureMessage && (
              <ErrorField role="alert">{pageState.failureMessage}</ErrorField>
            )}
          </Card>
        </>
      )}
    </PageLayout>
  );
}

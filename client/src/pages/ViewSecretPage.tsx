import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { ViewSecretResponseDto } from '../../../shared/src/secretDto';
import { Button } from '../components/Button';
import { ErrorField } from '../components/ErrorField';
import { PageLayout } from '../components/PageLayout';
import { PassphrasePrompt } from '../features/view-secret/PassphrasePrompt';
import { RevealedSecret } from '../features/view-secret/RevealedSecret';
import { useSecretRequest } from '../hooks/useSecretRequest';
import {
  checkSecretAvailability,
  viewSecret,
  type SecretAvailabilityResult,
} from '../utils/secretApi';
import { NotFoundPage } from './NotFoundPage';
import styles from './ViewSecretPage.module.css';

const WRONG_PASSPHRASE_ERROR = 'That didn’t match. Check the passphrase and try again.';

type ReadyState = {
  status: 'ready';
  hasPassphrase: boolean;
  isOpening: boolean;
  passphraseError: string;
  failureMessage: string;
};

type ViewPageState =
  | { status: 'loading' }
  | { status: 'loadFailed'; message: string }
  | ReadyState
  | { status: 'revealed'; secret: ViewSecretResponseDto }
  | { status: 'notFound' };

function createReadyState(hasPassphrase: boolean): ReadyState {
  return {
    status: 'ready',
    hasPassphrase,
    isOpening: false,
    passphraseError: '',
    failureMessage: '',
  };
}

function createLoadedState(result: SecretAvailabilityResult): ViewPageState {
  if (result.status === 'available') {
    return createReadyState(result.hasPassphrase);
  }
  if (result.status === 'failed') {
    return { status: 'loadFailed', message: result.message };
  }
  return result;
}

export function ViewSecretPage() {
  const { id = '' } = useParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [pageState, setPageState] = useState<ViewPageState>({ status: 'loading' });
  const isRevealed = pageState.status === 'revealed';

  const loadPageState = useCallback(
    () => checkSecretAvailability(id).then(createLoadedState),
    [id],
  );
  useSecretRequest(loadPageState, setPageState);

  useEffect(() => {
    if (isRevealed) {
      headingRef.current?.focus();
    }
  }, [isRevealed]);

  async function openSecret(passphrase: string | null) {
    const readyState = createReadyState(passphrase !== null);
    setPageState({ ...readyState, isOpening: true });
    const result = await viewSecret(id, passphrase);

    if (result.status === 'viewed') {
      setPageState({ status: 'revealed', secret: result.secret });
    } else if (result.status === 'wrongPassphrase') {
      setPageState({ ...readyState, passphraseError: WRONG_PASSPHRASE_ERROR });
    } else if (result.status === 'failed') {
      setPageState({ ...readyState, failureMessage: result.message });
    } else {
      setPageState(result);
    }
  }

  if (pageState.status === 'notFound') {
    return <NotFoundPage />;
  }

  if (pageState.status === 'loading') {
    return <PageLayout title="Open a secret" hasShareLink={false} />;
  }

  if (pageState.status === 'ready' && pageState.hasPassphrase) {
    return (
      <PageLayout title="Open a secret" hasShareLink={false}>
        <PassphrasePrompt
          isOpening={pageState.isOpening}
          passphraseError={pageState.passphraseError}
          failureMessage={pageState.failureMessage}
          onSubmit={openSecret}
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Open a secret" hasShareLink={false}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>
        {isRevealed ? 'Here’s your secret' : 'Someone shared a secret with you'}
      </h1>
      {pageState.status === 'revealed' && <RevealedSecret secret={pageState.secret} />}
      {pageState.status === 'loadFailed' && (
        <ErrorField role="alert">{pageState.message}</ErrorField>
      )}
      {pageState.status === 'ready' && (
        <>
          <p className={styles.intro}>
            Opening it uses up one of its views. Open it when you are ready to copy it.
          </p>
          <Button
            variant="primary"
            className={styles.openButton}
            disabled={pageState.isOpening}
            onClick={() => openSecret(null)}
          >
            {pageState.isOpening ? 'Opening…' : 'Show secret'}
          </Button>
          {pageState.failureMessage && (
            <ErrorField role="alert">{pageState.failureMessage}</ErrorField>
          )}
        </>
      )}
    </PageLayout>
  );
}

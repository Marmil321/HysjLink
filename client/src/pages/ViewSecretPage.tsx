import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { ViewSecretResponseDto } from '../../../shared/src/secretDto';
import { Button } from '../components/Button';
import { ErrorField } from '../components/ErrorField';
import { PageLayout } from '../components/PageLayout';
import { PassphrasePrompt } from '../features/view-secret/PassphrasePrompt';
import { RevealedSecret } from '../features/view-secret/RevealedSecret';
import { checkSecretAvailability, viewSecret } from '../utils/secretApi';
import { NotFoundPage } from './NotFoundPage';
import styles from './ViewSecretPage.module.css';

const EMPTY_PASSPHRASE_ERROR = 'Enter the passphrase';
const WRONG_PASSPHRASE_ERROR = 'That didn’t match. Check the passphrase and try again.';

export function ViewSecretPage() {
  const { id = '' } = useParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [revealedSecret, setRevealedSecret] = useState<ViewSecretResponseDto | null>(null);
  const [failureMessage, setFailureMessage] = useState('');
  const [hasPassphrase, setHasPassphrase] = useState(false);
  const [passphraseError, setPassphraseError] = useState('');
  const [isOpening, setIsOpening] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    void checkSecretAvailability(id).then((result) => {
      if (!isCurrent) {
        return;
      }
      if (result.status === 'available') {
        setHasPassphrase(result.hasPassphrase);
      } else if (result.status === 'notFound') {
        setIsNotFound(true);
      } else {
        setFailureMessage(result.message);
      }
      setIsCheckingAvailability(false);
    });
    return () => {
      isCurrent = false;
    };
  }, [id]);

  useEffect(() => {
    if (revealedSecret) {
      headingRef.current?.focus();
    }
  }, [revealedSecret]);

  async function openSecret(passphrase: string | null) {
    setFailureMessage('');
    setPassphraseError('');
    setIsOpening(true);
    const result = await viewSecret(id, passphrase);
    setIsOpening(false);

    if (result.status === 'viewed') {
      setRevealedSecret(result.secret);
    } else if (result.status === 'wrongPassphrase') {
      setPassphraseError(WRONG_PASSPHRASE_ERROR);
    } else if (result.status === 'notFound') {
      setIsNotFound(true);
    } else {
      setFailureMessage(result.message);
    }
  }

  async function handlePassphraseSubmit(passphrase: string) {
    if (!passphrase) {
      setPassphraseError(EMPTY_PASSPHRASE_ERROR);
      return;
    }
    await openSecret(passphrase);
  }

  if (isNotFound) {
    return <NotFoundPage />;
  }

  if (isCheckingAvailability) {
    return <PageLayout title="Open a secret" hasShareLink={false} />;
  }

  if (hasPassphrase && !revealedSecret) {
    return (
      <PageLayout title="Open a secret" hasShareLink={false}>
        <PassphrasePrompt
          isOpening={isOpening}
          passphraseError={passphraseError}
          failureMessage={failureMessage}
          onSubmit={handlePassphraseSubmit}
        />
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Open a secret" hasShareLink={false}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>
        {revealedSecret ? 'Here’s your secret' : 'Someone shared a secret with you'}
      </h1>
      {revealedSecret ? (
        <RevealedSecret secret={revealedSecret} />
      ) : (
        <>
          <p className={styles.intro}>
            Opening it uses up one of its views. Open it when you are ready to copy it.
          </p>
          <Button
            variant="primary"
            className={styles.openButton}
            disabled={isOpening}
            onClick={() => openSecret(null)}
          >
            {isOpening ? 'Opening…' : 'Show secret'}
          </Button>
          {failureMessage && <ErrorField role="alert">{failureMessage}</ErrorField>}
        </>
      )}
    </PageLayout>
  );
}

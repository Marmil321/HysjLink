import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CreateSecretResponseDto } from '../../../shared/src/secretDto';
import { PageLayout } from '../components/PageLayout';
import { SecretForm } from '../features/share-secret/SecretForm';
import { SecretLinkCard } from '../features/share-secret/SecretLinkCard';
import { ShareSecretAside } from '../features/share-secret/ShareSecretAside';
import styles from './ShareSecretPage.module.css';

export function ShareSecretPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [createdSecret, setCreatedSecret] = useState<CreateSecretResponseDto | null>(null);

  function handleReset() {
    flushSync(() => setCreatedSecret(null));
    headingRef.current?.focus();
  }

  return (
    <PageLayout title="Share a secret" aside={<ShareSecretAside />}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>
        Share a secret safely
      </h1>
      <p className={styles.intro}>Paste it below and we’ll give you a link to send instead.</p>
      {createdSecret ? (
        <SecretLinkCard secret={createdSecret} onReset={handleReset} />
      ) : (
        <SecretForm onCreate={setCreatedSecret} />
      )}
    </PageLayout>
  );
}

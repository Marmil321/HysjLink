import { useState } from 'react';
import type { CreateSecretResponseDto } from '../../../shared/src/secretDto';
import { PageLayout } from '../components/PageLayout';
import { SecretForm } from '../features/share-secret/SecretForm';
import { SecretLinkCard } from '../features/share-secret/SecretLinkCard';
import { ShareSecretAside } from '../features/share-secret/ShareSecretAside';
import styles from './ShareSecretPage.module.css';

export function ShareSecretPage() {
  const [createdSecret, setCreatedSecret] = useState<CreateSecretResponseDto | null>(null);

  return (
    <PageLayout aside={<ShareSecretAside />}>
      <h1 className={styles.heading}>Share a secret safely</h1>
      <p className={styles.intro}>Paste it below and we’ll give you a link to send instead.</p>
      {createdSecret ? (
        <SecretLinkCard secret={createdSecret} onReset={() => setCreatedSecret(null)} />
      ) : (
        <SecretForm onCreate={setCreatedSecret} />
      )}
    </PageLayout>
  );
}

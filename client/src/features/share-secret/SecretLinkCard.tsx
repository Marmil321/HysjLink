import { useEffect, useRef } from 'react';
import { generatePath } from 'react-router';
import type { CreateSecretResponseDto } from '../../../../shared/src/secretDto';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { CopyField } from '../../components/CopyField';
import { Notice } from '../../components/Notice';
import { ROUTE_PATHS } from '../../routePaths';
import styles from './SecretLinkCard.module.css';

const EXPIRY_FORMAT = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

type SecretLinkCardProps = {
  secret: CreateSecretResponseDto;
  onReset: () => void;
};

function describeViews(maxViews: number): string {
  return maxViews === 1 ? 'once' : `${maxViews} times`;
}

export function SecretLinkCard({ secret, onReset }: SecretLinkCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const secretPath = generatePath(ROUTE_PATHS.viewSecret, { id: secret.id });
  const secretUrl = new URL(secretPath, window.location.origin).href;
  const expiresAt = EXPIRY_FORMAT.format(new Date(secret.expiresAt));

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <Card heading="Your link is ready" focusHeadingRef={headingRef}>
      <CopyField
        label="Secret link"
        value={secretUrl}
        copyText="Copy link"
        buttonVariant="primary"
      />
      <p className={styles.summary}>
        It can be opened {describeViews(secret.maxViews)} and expires {expiresAt}.
      </p>
      <Notice>Copy the link now. It will not be shown again.</Notice>
      <Button className={styles.resetButton} onClick={onReset}>
        Share another secret
      </Button>
    </Card>
  );
}

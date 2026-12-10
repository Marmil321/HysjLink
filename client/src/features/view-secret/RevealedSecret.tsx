import { useRef } from 'react';
import type { ViewSecretResponseDto } from '../../../../shared/src/secretDto';
import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { TextAreaField } from '../../components/TextAreaField';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import styles from './RevealedSecret.module.css';

const MIN_ROWS = 3;
const MAX_ROWS = 12;

type RevealedSecretProps = {
  secret: ViewSecretResponseDto;
};

function countRows(content: string): number {
  const lineCount = content.split('\n').length;
  return Math.min(MAX_ROWS, Math.max(MIN_ROWS, lineCount));
}

function describeRemainingViews(remainingViews: number): string {
  if (remainingViews === 0) {
    return 'That was the last view, so the secret has now been deleted.';
  }
  const times = remainingViews === 1 ? 'time' : 'times';
  return `The link can be opened ${remainingViews} more ${times}.`;
}

export function RevealedSecret({ secret }: RevealedSecretProps) {
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const { isCopied, copy } = useCopyToClipboard(() => textAreaRef.current?.select());

  return (
    <div className={styles.revealedSecret}>
      <TextAreaField
        ref={textAreaRef}
        label="Secret"
        className={styles.value}
        value={secret.content}
        rows={countRows(secret.content)}
        spellCheck={false}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <Button variant="primary" className={styles.copyButton} onClick={() => copy(secret.content)}>
        {isCopied ? 'Copied' : 'Copy secret'}
      </Button>
      <span className={styles.announcement} aria-live="polite">
        {isCopied ? 'Secret copied' : ''}
      </span>
      <p className={styles.remainingViews}>{describeRemainingViews(secret.remainingViews)}</p>
      <Notice>
        Save it somewhere safe, like a password manager. Don’t paste it back into chat.
      </Notice>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Button, type ButtonVariant } from './Button';
import styles from './CopyField.module.css';

const COPIED_RESET_MS = 2000;

type CopyFieldProps = {
  label: string;
  value: string;
  copyText?: string;
  buttonVariant?: ButtonVariant;
};

export function CopyField({
  label,
  value,
  copyText = 'Copy',
  buttonVariant = 'secondary',
}: CopyFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timeoutId = setTimeout(() => setIsCopied(false), COPIED_RESET_MS);
    return () => clearTimeout(timeoutId);
  }, [isCopied]);

  function handleCopy() {
    navigator.clipboard.writeText(value).then(
      () => setIsCopied(true),
      () => inputRef.current?.select(),
    );
  }

  return (
    <div className={styles.copyField}>
      <input
        ref={inputRef}
        className={styles.value}
        value={value}
        aria-label={label}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <Button variant={buttonVariant} onClick={handleCopy}>
        {isCopied ? 'Copied' : copyText}
      </Button>
      <span className={styles.announcement} aria-live="polite">
        {isCopied ? `${label} copied` : ''}
      </span>
    </div>
  );
}

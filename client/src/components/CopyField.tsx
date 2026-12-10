import { useRef } from 'react';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { Button, type ButtonVariant } from './Button';
import styles from './CopyField.module.css';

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
  const { isCopied, copy } = useCopyToClipboard(() => inputRef.current?.select());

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
      <Button variant={buttonVariant} onClick={() => copy(value)}>
        {isCopied ? 'Copied' : copyText}
      </Button>
      <span className={styles.announcement} aria-live="polite">
        {isCopied ? `${label} copied` : ''}
      </span>
    </div>
  );
}

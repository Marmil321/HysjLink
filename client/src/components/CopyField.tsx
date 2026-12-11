import { useRef } from 'react';
import type { ButtonVariant } from './Button';
import { CopyButton } from './CopyButton';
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
      <CopyButton
        text={value}
        label={label}
        idleText={copyText}
        variant={buttonVariant}
        onCopyFailed={() => inputRef.current?.select()}
      />
    </div>
  );
}

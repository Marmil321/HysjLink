import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { ErrorField } from '../../components/ErrorField';
import { InputField } from '../../components/InputField';
import styles from './PassphrasePrompt.module.css';

const EMPTY_PASSPHRASE_ERROR = 'Enter the passphrase';

type PassphrasePromptProps = {
  isOpening: boolean;
  passphraseError: string;
  failureMessage: string;
  onSubmit: (passphrase: string) => void;
};

export function PassphrasePrompt({
  isOpening,
  passphraseError,
  failureMessage,
  onSubmit,
}: PassphrasePromptProps) {
  const passphraseInputRef = useRef<HTMLInputElement>(null);
  const [passphrase, setPassphrase] = useState('');
  const [emptyPassphraseError, setEmptyPassphraseError] = useState('');

  useEffect(() => {
    if (passphraseError) {
      passphraseInputRef.current?.focus();
    }
  }, [passphraseError]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passphrase) {
      setEmptyPassphraseError(EMPTY_PASSPHRASE_ERROR);
      passphraseInputRef.current?.focus();
      return;
    }
    setEmptyPassphraseError('');
    onSubmit(passphrase);
  }

  return (
    <form className={styles.prompt} onSubmit={handleSubmit} noValidate>
      <span className={styles.lockBadge}>
        <svg className={styles.lockIcon} viewBox="0 0 16 16" aria-hidden="true">
          <path className={styles.lockShackle} d="M5 7.5V5a3 3 0 0 1 6 0v2.5" />
          <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
        </svg>
      </span>
      <h1 className={styles.heading}>This one needs a passphrase</h1>
      <p className={styles.mutedText}>The sender should have shared it with you separately.</p>
      <InputField
        ref={passphraseInputRef}
        label="Passphrase"
        error={emptyPassphraseError || passphraseError}
        type="password"
        spellCheck={false}
        autoComplete="off"
        value={passphrase}
        onChange={(event) => setPassphrase(event.target.value)}
      />
      {failureMessage && <ErrorField role="alert">{failureMessage}</ErrorField>}
      <Button type="submit" variant="primary" disabled={isOpening}>
        {isOpening ? 'Opening…' : 'Open secret'}
      </Button>
      <p className={styles.mutedText}>Wrong tries don’t use a view.</p>
    </form>
  );
}

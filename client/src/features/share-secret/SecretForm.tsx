import { useState, type FormEvent } from 'react';
import type { CreateSecretErrors, CreateSecretResponseDto } from '../../../../shared/src/secretDto';
import {
  BYTES_PER_KILOBYTE,
  MAX_CONTENT_KILOBYTES,
  MAX_VIEW_LIMIT,
  MIN_VIEW_LIMIT,
  countContentBytes,
  validateCreateSecretRequest,
} from '../../../../shared/src/secretValidation';
import { Button } from '../../components/Button';
import { ErrorField } from '../../components/ErrorField';
import { InputField } from '../../components/InputField';
import { NumberStepper } from '../../components/NumberStepper';
import { TextAreaField } from '../../components/TextAreaField';
import { Toggle } from '../../components/Toggle';
import { createSecret } from '../../utils/secretApi';
import { ExpiryField } from './ExpiryField';
import { DEFAULT_EXPIRY, toExpiresInMinutes, type ExpirySelection } from './expirySelection';
import styles from './SecretForm.module.css';

const KILOBYTE_FORMAT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

type SecretFormProps = {
  onCreate: (secret: CreateSecretResponseDto) => void;
};

function formatContentSize(content: string): string {
  const kilobytes = countContentBytes(content) / BYTES_PER_KILOBYTE;
  return `${KILOBYTE_FORMAT.format(kilobytes)} / ${MAX_CONTENT_KILOBYTES} KB`;
}

export function SecretForm({ onCreate }: SecretFormProps) {
  const [content, setContent] = useState('');
  const [maxViews, setMaxViews] = useState(MIN_VIEW_LIMIT);
  const [expiry, setExpiry] = useState<ExpirySelection>(DEFAULT_EXPIRY);
  const [hasIpLock, setHasIpLock] = useState(false);
  const [allowedIp, setAllowedIp] = useState('');
  const [hasPassphrase, setHasPassphrase] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [errors, setErrors] = useState<CreateSecretErrors>({});
  const [failureMessage, setFailureMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailureMessage('');

    const validation = validateCreateSecretRequest({
      content,
      maxViews,
      expiresInMinutes: toExpiresInMinutes(expiry),
      allowedIp: hasIpLock ? allowedIp.trim() : null,
      passphrase: hasPassphrase ? passphrase : null,
    });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const result = await createSecret(validation.request);
    setIsSubmitting(false);

    if (result.status === 'created') {
      onCreate(result.secret);
    } else if (result.status === 'invalid') {
      setErrors(result.errors);
    } else {
      setFailureMessage(result.message);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextAreaField
        label="Your secret"
        placeholder="Paste an API key, password, token…"
        hint={formatContentSize(content)}
        error={errors.content}
        className={styles.secretInput}
        rows={8}
        spellCheck={false}
        autoComplete="off"
        value={content}
        onChange={(event) => setContent(event.target.value)}
      />

      <div className={styles.limits}>
        <NumberStepper
          label="How many times can it be opened?"
          hint={`up to ${MAX_VIEW_LIMIT}`}
          value={maxViews}
          min={MIN_VIEW_LIMIT}
          max={MAX_VIEW_LIMIT}
          onChange={setMaxViews}
        />

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Delete it after</legend>
          <ExpiryField value={expiry} error={errors.expiresInMinutes} onChange={setExpiry} />
        </fieldset>
      </div>

      <hr className={styles.divider} />

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          Extra protection <span className={styles.optional}>(optional)</span>
        </legend>
        <Toggle
          label="Only open from one IP address"
          checked={hasIpLock}
          onChange={(event) => setHasIpLock(event.target.checked)}
        />
        {hasIpLock && (
          <InputField
            label="Allowed IP address"
            hint="For example 203.0.113.7"
            error={errors.allowedIp}
            className={styles.secretInput}
            spellCheck={false}
            autoComplete="off"
            value={allowedIp}
            onChange={(event) => setAllowedIp(event.target.value)}
          />
        )}
        <Toggle
          label="Require a passphrase"
          checked={hasPassphrase}
          onChange={(event) => setHasPassphrase(event.target.checked)}
        />
        {hasPassphrase && (
          <InputField
            label="Passphrase"
            hint="Share it separately from the link, for example by phone"
            error={errors.passphrase}
            type="password"
            spellCheck={false}
            autoComplete="new-password"
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
          />
        )}
      </fieldset>

      {failureMessage && <ErrorField role="alert">{failureMessage}</ErrorField>}

      <Button
        type="submit"
        variant="primary"
        className={styles.submitButton}
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Creating link…' : 'Create link'}
      </Button>
    </form>
  );
}

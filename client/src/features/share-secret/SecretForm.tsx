import { useId, useState, type FormEvent } from 'react';
import type { CreateSecretErrors, CreateSecretResponseDto } from '../../../../shared/src/secretDto';
import {
  BYTES_PER_KILOBYTE,
  MAX_CONTENT_KILOBYTES,
  MAX_EXPIRY_MINUTES,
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
import styles from './SecretForm.module.css';

type ExpiryUnit = 'minutes' | 'hours' | 'days';

const MINUTES_PER_EXPIRY_UNIT: Record<ExpiryUnit, number> = {
  minutes: 1,
  hours: 60,
  days: 24 * 60,
};
const EXPIRY_UNITS = Object.keys(MINUTES_PER_EXPIRY_UNIT) as ExpiryUnit[];
const MAX_EXPIRY_DAYS = MAX_EXPIRY_MINUTES / MINUTES_PER_EXPIRY_UNIT.days;

const CUSTOM_EXPIRY = 'custom';
type ExpiryChoice = number | typeof CUSTOM_EXPIRY;

const EXPIRY_PRESETS = [
  { label: '1 hour', minutes: MINUTES_PER_EXPIRY_UNIT.hours },
  { label: '1 day', minutes: MINUTES_PER_EXPIRY_UNIT.days },
  { label: '7 days', minutes: 7 * MINUTES_PER_EXPIRY_UNIT.days },
];

const DEFAULT_EXPIRY: ExpiryChoice = MINUTES_PER_EXPIRY_UNIT.days;
const DEFAULT_CUSTOM_EXPIRY_AMOUNT = '1';
const DEFAULT_CUSTOM_EXPIRY_UNIT: ExpiryUnit = 'hours';

const KILOBYTE_FORMAT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

type SecretFormProps = {
  onCreate: (secret: CreateSecretResponseDto) => void;
};

function formatContentSize(content: string): string {
  const kilobytes = countContentBytes(content) / BYTES_PER_KILOBYTE;
  return `${KILOBYTE_FORMAT.format(kilobytes)} / ${MAX_CONTENT_KILOBYTES} KB`;
}

export function SecretForm({ onCreate }: SecretFormProps) {
  const expiryName = useId();
  const expiryUnitId = useId();
  const [content, setContent] = useState('');
  const [maxViews, setMaxViews] = useState(MIN_VIEW_LIMIT);
  const [expiry, setExpiry] = useState<ExpiryChoice>(DEFAULT_EXPIRY);
  const [customExpiryAmount, setCustomExpiryAmount] = useState(DEFAULT_CUSTOM_EXPIRY_AMOUNT);
  const [customExpiryUnit, setCustomExpiryUnit] = useState<ExpiryUnit>(DEFAULT_CUSTOM_EXPIRY_UNIT);
  const [hasIpLock, setHasIpLock] = useState(false);
  const [allowedIp, setAllowedIp] = useState('');
  const [errors, setErrors] = useState<CreateSecretErrors>({});
  const [failureMessage, setFailureMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isCustomExpiry = expiry === CUSTOM_EXPIRY;

  function getExpiresInMinutes(): number {
    if (isCustomExpiry) {
      return Number(customExpiryAmount) * MINUTES_PER_EXPIRY_UNIT[customExpiryUnit];
    }
    return expiry;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailureMessage('');

    const validation = validateCreateSecretRequest({
      content,
      maxViews,
      expiresInMinutes: getExpiresInMinutes(),
      allowedIp: hasIpLock ? allowedIp.trim() : null,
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
          <div className={styles.expiryChoices}>
            {EXPIRY_PRESETS.map(({ label, minutes }) => (
              <Toggle
                key={minutes}
                label={label}
                variant="pill"
                type="radio"
                name={expiryName}
                checked={expiry === minutes}
                onChange={() => setExpiry(minutes)}
              />
            ))}
            <Toggle
              label="Custom…"
              variant="pill"
              type="radio"
              name={expiryName}
              checked={isCustomExpiry}
              onChange={() => setExpiry(CUSTOM_EXPIRY)}
            />
          </div>
          {isCustomExpiry && (
            <div className={styles.customExpiry}>
              <InputField
                label="Amount"
                hint={`Up to ${MAX_EXPIRY_DAYS} days`}
                error={errors.expiresInMinutes}
                type="number"
                inputMode="numeric"
                min={1}
                value={customExpiryAmount}
                onChange={(event) => setCustomExpiryAmount(event.target.value)}
              />
              <div className={styles.unitField}>
                <label htmlFor={expiryUnitId} className={styles.unitLabel}>
                  Unit
                </label>
                <select
                  id={expiryUnitId}
                  className={styles.unitSelect}
                  value={customExpiryUnit}
                  onChange={(event) => setCustomExpiryUnit(event.target.value as ExpiryUnit)}
                >
                  {EXPIRY_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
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

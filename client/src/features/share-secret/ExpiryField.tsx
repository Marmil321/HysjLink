import { useId } from 'react';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { Toggle } from '../../components/Toggle';
import styles from './ExpiryField.module.css';
import {
  DEFAULT_CUSTOM_EXPIRY,
  EXPIRY_PRESETS,
  EXPIRY_UNITS,
  MAX_EXPIRY_DAYS,
  type ExpirySelection,
  type ExpiryUnit,
} from './expirySelection';

type ExpiryFieldProps = {
  value: ExpirySelection;
  error?: string;
  onChange: (selection: ExpirySelection) => void;
};

export function ExpiryField({ value, error, onChange }: ExpiryFieldProps) {
  const expiryName = useId();

  return (
    <>
      <div className={styles.expiryChoices}>
        {EXPIRY_PRESETS.map(({ label, minutes }) => (
          <Toggle
            key={minutes}
            label={label}
            variant="pill"
            type="radio"
            name={expiryName}
            checked={value.kind === 'preset' && value.minutes === minutes}
            onChange={() => onChange({ kind: 'preset', minutes })}
          />
        ))}
        <Toggle
          label="Custom…"
          variant="pill"
          type="radio"
          name={expiryName}
          checked={value.kind === 'custom'}
          onChange={() => onChange(DEFAULT_CUSTOM_EXPIRY)}
        />
      </div>
      {value.kind === 'custom' && (
        <div className={styles.customExpiry}>
          <InputField
            label="Amount"
            hint={`Up to ${MAX_EXPIRY_DAYS} days`}
            error={error}
            type="number"
            inputMode="numeric"
            min={1}
            value={value.amount}
            onChange={(event) => onChange({ ...value, amount: event.target.value })}
          />
          <SelectField
            label="Unit"
            value={value.unit}
            onChange={(event) => onChange({ ...value, unit: event.target.value as ExpiryUnit })}
          >
            {EXPIRY_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </SelectField>
        </div>
      )}
    </>
  );
}

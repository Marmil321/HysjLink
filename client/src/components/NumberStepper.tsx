import { useState } from 'react';
import { useFieldIds } from '../hooks/useFieldIds';
import styles from './NumberStepper.module.css';

type NumberStepperProps = {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

export function NumberStepper({ label, hint, value, min, max, onChange }: NumberStepperProps) {
  const { fieldId, hintId, describedBy } = useFieldIds({ hint });
  const [draft, setDraft] = useState(String(value));

  function clamp(nextValue: number): number {
    return Math.min(max, Math.max(min, nextValue));
  }

  function changeTo(nextValue: number) {
    setDraft(String(clamp(nextValue)));
    onChange(clamp(nextValue));
  }

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <div className={styles.row}>
        <div className={styles.stepper}>
          <button
            type="button"
            className={styles.stepButton}
            aria-label="Decrease"
            aria-controls={fieldId}
            onClick={() => changeTo(value - 1)}
          >
            −
          </button>
          <input
            id={fieldId}
            className={styles.input}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={draft}
            aria-describedby={describedBy}
            onChange={(event) => {
              setDraft(event.target.value);
              const nextValue = Number(event.target.value);
              if (event.target.value !== '' && Number.isInteger(nextValue)) {
                onChange(clamp(nextValue));
              }
            }}
            onBlur={() => setDraft(String(value))}
          />
          <button
            type="button"
            className={styles.stepButton}
            aria-label="Increase"
            aria-controls={fieldId}
            onClick={() => changeTo(value + 1)}
          >
            +
          </button>
        </div>
        {hint && (
          <span id={hintId} className={styles.hint}>
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}

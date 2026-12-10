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

  function changeTo(nextValue: number) {
    onChange(Math.min(max, Math.max(min, nextValue)));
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
            value={value}
            aria-describedby={describedBy}
            onChange={(event) => {
              const nextValue = Number(event.target.value);
              if (Number.isInteger(nextValue)) {
                changeTo(nextValue);
              }
            }}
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

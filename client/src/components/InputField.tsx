import type { InputHTMLAttributes } from 'react';
import { useFieldIds } from '../hooks/useFieldIds';
import { joinClassNames } from '../utils/joinClassNames';
import { ErrorField } from './ErrorField';
import styles from './InputField.module.css';

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function InputField({ label, hint, error, id, className, ...props }: InputFieldProps) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds({ id, hint, error });

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <input
        id={fieldId}
        className={joinClassNames(styles.input, error && styles.invalid, className)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      />
      {error && <ErrorField id={errorId}>{error}</ErrorField>}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

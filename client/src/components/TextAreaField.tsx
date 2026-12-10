import type { TextareaHTMLAttributes } from 'react';
import { useFieldIds } from '../hooks/useFieldIds';
import { joinClassNames } from '../utils/joinClassNames';
import { ErrorField } from './ErrorField';
import styles from './TextAreaField.module.css';

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function TextAreaField({ label, hint, error, id, className, ...props }: TextAreaFieldProps) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds({ id, hint, error });

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <textarea
        id={fieldId}
        className={joinClassNames(styles.textArea, error && styles.invalid, className)}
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

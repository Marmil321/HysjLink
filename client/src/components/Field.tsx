import type { ReactNode } from 'react';
import { useFieldIds } from '../hooks/useFieldIds';
import { joinClassNames } from '../utils/joinClassNames';
import { ErrorField } from './ErrorField';
import styles from './Field.module.css';

export type ControlProps = {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
};

export type FieldDetailsProps = {
  label: string;
  hint?: string;
  error?: string;
};

type FieldProps = FieldDetailsProps & {
  id?: string;
  controlClassName?: string;
  hintClassName?: string;
  children: (controlProps: ControlProps) => ReactNode;
};

export function Field({
  label,
  hint,
  error,
  id,
  controlClassName,
  hintClassName,
  children,
}: FieldProps) {
  const { fieldId, hintId, errorId, describedBy } = useFieldIds({ id, hint, error });

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      {children({
        id: fieldId,
        className: joinClassNames(styles.control, error && styles.invalid, controlClassName),
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy,
      })}
      {error && <ErrorField id={errorId}>{error}</ErrorField>}
      {hint && (
        <p id={hintId} className={joinClassNames(styles.hint, hintClassName)}>
          {hint}
        </p>
      )}
    </div>
  );
}

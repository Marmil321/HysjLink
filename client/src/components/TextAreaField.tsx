import type { ComponentProps } from 'react';
import { joinClassNames } from '../utils/joinClassNames';
import { Field, type FieldDetailsProps } from './Field';
import styles from './TextAreaField.module.css';

type TextAreaFieldProps = ComponentProps<'textarea'> & FieldDetailsProps;

export function TextAreaField({ label, hint, error, id, className, ...props }: TextAreaFieldProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      controlClassName={joinClassNames(styles.textArea, className)}
      hintClassName={styles.hint}
    >
      {(controlProps) => <textarea {...controlProps} {...props} />}
    </Field>
  );
}

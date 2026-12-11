import type { ComponentProps } from 'react';
import { Field, type FieldDetailsProps } from './Field';

type InputFieldProps = ComponentProps<'input'> & FieldDetailsProps;

export function InputField({ label, hint, error, id, className, ...props }: InputFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} controlClassName={className}>
      {(controlProps) => <input {...controlProps} {...props} />}
    </Field>
  );
}

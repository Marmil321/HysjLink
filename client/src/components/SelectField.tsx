import type { ComponentProps } from 'react';
import { Field, type FieldDetailsProps } from './Field';

type SelectFieldProps = ComponentProps<'select'> & FieldDetailsProps;

export function SelectField({ label, hint, error, id, className, ...props }: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} controlClassName={className}>
      {(controlProps) => <select {...controlProps} {...props} />}
    </Field>
  );
}

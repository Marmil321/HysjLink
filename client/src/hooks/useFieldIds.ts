import { useId } from 'react';

type FieldIdsOptions = {
  id?: string;
  hint?: string;
  error?: string;
};

export function useFieldIds({ id, hint, error }: FieldIdsOptions) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedByIds = [error && errorId, hint && hintId].filter(Boolean);
  const describedBy = describedByIds.length > 0 ? describedByIds.join(' ') : undefined;

  return { fieldId, hintId, errorId, describedBy };
}

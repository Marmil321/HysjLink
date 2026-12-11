import { MAX_EXPIRY_MINUTES } from '../../../../shared/src/secretValidation';

export type ExpiryUnit = 'minutes' | 'hours' | 'days';

export type ExpirySelection =
  { kind: 'preset'; minutes: number } | { kind: 'custom'; amount: string; unit: ExpiryUnit };

export const MINUTES_PER_EXPIRY_UNIT: Record<ExpiryUnit, number> = {
  minutes: 1,
  hours: 60,
  days: 24 * 60,
};
export const EXPIRY_UNITS = Object.keys(MINUTES_PER_EXPIRY_UNIT) as ExpiryUnit[];
export const MAX_EXPIRY_DAYS = MAX_EXPIRY_MINUTES / MINUTES_PER_EXPIRY_UNIT.days;

export const EXPIRY_PRESETS = [
  { label: '1 hour', minutes: MINUTES_PER_EXPIRY_UNIT.hours },
  { label: '1 day', minutes: MINUTES_PER_EXPIRY_UNIT.days },
  { label: '7 days', minutes: 7 * MINUTES_PER_EXPIRY_UNIT.days },
];

export const DEFAULT_EXPIRY: ExpirySelection = {
  kind: 'preset',
  minutes: MINUTES_PER_EXPIRY_UNIT.days,
};
export const DEFAULT_CUSTOM_EXPIRY: ExpirySelection = {
  kind: 'custom',
  amount: '1',
  unit: 'hours',
};

export function toExpiresInMinutes(selection: ExpirySelection): number {
  return selection.kind === 'preset'
    ? selection.minutes
    : Number(selection.amount) * MINUTES_PER_EXPIRY_UNIT[selection.unit];
}

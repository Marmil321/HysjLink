const EXPIRY_FORMAT = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatExpiry(expiresAt: string): string {
  return EXPIRY_FORMAT.format(new Date(expiresAt));
}

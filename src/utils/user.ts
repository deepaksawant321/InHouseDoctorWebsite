/**
 * The backend stores "Guest User" as the name of anyone who signed up with OTP and has not filled in a profile.
 * Treat that placeholder as "no name" so the UI never addresses a patient as "Guest User".
 */
export const PLACEHOLDER_NAMES = ['guest user', 'user'];

export function realName(fullName?: string | null): string {
  const name = (fullName || '').trim();
  return name && !PLACEHOLDER_NAMES.includes(name.toLowerCase()) ? name : '';
}

/** First name for greetings, or '' when the user has not given one. */
export function firstName(fullName?: string | null): string {
  return realName(fullName).split(/\s+/)[0] || '';
}

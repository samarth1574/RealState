/**
 * Error handling for the Clerk auth flow.
 *
 * Two rules drive this file:
 *
 * 1. **Never log an auth object.** The screens used to call
 *    `console.error("Sign-in attempt not complete:", signIn)` and
 *    `console.error(JSON.stringify(error, null, 2))`. On a real device those
 *    land in logcat / Console.app — readable by any other app with log access
 *    on older Androids, and captured wholesale by crash reporters. The `signIn`
 *    resource carries the identifier, the attempt id and session metadata.
 *
 * 2. **Never leave the user with a dead button.** A failed attempt used to
 *    `return` silently unless Clerk happened to attach a *field* error, so a
 *    wrong password or a rate-limit produced a form that just did nothing.
 */

/** Errors Clerk attaches to the attempt rather than to a single field. */
export interface ClerkLikeError {
  errors?: { message?: string; longMessage?: string; code?: string }[];
  message?: string;
}

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

/**
 * Messages that would tell an attacker whether an account exists.
 *
 * Clerk's defaults are already careful here, but the mapping is pinned so a
 * future Clerk copy change can't turn the sign-in form into an account
 * enumeration oracle.
 */
const NEUTRALISED_CODES: Record<string, string> = {
  form_identifier_not_found: "Incorrect email or password.",
  form_password_incorrect: "Incorrect email or password.",
  form_param_format_invalid: "Please check the details you entered.",
};

export function toAuthMessage(error: unknown): string {
  const clerkError = error as ClerkLikeError | null | undefined;
  const first = clerkError?.errors?.[0];

  if (first?.code && NEUTRALISED_CODES[first.code]) {
    return NEUTRALISED_CODES[first.code];
  }

  return first?.longMessage || first?.message || FALLBACK_MESSAGE;
}

/**
 * Development-only breadcrumb.
 *
 * Logs a stable label and nothing else, so no identifier, token or attempt
 * object can reach the device log. Compiled out of release builds by `__DEV__`.
 */
export function logAuthEvent(label: string) {
  if (__DEV__) {
    console.log(`[auth] ${label}`);
  }
}

/** Normalises an email before it is sent to Clerk or stored. */
export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** Cheap client-side shape check; Clerk remains the authority. */
export function isPlausibleEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const MIN_PASSWORD_LENGTH = 8;

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

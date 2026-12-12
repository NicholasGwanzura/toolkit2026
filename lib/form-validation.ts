// Per-field messages for the public forms. No server imports.

/** Keyed by input id, in the order the fields appear, so the first failure is the one to focus. */
export type FieldErrors = Record<string, string | undefined>;

export const MIN_PASSWORD_LENGTH = 8;

export function required(value: string, message: string): string | undefined {
  return value.trim() ? undefined : message;
}

export function emailError(value: string): string | undefined {
  if (!value.trim()) return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? undefined : 'Enter a valid email address, like name@example.com.';
}

export function passwordError(value: string): string | undefined {
  if (!value) return 'Choose a password.';
  return value.length < MIN_PASSWORD_LENGTH ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : undefined;
}

export function confirmPasswordError(password: string, confirmation: string): string | undefined {
  if (!confirmation) return 'Type the password again.';
  return password === confirmation ? undefined : 'Passwords do not match.';
}

export function firstInvalidField(errors: FieldErrors): string | undefined {
  return Object.keys(errors).find((id) => errors[id]);
}

/** Names the unanswered questions, so "complete the questionnaire" is never the whole message. */
export function missingAnswersError(
  answers: object,
  questions: Record<string, string>,
): string | undefined {
  const missing = Object.entries(questions)
    .filter(([key]) => {
      const value = (answers as Record<string, unknown>)[key];
      return value === undefined || value === '';
    })
    .map(([, label]) => label);
  return missing.length ? `Still to answer: ${missing.join('; ')}.` : undefined;
}

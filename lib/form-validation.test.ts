import { describe, expect, it } from 'vitest';
import { confirmPasswordError, emailError, firstInvalidField, missingAnswersError, passwordError, required } from './form-validation';

describe('form validation', () => {
  it('flags blank required values', () => {
    expect(required('   ', 'Enter your name.')).toBe('Enter your name.');
    expect(required('Farai', 'Enter your name.')).toBeUndefined();
  });

  it('checks email and passwords', () => {
    expect(emailError('nope')).toBeTruthy();
    expect(emailError('a@b.co')).toBeUndefined();
    expect(passwordError('short')).toBeTruthy();
    expect(passwordError('long-enough')).toBeUndefined();
    expect(confirmPasswordError('long-enough', 'different')).toBe('Passwords do not match.');
  });

  it('picks the first invalid field in form order', () => {
    expect(firstInvalidField({ name: undefined, email: 'bad', phone: 'bad' })).toBe('email');
    expect(firstInvalidField({ name: undefined })).toBeUndefined();
  });

  it('names the unanswered questions', () => {
    const questions = { a: 'Business size', b: 'Preferred language' };
    expect(missingAnswersError({ a: 'x' }, questions)).toBe('Still to answer: Preferred language.');
    expect(missingAnswersError({ a: 'x', b: 'y' }, questions)).toBeUndefined();
  });
});
